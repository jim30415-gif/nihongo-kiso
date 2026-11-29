import { BUILTIN_GRAMMAR } from './grammarData';
import { BUILTIN_LISTENING, BUILTIN_READINGS } from './readingListeningData';
import { BUILTIN_VOCAB } from './vocabData';
import {
  generateAdjQuestion,
  generateVerbQuestion,
  getCoreAdjConjugationItems,
  getCoreVerbConjugationItems,
} from '../engine/conjugationEngine';
import type {
  AdaptiveQuestion,
  CustomCard,
  JlptLevel,
  StudyCategory,
  VocabItem,
} from '../types';

export interface TrackableCatalogItem {
  id: string;
  level: JlptLevel;
  category: StudyCategory;
  label: string;
  searchText: string;
  buildQuestion: () => AdaptiveQuestion;
}

function shuffleOptions<T>(items: T[], correctIndex: number): { options: T[]; answerIndex: number } {
  const tagged = items.map((item, idx) => ({ item, isCorrect: idx === correctIndex }));
  for (let i = tagged.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  return {
    options: tagged.map((t) => t.item),
    answerIndex: tagged.findIndex((t) => t.isCorrect),
  };
}

function buildVocabQuestion(word: VocabItem, pool: VocabItem[]): AdaptiveQuestion {
  const sameLevelDistractors = pool
    .filter((v) => v.id !== word.id && v.meaningZh !== word.meaningZh)
    .sort((a, b) => (a.level === word.level ? -1 : 1) - (b.level === word.level ? -1 : 1));

  // Randomize distractors among top candidates
  const picked: VocabItem[] = [];
  const candidates = sameLevelDistractors.slice(0, 12);
  while (picked.length < 3 && candidates.length > 0) {
    const idx = Math.floor(Math.random() * candidates.length);
    picked.push(candidates.splice(idx, 1)[0]);
  }

  const askReading = Math.random() > 0.65 && word.word !== word.reading;

  if (askReading) {
    const rawOptions = [
      { label: word.reading, subZh: word.meaningZh },
      ...picked.map((p) => ({ label: p.reading, subZh: undefined })),
    ];
    const { options, answerIndex } = shuffleOptions(rawOptions, 0);
    return {
      id: word.id,
      questionUid: `${word.id}-read-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      level: word.level,
      category: 'vocab',
      titleLabel: `單字讀音：${word.word}`,
      promptType: 'text',
      promptRuby: `請問「${word.word}」的正確假名讀音是？`,
      promptPlain: word.word,
      // Do not give away the reading before answering! Play Japanese reading + example after answering.
      questionAudioJp: undefined,
      answerAudioJp: `${word.reading}。${word.examplePlain}`,
      promptSubZh: `詞性：${word.pos} ｜ 中文意思：${word.meaningZh}`,
      options: options.map((o) => ({ label: o.label })),
      answerIndex,
      explanationZh: `「${word.word}」讀作「${word.reading}」，意思是「${word.meaningZh}」。例句：${word.examplePlain}（${word.exampleZh}）${word.noteZh ? ` 💡 ${word.noteZh}` : ''}`,
      ruleTag: `${word.level} 單字讀音`,
    };
  }

  const rawOptions = [
    { label: word.meaningZh },
    ...picked.map((p) => ({ label: p.meaningZh })),
  ];
  const { options, answerIndex } = shuffleOptions(rawOptions, 0);

  return {
    id: word.id,
    questionUid: `${word.id}-mean-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    level: word.level,
    category: 'vocab',
    titleLabel: `單字語意：${word.word}`,
    promptType: 'text',
    promptRuby: `${word.ruby}`,
    promptPlain: word.word,
    // Always speak Japanese kana reading (never Chinese meaning!)
    questionAudioJp: word.reading,
    answerAudioJp: `${word.reading}。${word.examplePlain}`,
    promptSubZh: `詞性：${word.pos} ｜ 例句：${word.examplePlain}`,
    options,
    answerIndex,
    explanationZh: `「${word.word}（${word.reading}）」＝「${word.meaningZh}」。例句翻譯：${word.exampleZh}${word.noteZh ? ` 💡 ${word.noteZh}` : ''}`,
    ruleTag: `${word.level} 單字語彙`,
  };
}

export function customCardsToVocab(customCards: CustomCard[]): VocabItem[] {
  return customCards.map((c) => ({
    id: c.id,
    level: c.level,
    word: c.frontJp,
    ruby: c.reading && c.reading !== c.frontJp ? `｜${c.frontJp}[${c.reading}]` : c.frontJp,
    reading: c.reading || c.frontJp,
    pos: c.source === 'anki' ? 'Anki 匯入' : c.source === 'spoken' ? '口語收藏' : '自訂卡片',
    meaningZh: c.meaningZh,
    exampleJp: c.exampleJp || c.frontJp,
    examplePlain: c.exampleJp || c.frontJp,
    exampleZh: c.exampleZh || c.meaningZh,
    noteZh: c.notes,
    source: c.source,
  }));
}

export function buildUnifiedCatalog(customCards: CustomCard[]): TrackableCatalogItem[] {
  const customVocab = customCardsToVocab(customCards);
  const allVocab = [...BUILTIN_VOCAB, ...customVocab];
  const items: TrackableCatalogItem[] = [];

  // 1. Vocab (including imported Anki & saved Spoken cards)
  allVocab.forEach((v) => {
    items.push({
      id: v.id,
      level: v.level,
      category: 'vocab',
      label: `${v.word}（${v.meaningZh}）`,
      searchText: `${v.word} ${v.reading} ${v.meaningZh} ${v.level}`,
      buildQuestion: () => buildVocabQuestion(v, allVocab),
    });
  });

  // 2. Grammar, Particles, Patterns
  BUILTIN_GRAMMAR.forEach((g) => {
    items.push({
      id: g.id,
      level: g.level,
      category: g.category,
      label: `${g.title}（${g.meaningZh.slice(0, 14)}）`,
      searchText: `${g.title} ${g.meaningZh} ${g.explanationZh} ${g.level}`,
      buildQuestion: () => ({
        id: g.id,
        questionUid: `${g.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        level: g.level,
        category: g.category,
        titleLabel: `${g.title}`,
        promptType: 'text',
        promptRuby: g.quiz.promptRuby,
        promptPlain: g.quiz.promptPlain,
        // Don't spoil cloze answer before answering; play full Japanese sentence after answering
        questionAudioJp: undefined,
        answerAudioJp: g.quiz.promptPlain,
        promptSubZh: g.quiz.promptZh,
        options: g.quiz.options.map((label) => ({ label })),
        answerIndex: g.quiz.answerIndex,
        explanationZh: `${g.quiz.explanationZh}${g.pitfallZh ? ` ⚠️ 易錯提醒：${g.pitfallZh}` : ''}`,
        ruleTag: `${g.level} ${g.category === 'particle' ? '助詞' : g.category === 'pattern' ? '句型' : '文法'}：${g.title}`,
      }),
    });
  });

  // 3. Verb Conjugation (Dynamic generator!)
  getCoreVerbConjugationItems().forEach(({ id, level, verb, form }) => {
    items.push({
      id,
      level,
      category: 'verb_conj',
      label: `動詞變化：${verb.dictionary}（${verb.meaningZh}）`,
      searchText: `${verb.dictionary} ${verb.reading} ${verb.meaningZh} ${level}`,
      buildQuestion: () => generateVerbQuestion(verb, form),
    });
  });

  // 4. Adjective Conjugation (Dynamic generator!)
  getCoreAdjConjugationItems().forEach(({ id, level, adj, form }) => {
    items.push({
      id,
      level,
      category: 'adj_conj',
      label: `形容詞變化：${adj.dictionary}（${adj.meaningZh}）`,
      searchText: `${adj.dictionary} ${adj.reading} ${adj.meaningZh} ${level}`,
      buildQuestion: () => generateAdjQuestion(adj, form),
    });
  });

  // 5. Reading Comprehension
  BUILTIN_READINGS.forEach((r) => {
    const q = r.questions[0];
    const passageJp = r.sentences.map((s) => s.jpPlain).join(' ');
    items.push({
      id: r.id,
      level: r.level,
      category: 'reading',
      label: `閱讀：${r.titleZh}`,
      searchText: `${r.titlePlain} ${r.titleZh} ${r.level}`,
      buildQuestion: () => ({
        id: r.id,
        questionUid: `${r.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        level: r.level,
        category: 'reading',
        titleLabel: `閱讀理解：${r.titleZh}`,
        promptType: 'reading_snippet',
        contextSnippet: r.sentences.map((s) => s.jpRuby).join('\n'),
        promptRuby: q.questionRuby,
        promptPlain: passageJp,
        questionAudioJp: passageJp,
        answerAudioJp: q.options[q.answerIndex],
        promptSubZh: q.questionZh,
        options: q.options.map((label) => ({ label })),
        answerIndex: q.answerIndex,
        explanationZh: q.explanationZh,
        ruleTag: `${r.level} 分級閱讀・${r.genre}`,
      }),
    });
  });

  // 6. Listening Comprehension
  BUILTIN_LISTENING.forEach((l) => {
    items.push({
      id: l.id,
      level: l.level,
      category: 'listening',
      label: `聽力：${l.titleZh}`,
      searchText: `${l.titleZh} ${l.situationZh} ${l.level}`,
      buildQuestion: () => ({
        id: l.id,
        questionUid: `${l.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        level: l.level,
        category: 'listening',
        titleLabel: `聽力${l.taskType}：${l.titleZh}`,
        promptType: 'audio',
        promptRuby: l.questionJpRuby,
        promptPlain: l.questionJpPlain,
        questionAudioJp: l.questionJpPlain,
        answerAudioJp: l.options[l.answerIndex].jpPlain,
        promptSubZh: `${l.situationZh} ｜ 問題：${l.questionZh}`,
        audioTurns: l.turns,
        options: l.options.map((o) => ({ label: o.jpPlain, subZh: o.zh })),
        answerIndex: l.answerIndex,
        explanationZh: l.explanationZh,
        ruleTag: `${l.level} 聽力・${l.taskType}`,
      }),
    });
  });

  return items;
}
