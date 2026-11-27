import React, { useMemo, useState } from 'react';
import { BookOpen, Search, Play, Volume2, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { customCardsToVocab } from '../data/allContent';
import { ADJ_SEEDS, VERB_SEEDS } from '../data/conjugationData';
import { BUILTIN_GRAMMAR } from '../data/grammarData';
import { BUILTIN_LISTENING, BUILTIN_READINGS } from '../data/readingListeningData';
import { BUILTIN_VOCAB } from '../data/vocabData';
import {
  ADJ_FORM_META,
  conjugateAdj,
  conjugateVerb,
  VERB_FORM_META,
} from '../engine/conjugationEngine';
import { playListeningDialogue, stopSpeech } from '../engine/speechEngine';
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  JLPT_LEVELS,
  type AdjFormKey,
  type JlptLevel,
  type StudyCategory,
  type VerbFormKey,
} from '../types';
import { AudioButton } from './AudioButton';
import { RubyText } from './RubyText';

const ALL_VERB_FORMS: VerbFormKey[] = [
  'masu',
  'nai',
  'te',
  'ta',
  'potential',
  'volitional',
  'ba',
  'passive',
  'causative',
  'imperative',
];

const ALL_ADJ_FORMS: AdjFormKey[] = [
  'negative',
  'past',
  'past_negative',
  'te',
  'adverb',
  'noun_modifier',
];

export const StudyLibraryView: React.FC = () => {
  const { state, launchPractice, pushToast } = useApp();
  const [category, setCategory] = useState<StudyCategory>('vocab');
  const [levelFilter, setLevelFilter] = useState<JlptLevel | 'ALL'>('ALL');
  const [search, setSearch] = useState('');

  // Interactive Conjugation Inspector selections
  const [selectedVerbId, setSelectedVerbId] = useState<string>(VERB_SEEDS[0].id);
  const [selectedAdjId, setSelectedAdjId] = useState<string>(ADJ_SEEDS[0].id);

  // Reading & Listening interactive states
  const [readingQuizAnswers, setReadingQuizAnswers] = useState<Record<string, number>>({});
  const [listeningAnswers, setListeningAnswers] = useState<Record<string, number>>({});
  const [listeningTranscriptOpen, setListeningTranscriptOpen] = useState<Record<string, boolean>>({});
  const [activeListeningId, setActiveListeningId] = useState<string | null>(null);
  const [activeTurnIdx, setActiveTurnIdx] = useState<number>(-1);

  const allVocab = useMemo(
    () => [...BUILTIN_VOCAB, ...customCardsToVocab(state.customCards)],
    [state.customCards]
  );

  const filteredVocab = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allVocab.filter((v) => {
      if (levelFilter !== 'ALL' && v.level !== levelFilter) return false;
      if (!q) return true;
      return (
        v.word.toLowerCase().includes(q) ||
        v.reading.toLowerCase().includes(q) ||
        v.meaningZh.toLowerCase().includes(q)
      );
    });
  }, [allVocab, levelFilter, search]);

  const filteredGrammar = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BUILTIN_GRAMMAR.filter((g) => {
      if (g.category !== category) return false;
      if (levelFilter !== 'ALL' && g.level !== levelFilter) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.meaningZh.toLowerCase().includes(q) ||
        g.explanationZh.toLowerCase().includes(q)
      );
    });
  }, [category, levelFilter, search]);

  const filteredVerbs = useMemo(
    () => VERB_SEEDS.filter((v) => levelFilter === 'ALL' || v.level === levelFilter),
    [levelFilter]
  );
  const selectedVerb =
    filteredVerbs.find((v) => v.id === selectedVerbId) ?? filteredVerbs[0] ?? VERB_SEEDS[0];

  const filteredAdjs = useMemo(
    () => ADJ_SEEDS.filter((a) => levelFilter === 'ALL' || a.level === levelFilter),
    [levelFilter]
  );
  const selectedAdj =
    filteredAdjs.find((a) => a.id === selectedAdjId) ?? filteredAdjs[0] ?? ADJ_SEEDS[0];

  const filteredReadings = useMemo(
    () => BUILTIN_READINGS.filter((r) => levelFilter === 'ALL' || r.level === levelFilter),
    [levelFilter]
  );

  const filteredListening = useMemo(
    () => BUILTIN_LISTENING.filter((l) => levelFilter === 'ALL' || l.level === levelFilter),
    [levelFilter]
  );

  const handleToggleListeningPlay = async (ex: (typeof BUILTIN_LISTENING)[number]) => {
    if (activeListeningId === ex.id) {
      stopSpeech();
      setActiveListeningId(null);
      setActiveTurnIdx(-1);
      return;
    }
    setActiveListeningId(ex.id);
    await playListeningDialogue(ex.turns, {
      rate: state.settings.speechRate,
      voicevoxUrl: state.settings.voicevoxUrl,
      ttsMode: state.settings.ttsMode,
      onTurnChange: setActiveTurnIdx,
      onError: (msg) => pushToast(msg, 'warning'),
      onComplete: () => {
        setActiveListeningId(null);
        setActiveTurnIdx(-1);
      },
    });
  };

  return (
    <div className="page-wrap">
      <header className="page-header">
        <div>
          <h1 className="page-title">N5～N1 全方位學習庫</h1>
          <p className="page-subtitle">
            全繁體中文對照、可切換振假名與真人語音朗讀，隨時點選「專項測驗」將剛學的單元寫入地基進度。
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() =>
            launchPractice({
              level: levelFilter === 'ALL' ? 'auto' : levelFilter,
              category,
            })
          }
        >
          <Play size={14} />
          立即測驗：{CATEGORY_META[category].shortLabel}
        </button>
      </header>

      {/* Category & Level Controls */}
      <section className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="chip-row">
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {CATEGORY_META[cat].label}
            </button>
          ))}
        </div>

        <div className="row-between">
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${levelFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => setLevelFilter('ALL')}
            >
              全部等級 (N5～N1)
            </button>
            {JLPT_LEVELS.map((lv) => (
              <button
                key={lv}
                type="button"
                className={`chip ${levelFilter === lv ? 'active' : ''}`}
                onClick={() => setLevelFilter(lv)}
              >
                {lv}
              </button>
            ))}
          </div>

          {(category === 'vocab' ||
            category === 'grammar' ||
            category === 'particle' ||
            category === 'pattern') && (
            <div style={{ position: 'relative', minWidth: 210, flex: '0 1 260px' }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--ink-tertiary)',
                }}
              />
              <input
                type="search"
                className="text-input"
                style={{ paddingLeft: 34, paddingTop: 7, paddingBottom: 7 }}
                placeholder="搜尋日文、假名或繁中..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}
        </div>
      </section>

      {/* ==================== 1. VOCAB ==================== */}
      {category === 'vocab' && (
        <div className="study-grid two-col">
          {filteredVocab.map((v) => (
            <article className="card" key={v.id}>
              <div className="vocab-head">
                <div>
                  <div className="row-gap">
                    <span className="level-badge">{v.level}</span>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {v.pos}
                    </span>
                  </div>
                  <div className="vocab-word" style={{ marginTop: 4 }}>
                    <RubyText text={v.ruby} />
                  </div>
                </div>
                <AudioButton text={v.reading} label="唸單字" />
              </div>

              {state.settings.showTranslation && (
                <div className="vocab-meaning">{v.meaningZh}</div>
              )}

              <div className="example-box">
                <div className="row-between" style={{ alignItems: 'flex-start' }}>
                  <div style={{ fontFamily: 'var(--font-jp)', lineHeight: 1.9, flex: 1 }}>
                    <RubyText text={v.exampleJp} />
                  </div>
                  <AudioButton text={v.examplePlain} label="例句" />
                </div>
                {state.settings.showTranslation && (
                  <p className="muted" style={{ marginTop: 4 }}>
                    {v.exampleZh}
                  </p>
                )}
              </div>

              {v.noteZh && <div className="pitfall-note">💡 {v.noteZh}</div>}
            </article>
          ))}
        </div>
      )}

      {/* ==================== 2. GRAMMAR / PARTICLES / PATTERNS ==================== */}
      {(category === 'grammar' || category === 'particle' || category === 'pattern') && (
        <div className="study-grid">
          {filteredGrammar.map((g) => (
            <article className="card" key={g.id}>
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div className="row-gap" style={{ marginBottom: 6 }}>
                    <span className="level-badge">{g.level}</span>
                    {g.register && (
                      <span className="reason-tag">語體：{g.register}</span>
                    )}
                  </div>
                  <h2 style={{ fontFamily: 'var(--font-jp)', fontSize: 21, fontWeight: 700 }}>
                    {g.title}
                  </h2>
                  <p style={{ color: 'var(--indigo)', fontWeight: 600, marginTop: 3 }}>
                    {g.meaningZh}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => launchPractice({ level: g.level, category: g.category })}
                >
                  <BookOpen size={14} />
                  做練習題
                </button>
              </div>

              <div className="card-subtle" style={{ marginTop: 12, fontSize: 13.5 }}>
                <strong>接續公式：</strong>
                <span className="mono">{g.connection}</span>
              </div>

              <p style={{ marginTop: 12, fontSize: 14.5 }}>{g.explanationZh}</p>

              {g.pitfallZh && (
                <div className="pitfall-note">
                  <strong>繁中母語者必看避坑：</strong>
                  {g.pitfallZh}
                </div>
              )}

              <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {g.examples.map((ex, idx) => (
                  <div key={idx} className="example-box" style={{ marginTop: 0 }}>
                    <div className="row-between" style={{ alignItems: 'flex-start' }}>
                      <div style={{ fontFamily: 'var(--font-jp)', fontSize: 15.5, lineHeight: 1.9, flex: 1 }}>
                        <RubyText text={ex.jpRuby} />
                      </div>
                      <AudioButton text={ex.jpPlain} label="朗讀" />
                    </div>
                    {state.settings.showTranslation && (
                      <p className="muted" style={{ marginTop: 3 }}>
                        {ex.zh}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* ==================== 3. VERB CONJUGATION MATRIX ==================== */}
      {category === 'verb_conj' && (
        <section className="card">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>互動動詞活用變化表（五段・一段・不規則）</h2>
              <p className="muted">
                點選下方任一動詞，即時推演全部 10 種活用形與繁體中文規則拆解（含「行く」「帰る」「来る」「する」等經典例外）。
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() =>
                launchPractice({
                  level: levelFilter === 'ALL' ? 'N5' : levelFilter,
                  category: 'verb_conj',
                })
              }
            >
              開始動詞變化實戰
            </button>
          </div>

          <div className="chip-row" style={{ marginBottom: 16 }}>
            {filteredVerbs.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`chip ${selectedVerb.id === v.id ? 'active' : ''}`}
                onClick={() => setSelectedVerbId(v.id)}
              >
                {v.dictionary}（{v.meaningZh}）· {v.level}
              </button>
            ))}
          </div>

          <div className="card-subtle" style={{ marginBottom: 14 }}>
            <div className="row-between">
              <div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 700 }}>
                  <RubyText text={selectedVerb.ruby} /> ＝ {selectedVerb.meaningZh}
                </div>
                <div className="muted" style={{ marginTop: 2 }}>
                  分類：
                  <strong>
                    {selectedVerb.group === 'godan'
                      ? '第一類・五段動詞'
                      : selectedVerb.group === 'ichidan'
                      ? '第二類・一段動詞'
                      : '第三類・不規則動詞'}
                  </strong>
                  {selectedVerb.exceptionNote ? ` ｜ ⚠️ ${selectedVerb.exceptionNote}` : ''}
                </div>
              </div>
              <AudioButton text={selectedVerb.reading} label="原形發音" />
            </div>
          </div>

          <div className="heatmap-scroll">
            <table className="conj-table">
              <thead>
                <tr>
                  <th>活用形</th>
                  <th>變化結果</th>
                  <th>繁體中文規則解析</th>
                  <th>發音</th>
                </tr>
              </thead>
              <tbody>
                {ALL_VERB_FORMS.map((fk) => {
                  const res = conjugateVerb(selectedVerb, fk);
                  return (
                    <tr key={fk}>
                      <td>
                        <strong>{VERB_FORM_META[fk].short}</strong>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {VERB_FORM_META[fk].meaningHint}
                        </div>
                      </td>
                      <td>
                        <div className="conj-ans">{res.answer}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {res.reading}
                        </div>
                      </td>
                      <td style={{ fontSize: 13.5 }}>{res.ruleZh}</td>
                      <td>
                        <AudioButton text={res.reading} label="聽" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================== 4. ADJECTIVE CONJUGATION MATRIX ==================== */}
      {category === 'adj_conj' && (
        <section className="card">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>互動形容詞變化表（い形容詞 vs な形容詞）</h2>
              <p className="muted">
                特別收錄繁中學習者最常踩雷的「いい（よい）」、「きれい」、「有名」、「嫌い」等假性い形容詞！
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() =>
                launchPractice({
                  level: levelFilter === 'ALL' ? 'N5' : levelFilter,
                  category: 'adj_conj',
                })
              }
            >
              開始形容詞變化實戰
            </button>
          </div>

          <div className="chip-row" style={{ marginBottom: 16 }}>
            {filteredAdjs.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`chip ${selectedAdj.id === a.id ? 'active' : ''}`}
                onClick={() => setSelectedAdjId(a.id)}
              >
                {a.dictionary}（{a.meaningZh}）· {a.adjType === 'i_adj' ? 'い形' : 'な形'}
              </button>
            ))}
          </div>

          <div className="card-subtle" style={{ marginBottom: 14 }}>
            <div className="row-between">
              <div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 700 }}>
                  <RubyText text={selectedAdj.ruby} /> ＝ {selectedAdj.meaningZh}
                </div>
                <div className="muted" style={{ marginTop: 2 }}>
                  類型：<strong>{selectedAdj.adjType === 'i_adj' ? 'い形容詞' : 'な形容詞'}</strong>
                </div>
              </div>
              <AudioButton text={selectedAdj.reading} label="原形發音" />
            </div>
            {selectedAdj.trapNote && <div className="pitfall-note">{selectedAdj.trapNote}</div>}
          </div>

          <div className="heatmap-scroll">
            <table className="conj-table">
              <thead>
                <tr>
                  <th>變化形式</th>
                  <th>變化結果</th>
                  <th>繁體中文規則解析</th>
                  <th>發音</th>
                </tr>
              </thead>
              <tbody>
                {ALL_ADJ_FORMS.map((fk) => {
                  const res = conjugateAdj(selectedAdj, fk);
                  return (
                    <tr key={fk}>
                      <td>
                        <strong>{ADJ_FORM_META[fk].short}</strong>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {ADJ_FORM_META[fk].meaningHint}
                        </div>
                      </td>
                      <td>
                        <div className="conj-ans">{res.answer}</div>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {res.reading}
                        </div>
                      </td>
                      <td style={{ fontSize: 13.5 }}>{res.ruleZh}</td>
                      <td>
                        <AudioButton text={res.reading.replace('＋めいし', '')} label="聽" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================== 5. GRADED READING ==================== */}
      {category === 'reading' && (
        <div className="study-grid">
          {filteredReadings.map((passage) => {
            const fullText = passage.sentences.map((s) => s.jpPlain).join(' ');
            const q = passage.questions[0];
            const picked = readingQuizAnswers[q.id];
            return (
              <article className="card" key={passage.id}>
                <div className="row-between" style={{ alignItems: 'flex-start', marginBottom: 12 }}>
                  <div>
                    <div className="row-gap" style={{ marginBottom: 5 }}>
                      <span className="level-badge">{passage.level}</span>
                      <span className="reason-tag">{passage.genre}</span>
                    </div>
                    <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 21, fontWeight: 700 }}>
                      <RubyText text={passage.titleRuby} />
                    </h2>
                    {state.settings.showTranslation && (
                      <p className="muted">{passage.titleZh}（{passage.sourceNote}）</p>
                    )}
                  </div>
                  <AudioButton text={fullText} label="全文朗讀" />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {passage.sentences.map((s, idx) => (
                    <div key={idx} className="card-subtle">
                      <div className="row-between" style={{ alignItems: 'flex-start' }}>
                        <p style={{ fontFamily: 'var(--font-jp)', fontSize: 16, lineHeight: 2, flex: 1 }}>
                          <RubyText text={s.jpRuby} />
                        </p>
                        <AudioButton text={s.jpPlain} label="聽" />
                      </div>
                      {state.settings.showTranslation && (
                        <p className="muted" style={{ marginTop: 4 }}>
                          {s.zh}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: 14 }}>
                  <div className="muted" style={{ fontWeight: 600, marginBottom: 6 }}>
                    關鍵詞彙與文法標註：
                  </div>
                  <div className="chip-row">
                    {passage.keyPoints.map((kp, i) => (
                      <span key={i} className="reason-tag" style={{ padding: '5px 10px' }}>
                        <strong>{kp.term}</strong>（{kp.reading}）：{kp.meaningZh}
                      </span>
                    ))}
                  </div>
                </div>

                <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
                    讀解隨堂測驗：<RubyText text={q.questionRuby} />
                  </div>
                  {state.settings.showTranslation && (
                    <p className="muted" style={{ marginBottom: 10 }}>
                      {q.questionZh}
                    </p>
                  )}
                  <div className="option-grid">
                    {q.options.map((opt, idx) => {
                      const answered = picked !== undefined;
                      const cls =
                        'option-btn' +
                        (answered
                          ? idx === q.answerIndex
                            ? ' correct'
                            : idx === picked
                            ? ' wrong'
                            : ''
                          : '');
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={cls}
                          onClick={() =>
                            setReadingQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))
                          }
                        >
                          <span className="option-key">{idx + 1}</span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                  {picked !== undefined && (
                    <div className="pitfall-note" style={{ marginTop: 10, background: 'var(--solid-soft)' }}>
                      <CheckCircle2 size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                      {q.explanationZh}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ==================== 6. LISTENING STUDIO ==================== */}
      {category === 'listening' && (
        <div className="study-grid">
          {filteredListening.map((ex) => {
            const isPlaying = activeListeningId === ex.id;
            const transcriptVisible = !!listeningTranscriptOpen[ex.id] || listeningAnswers[ex.id] !== undefined;
            const picked = listeningAnswers[ex.id];
            return (
              <article className="card" key={ex.id}>
                <div className="row-between" style={{ marginBottom: 10 }}>
                  <div>
                    <div className="row-gap" style={{ marginBottom: 5 }}>
                      <span className="level-badge">{ex.level}</span>
                      <span className="reason-tag">{ex.taskType}</span>
                    </div>
                    <h2 style={{ fontSize: 18, fontWeight: 700 }}>{ex.titleZh}</h2>
                    <p className="muted">{ex.situationZh}</p>
                  </div>

                  <div className="row-gap">
                    <button
                      type="button"
                      className={`btn ${isPlaying ? 'btn-danger' : 'btn-primary'} btn-sm`}
                      onClick={() => handleToggleListeningPlay(ex)}
                    >
                      <Volume2 size={15} />
                      {isPlaying ? '停止播放' : '播放對話'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() =>
                        setListeningTranscriptOpen((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                      }
                    >
                      {transcriptVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                      {transcriptVisible ? '隱藏逐字稿' : '顯示逐字稿'}
                    </button>
                  </div>
                </div>

                {transcriptVisible && (
                  <div className="dialogue-list" style={{ marginBottom: 14 }}>
                    {ex.turns.map((t, idx) => (
                      <div
                        key={idx}
                        className={`dialogue-turn ${isPlaying && activeTurnIdx === idx ? 'active-turn' : ''}`}
                      >
                        <span className="speaker-pill">{t.speakerLabel}</span>
                        <div>
                          <div style={{ fontFamily: 'var(--font-jp)', lineHeight: 1.9 }}>
                            <RubyText text={t.jpRuby} />
                          </div>
                          {state.settings.showTranslation && (
                            <div className="muted" style={{ fontSize: 13 }}>
                              {t.zh}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
                  問題：<RubyText text={ex.questionJpRuby} />
                </div>
                {state.settings.showTranslation && (
                  <p className="muted" style={{ marginBottom: 10 }}>
                    {ex.questionZh}
                  </p>
                )}

                <div className="option-grid">
                  {ex.options.map((opt, idx) => {
                    const answered = picked !== undefined;
                    const cls =
                      'option-btn' +
                      (answered
                        ? idx === ex.answerIndex
                          ? ' correct'
                          : idx === picked
                          ? ' wrong'
                          : ''
                        : '');
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={cls}
                        onClick={() => setListeningAnswers((prev) => ({ ...prev, [ex.id]: idx }))}
                      >
                        <span className="option-key">{idx + 1}</span>
                        <span>
                          <span style={{ display: 'block' }}>
                            <RubyText text={opt.jpRuby} />
                          </span>
                          {answered && (
                            <span className="muted" style={{ fontSize: 12.5 }}>
                              {opt.zh}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {picked !== undefined && (
                  <div className="pitfall-note" style={{ marginTop: 10, background: 'var(--solid-soft)' }}>
                    <strong>解析：</strong>
                    {ex.explanationZh}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
