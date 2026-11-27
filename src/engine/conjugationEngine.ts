import { ADJ_SEEDS, VERB_SEEDS } from '../data/conjugationData';
import type {
  AdaptiveQuestion,
  AdjFormKey,
  AdjSeed,
  JlptLevel,
  VerbFormKey,
  VerbSeed,
} from '../types';

export interface ConjugatedResult {
  formKey: string;
  formLabel: string;
  answer: string;
  reading: string;
  ruleZh: string;
}

const GODAN_ROWS: Record<
  string,
  { a: string; i: string; e: string; o: string; te: string; ta: string; teRule: string }
> = {
  う: { a: 'わ', i: 'い', e: 'え', o: 'お', te: 'って', ta: 'った', teRule: '促音便（う・つ・る → って）' },
  つ: { a: 'た', i: 'ち', e: 'て', o: 'と', te: 'って', ta: 'った', teRule: '促音便（う・つ・る → って）' },
  る: { a: 'ら', i: 'り', e: 'れ', o: 'ろ', te: 'って', ta: 'った', teRule: '促音便（う・つ・る → って）' },
  む: { a: 'ま', i: 'み', e: 'め', o: 'も', te: 'んで', ta: 'んだ', teRule: '撥音便（ぬ・ぶ・む → んで）' },
  ぶ: { a: 'ば', i: 'び', e: 'べ', o: 'ぼ', te: 'んで', ta: 'んだ', teRule: '撥音便（ぬ・ぶ・む → んで）' },
  ぬ: { a: 'な', i: 'に', e: 'ね', o: 'の', te: 'んで', ta: 'んだ', teRule: '撥音便（ぬ・ぶ・む → んで）' },
  く: { a: 'か', i: 'き', e: 'け', o: 'こ', te: 'いて', ta: 'いた', teRule: 'イ音便（く → いて；「行く」為例外）' },
  ぐ: { a: 'が', i: 'ぎ', e: 'げ', o: 'ご', te: 'いで', ta: 'いだ', teRule: '濁音イ音便（ぐ → いで）' },
  す: { a: 'さ', i: 'し', e: 'せ', o: 'そ', te: 'して', ta: 'した', teRule: 'す → して' },
};

export const VERB_FORM_META: Record<
  VerbFormKey,
  { label: string; short: string; minLevel: JlptLevel; meaningHint: string }
> = {
  masu: { label: 'ます形（丁寧）', short: 'ます形', minLevel: 'N5', meaningHint: '禮貌現在肯定' },
  nai: { label: 'ない形（常體否定）', short: 'ない形', minLevel: 'N5', meaningHint: '不〜（常體）' },
  te: { label: 'て形（接續・請求）', short: 'て形', minLevel: 'N5', meaningHint: '接續／〜てください' },
  ta: { label: 'た形（常體過去）', short: 'た形', minLevel: 'N5', meaningHint: '做過了〜（過去式）' },
  potential: { label: '可能形（能夠〜）', short: '可能形', minLevel: 'N4', meaningHint: '能夠／會〜' },
  volitional: { label: '意志形（〜吧）', short: '意志形', minLevel: 'N4', meaningHint: '一起〜吧／打算〜' },
  ba: { label: '假定ば形（如果〜）', short: 'ば形', minLevel: 'N4', meaningHint: '如果〜的話' },
  passive: { label: '被動形（被〜）', short: '被動形', minLevel: 'N4', meaningHint: '被〜（受身）' },
  causative: { label: '使役形（讓／叫〜做）', short: '使役形', minLevel: 'N4', meaningHint: '讓某人做〜' },
  imperative: { label: '命令形（〜吧！）', short: '命令形', minLevel: 'N3', meaningHint: '強制命令語氣' },
};

export const ADJ_FORM_META: Record<
  AdjFormKey,
  { label: string; short: string; meaningHint: string }
> = {
  negative: { label: '現在否定（不〜）', short: '否定', meaningHint: '不是〜／不〜' },
  past: { label: '過去肯定（以前〜）', short: '過去', meaningHint: '當時很〜' },
  past_negative: { label: '過去否定（當時不〜）', short: '過去否定', meaningHint: '當時並不〜' },
  te: { label: 'て形（〜且〜）', short: 'て形', meaningHint: '並列接續形容' },
  adverb: { label: '副詞形（修飾動詞）', short: '副詞化', meaningHint: '〜地（做某事）' },
  noun_modifier: { label: '修飾名詞（〜的東西）', short: '連體修飾', meaningHint: '接在名詞前面' },
};

export function conjugateVerb(verb: VerbSeed, form: VerbFormKey): ConjugatedResult {
  const meta = VERB_FORM_META[form];
  const { dictionary, reading, group } = verb;

  // Irregular verbs: 来る / する
  if (group === 'irregular') {
    const isSuru = dictionary.endsWith('する');
    const prefixW = isSuru ? dictionary.slice(0, -2) : dictionary.slice(0, -2);
    const prefixR = isSuru ? reading.slice(0, -2) : reading.slice(0, -2);

    if (isSuru) {
      const map: Record<VerbFormKey, [string, string, string]> = {
        masu: ['します', 'します', 'サ行變格不規則：する → します'],
        nai: ['しない', 'しない', 'サ行變格不規則：する → しない'],
        te: ['して', 'して', 'サ行變格不規則：する → して'],
        ta: ['した', 'した', 'サ行變格不規則：する → した'],
        potential: ['できる', 'できる', 'サ行變格特例：する 的可能形是完全變形的「できる」'],
        volitional: ['しよう', 'しよう', 'サ行變格不規則：する → しよう'],
        ba: ['すれば', 'すれば', 'サ行變格不規則：する → すれば'],
        passive: ['される', 'される', 'サ行變格不規則：する → される'],
        causative: ['させる', 'させる', 'サ行變格不規則：する → させる'],
        imperative: ['しろ', 'しろ', 'サ行變格口語命令形：する → しろ（書面為 せよ）'],
      };
      const [w, r, rule] = map[form];
      return { formKey: form, formLabel: meta.label, answer: prefixW + w, reading: prefixR + r, ruleZh: rule };
    } else {
      // 来る
      const map: Record<VerbFormKey, [string, string, string]> = {
        masu: ['来ます', 'きます', 'カ行變格不規則：来(く)る → 来(き)ます'],
        nai: ['来ない', 'こない', 'カ行變格必考！来(く)る 的ない形讀作「こない」'],
        te: ['来て', 'きて', 'カ行變格不規則：来(く)る → 来(き)て'],
        ta: ['来た', 'きた', 'カ行變格不規則：来(く)る → 来(き)た'],
        potential: ['来られる', 'こられる', 'カ行變格不規則：来(く)る → 来(こ)られる'],
        volitional: ['来よう', 'こよう', 'カ行變格不規則：来(く)る → 来(こ)よう'],
        ba: ['来れば', 'くれば', 'カ行變格不規則：来(く)る → 来(く)れば'],
        passive: ['来られる', 'こられる', 'カ行變格不規則：来(く)る → 来(こ)られる'],
        causative: ['来させる', 'こさせる', 'カ行變格不規則：来(く)る → 来(こ)させる'],
        imperative: ['来い', 'こい', 'カ行變格不規則命令形：来(く)る → 来(こ)い'],
      };
      const [w, r, rule] = map[form];
      return { formKey: form, formLabel: meta.label, answer: prefixW + w, reading: prefixR + r, ruleZh: rule };
    }
  }

  const stemW = dictionary.slice(0, -1);
  const stemR = reading.slice(0, -1);
  const last = dictionary.slice(-1);

  // Ichidan (Group II)
  if (group === 'ichidan') {
    const map: Record<VerbFormKey, [string, string]> = {
      masu: ['ます', '一段動詞（II類）：直接去「る」＋ ます'],
      nai: ['ない', '一段動詞（II類）：直接去「る」＋ ない'],
      te: ['て', '一段動詞（II類）：直接去「る」＋ て'],
      ta: ['た', '一段動詞（II類）：直接去「る」＋ た'],
      potential: ['られる', '一段動詞（II類）：直接去「る」＋ られる（口語常簡稱「ら抜き」）'],
      volitional: ['よう', '一段動詞（II類）：直接去「る」＋ よう'],
      ba: ['れば', '一段動詞（II類）：直接去「る」＋ れば'],
      passive: ['られる', '一段動詞（II類）：直接去「る」＋ られる'],
      causative: ['させる', '一段動詞（II類）：直接去「る」＋ させる'],
      imperative: ['ろ', '一段動詞（II類）：直接去「る」＋ ろ'],
    };
    const [suffix, rule] = map[form];
    return {
      formKey: form,
      formLabel: meta.label,
      answer: stemW + suffix,
      reading: stemR + suffix,
      ruleZh: rule,
    };
  }

  // Godan (Group I)
  const row = GODAN_ROWS[last];
  const isIku = dictionary === '行く';

  switch (form) {
    case 'masu':
      return {
        formKey: form,
        formLabel: meta.label,
        answer: stemW + row.i + 'ます',
        reading: stemR + row.i + 'ます',
        ruleZh: `五段動詞（I類）：語尾「${last}」移到 い段「${row.i}」＋ ます`,
      };
    case 'nai':
      return {
        formKey: form,
        formLabel: meta.label,
        answer: stemW + row.a + 'ない',
        reading: stemR + row.a + 'ない',
        ruleZh:
          last === 'う'
            ? '五段動詞特例：語尾「う」的ない形不是「あ」，必須變成「わ」＋ ない！'
            : `五段動詞（I類）：語尾「${last}」移到 あ段「${row.a}」＋ ない`,
      };
    case 'te':
      if (isIku) {
        return {
          formKey: form,
          formLabel: meta.label,
          answer: '行って',
          reading: 'いって',
          ruleZh: '重要例外！五段動詞「行く」雖為「く」結尾，但て形是促音便「行って」（非 行いて）！',
        };
      }
      return {
        formKey: form,
        formLabel: meta.label,
        answer: stemW + row.te,
        reading: stemR + row.te,
        ruleZh: `五段動詞て形：${row.teRule}`,
      };
    case 'ta':
      if (isIku) {
        return {
          formKey: form,
          formLabel: meta.label,
          answer: '行った',
          reading: 'いった',
          ruleZh: '重要例外！「行く」的た形同て形規則，為「行った」（非 行いた）！',
        };
      }
      return {
        formKey: form,
        formLabel: meta.label,
        answer: stemW + row.ta,
        reading: stemR + row.ta,
        ruleZh: `五段動詞た形：與て形音便規則完全相同，將 て／で 換成 た／だ →「${row.ta}」`,
      };
    case 'potential':
      return {
        formKey: form,
        formLabel: meta.label,
        answer: stemW + row.e + 'る',
        reading: stemR + row.e + 'る',
        ruleZh: `五段動詞可能形：語尾「${last}」移到 え段「${row.e}」＋ る`,
      };
    case 'volitional':
      return {
        formKey: form,
        formLabel: meta.label,
        answer: stemW + row.o + 'う',
        reading: stemR + row.o + 'う',
        ruleZh: `五段動詞意志形：語尾「${last}」移到 お段「${row.o}」＋ う`,
      };
    case 'ba':
      return {
        formKey: form,
        formLabel: meta.label,
        answer: stemW + row.e + 'ば',
        reading: stemR + row.e + 'ば',
        ruleZh: `五段動詞假定ば形：語尾「${last}」移到 え段「${row.e}」＋ ば`,
      };
    case 'passive':
      return {
        formKey: form,
        formLabel: meta.label,
        answer: stemW + row.a + 'れる',
        reading: stemR + row.a + 'れる',
        ruleZh: `五段動詞被動形：語尾「${last}」移到 あ段「${row.a}」＋ れる`,
      };
    case 'causative':
      return {
        formKey: form,
        formLabel: meta.label,
        answer: stemW + row.a + 'せる',
        reading: stemR + row.a + 'せる',
        ruleZh: `五段動詞使役形：語尾「${last}」移到 あ段「${row.a}」＋ せる`,
      };
    case 'imperative':
      return {
        formKey: form,
        formLabel: meta.label,
        answer: stemW + row.e,
        reading: stemR + row.e,
        ruleZh: `五段動詞命令形：語尾「${last}」直接移到 え段「${row.e}」`,
      };
  }
}

export function conjugateAdj(adj: AdjSeed, form: AdjFormKey): ConjugatedResult {
  const meta = ADJ_FORM_META[form];
  const { dictionary, reading, adjType } = adj;

  if (adjType === 'i_adj') {
    const isIi = dictionary === 'いい';
    const stemW = isIi ? 'よ' : dictionary.slice(0, -1);
    const stemR = isIi ? 'よ' : reading.slice(0, -1);
    const iiPrefix = isIi ? '「いい」為特例，必須先還原成「よい」再變化：' : '';

    switch (form) {
      case 'negative':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: stemW + 'くない',
          reading: stemR + 'くない',
          ruleZh: `${iiPrefix}い形容詞否定：去「い」＋ くない（丁寧：〜くないです／〜くありません）`,
        };
      case 'past':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: stemW + 'かった',
          reading: stemR + 'かった',
          ruleZh: `${iiPrefix}い形容詞過去式：去「い」＋ かった`,
        };
      case 'past_negative':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: stemW + 'くなかった',
          reading: stemR + 'くなかった',
          ruleZh: `${iiPrefix}い形容詞過去否定：去「い」＋ くなかった`,
        };
      case 'te':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: stemW + 'くて',
          reading: stemR + 'くて',
          ruleZh: `${iiPrefix}い形容詞て形：去「い」＋ くて`,
        };
      case 'adverb':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: stemW + 'く',
          reading: stemR + 'く',
          ruleZh: `${iiPrefix}い形容詞修飾動詞（副詞化）：去「い」＋ く（例：高く売る／よく寝る）`,
        };
      case 'noun_modifier':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: dictionary + '＋名詞',
          reading: reading + '＋めいし',
          ruleZh: 'い形容詞修飾名詞：直接接名詞，不加「な」或「の」（例：高い山／いい天気）',
        };
    }
  } else {
    // na_adj
    const trapPrefix = adj.trapNote ? `⚠️ ${adj.trapNote} ` : '';
    switch (form) {
      case 'negative':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: dictionary + 'じゃない',
          reading: reading + 'じゃない',
          ruleZh: `${trapPrefix}な形容詞否定：直接 ＋ じゃない（正式：ではない／ではありません）`,
        };
      case 'past':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: dictionary + 'だった',
          reading: reading + 'だった',
          ruleZh: `${trapPrefix}な形容詞過去式：直接 ＋ だった（丁寧：でした）`,
        };
      case 'past_negative':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: dictionary + 'じゃなかった',
          reading: reading + 'じゃなかった',
          ruleZh: `${trapPrefix}な形容詞過去否定：直接 ＋ じゃなかった（丁寧：ではありませんでした）`,
        };
      case 'te':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: dictionary + 'で',
          reading: reading + 'で',
          ruleZh: `${trapPrefix}な形容詞て形：直接 ＋ で（例：静かで綺麗な部屋）`,
        };
      case 'adverb':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: dictionary + 'に',
          reading: reading + 'に',
          ruleZh: `${trapPrefix}な形容詞修飾動詞（副詞化）：直接 ＋ に（例：静かに話す／きれいに掃除する）`,
        };
      case 'noun_modifier':
        return {
          formKey: form,
          formLabel: meta.label,
          answer: dictionary + 'な＋名詞',
          reading: reading + 'な＋めいし',
          ruleZh: `${trapPrefix}な形容詞修飾名詞：必須加上「な」再接名詞（例：静かな部屋／きれいな花）`,
        };
    }
  }
}

/** Generate smart, plausible distractors for verb conjugation quizzes */
function buildVerbDistractors(verb: VerbSeed, form: VerbFormKey, correct: string): string[] {
  const stem = verb.dictionary.slice(0, -1);
  const candidates = new Set<string>();

  if (verb.dictionary === '行く' && (form === 'te' || form === 'ta')) {
    candidates.add(form === 'te' ? '行いて' : '行いた');
    candidates.add(form === 'te' ? '行んで' : '行んだ');
    candidates.add(form === 'te' ? '行きて' : '行きた');
  } else if (verb.group === 'godan') {
    const last = verb.dictionary.slice(-1);
    const row = GODAN_ROWS[last];
    if (form === 'te') {
      candidates.add(stem + 'て');
      candidates.add(stem + 'いて');
      candidates.add(stem + 'んで');
      candidates.add(stem + 'って');
      candidates.add(stem + row.i + 'て');
    } else if (form === 'ta') {
      candidates.add(stem + 'た');
      candidates.add(stem + 'いた');
      candidates.add(stem + 'んだ');
      candidates.add(stem + 'った');
      candidates.add(stem + row.i + 'た');
    } else if (form === 'nai') {
      candidates.add(stem + 'ない');
      candidates.add(stem + row.i + 'ない');
      candidates.add(stem + row.e + 'ない');
      if (last === 'う') candidates.add(stem + 'あない');
    } else if (form === 'masu') {
      candidates.add(stem + 'ます');
      candidates.add(stem + row.e + 'ます');
      candidates.add(stem + row.a + 'ます');
    } else if (form === 'potential') {
      candidates.add(stem + 'られる');
      candidates.add(stem + row.a + 'れる');
      candidates.add(stem + row.i + 'れる');
    } else {
      candidates.add(stem + 'よう');
      candidates.add(stem + row.a + 'れる');
      candidates.add(stem + row.e + 'ば');
      candidates.add(stem + row.a + 'せる');
      candidates.add(stem + 'られる');
    }
  } else if (verb.group === 'ichidan') {
    candidates.add(stem + 'って');
    candidates.add(stem + 'らない');
    candidates.add(stem + 'ります');
    candidates.add(stem + 'った');
    candidates.add(stem + 'れる');
    candidates.add(stem + 'ろう');
    candidates.add(stem + 'れば');
    candidates.add(stem + 'て');
    candidates.add(stem + 'ない');
  } else {
    // irregular
    if (verb.dictionary === '来る') {
      ['来ます', '来ない', '来て', '来た', '来られる', '来よう', '来れば', '来ない（きない）', '来って'].forEach((c) =>
        candidates.add(c)
      );
    } else {
      ['します', 'しない', 'して', 'した', 'できる', 'すれる', 'すない', 'しよう', 'すれば', 'される'].forEach((c) =>
        candidates.add(c)
      );
    }
  }

  candidates.delete(correct);
  return Array.from(candidates).slice(0, 3);
}

/** Generate plausible learner-trap distractors for adjective conjugation */
function buildAdjDistractors(adj: AdjSeed, form: AdjFormKey, correct: string): string[] {
  const candidates = new Set<string>();
  const stem = adj.dictionary.endsWith('い') ? adj.dictionary.slice(0, -1) : adj.dictionary;

  if (adj.dictionary === 'いい') {
    ['いくない', 'いかった', 'いくて', 'いじゃない', 'よじゃない', 'よくない', 'よかった', 'よくて', 'よく'].forEach((c) =>
      candidates.add(c)
    );
  } else if (adj.adjType === 'i_adj') {
    candidates.add(adj.dictionary + 'じゃない');
    candidates.add(adj.dictionary + 'だった');
    candidates.add(adj.dictionary + 'で');
    candidates.add(adj.dictionary + 'に');
    candidates.add(stem + 'くない');
    candidates.add(stem + 'かった');
    candidates.add(stem + 'くて');
    candidates.add(stem + 'くなかった');
    candidates.add(stem + 'く');
    if (form === 'noun_modifier') {
      candidates.clear();
      candidates.add(adj.dictionary + 'な＋名詞');
      candidates.add(adj.dictionary + 'の＋名詞');
      candidates.add(stem + 'く＋名詞');
    }
  } else {
    // na_adj (especially traps like きれい・嫌い・有名!)
    candidates.add(stem + 'くない');
    candidates.add(stem + 'かった');
    candidates.add(stem + 'くて');
    candidates.add(stem + 'く');
    candidates.add(adj.dictionary + 'じゃない');
    candidates.add(adj.dictionary + 'だった');
    candidates.add(adj.dictionary + 'で');
    candidates.add(adj.dictionary + 'に');
    if (form === 'noun_modifier') {
      candidates.clear();
      candidates.add(adj.dictionary + '＋名詞');
      candidates.add(adj.dictionary + 'の＋名詞');
      candidates.add(adj.dictionary + 'に＋名詞');
    }
  }

  candidates.delete(correct);
  return Array.from(candidates).slice(0, 3);
}

function shuffleWithAnswer(correct: string, distractors: string[]): { options: string[]; answerIndex: number } {
  const arr = [correct, ...distractors.slice(0, 3)];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return { options: arr, answerIndex: arr.indexOf(correct) };
}

/** Pick appropriate conjugation forms for a given JLPT level */
export function formsForVerbLevel(level: JlptLevel): VerbFormKey[] {
  switch (level) {
    case 'N5':
      return ['masu', 'nai', 'te', 'ta'];
    case 'N4':
      return ['te', 'nai', 'potential', 'volitional', 'ba', 'passive', 'causative'];
    case 'N3':
      return ['potential', 'passive', 'causative', 'ba', 'imperative', 'volitional'];
    case 'N2':
    case 'N1':
      return ['passive', 'causative', 'ba', 'potential', 'imperative'];
  }
}

export function generateVerbQuestion(verb: VerbSeed, preferredForm?: VerbFormKey): AdaptiveQuestion {
  const forms = formsForVerbLevel(verb.level);
  const form = preferredForm ?? forms[Math.floor(Math.random() * forms.length)];
  const result = conjugateVerb(verb, form);
  const distractors = buildVerbDistractors(verb, form, result.answer);
  const { options, answerIndex } = shuffleWithAnswer(result.answer, distractors);

  const groupLabel =
    verb.group === 'godan' ? '五段動詞 (I類)' : verb.group === 'ichidan' ? '一段動詞 (II類)' : '不規則動詞 (III類)';

  return {
    id: `${verb.id}-${form}`,
    questionUid: `${verb.id}-${form}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    level: verb.level,
    category: 'verb_conj',
    titleLabel: `動詞${VERB_FORM_META[form].short}：${verb.dictionary}`,
    promptType: 'text',
    promptRuby: `請將「${verb.ruby}（${verb.meaningZh}）」變化為【${VERB_FORM_META[form].label}】`,
    promptPlain: result.answer,
    questionAudioJp: verb.reading,
    answerAudioJp: result.reading,
    promptSubZh: `詞類提示：${groupLabel} ｜ 用途：${VERB_FORM_META[form].meaningHint}`,
    options: options.map((opt) => ({ label: opt })),
    answerIndex,
    explanationZh: `${result.ruleZh}。正確答案為「${result.answer}（${result.reading}）」。${verb.exceptionNote ? ` 💡 ${verb.exceptionNote}` : ''}`,
    ruleTag: `動詞變化・${VERB_FORM_META[form].short}`,
  };
}

export function generateAdjQuestion(adj: AdjSeed, preferredForm?: AdjFormKey): AdaptiveQuestion {
  const forms: AdjFormKey[] = ['negative', 'past', 'past_negative', 'te', 'adverb', 'noun_modifier'];
  const form = preferredForm ?? forms[Math.floor(Math.random() * forms.length)];
  const result = conjugateAdj(adj, form);
  const distractors = buildAdjDistractors(adj, form, result.answer);
  const { options, answerIndex } = shuffleWithAnswer(result.answer, distractors);

  return {
    id: `${adj.id}-${form}`,
    questionUid: `${adj.id}-${form}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    level: adj.level,
    category: 'adj_conj',
    titleLabel: `形容詞${ADJ_FORM_META[form].short}：${adj.dictionary}`,
    promptType: 'text',
    promptRuby: `請將「${adj.ruby}（${adj.meaningZh}）」變化為【${ADJ_FORM_META[form].label}】`,
    promptPlain: result.answer.replace('＋名詞', ''),
    questionAudioJp: adj.reading,
    answerAudioJp: result.reading.replace('＋めいし', ''),
    promptSubZh: `考點：先分辨是「い形容詞」還是「な形容詞」再變化！`,
    options: options.map((opt) => ({ label: opt })),
    answerIndex,
    explanationZh: `${result.ruleZh}。正確答案為「${result.answer}」。`,
    ruleTag: `形容詞變化・${adj.adjType === 'i_adj' ? 'い形容詞' : 'な形容詞'}`,
  };
}

/** Generate a pool of conjugation tracking items so the Foundation Map tracks verb & adj mastery cleanly */
export function getCoreVerbConjugationItems(): { id: string; level: JlptLevel; verb: VerbSeed; form: VerbFormKey }[] {
  const items: { id: string; level: JlptLevel; verb: VerbSeed; form: VerbFormKey }[] = [];
  VERB_SEEDS.forEach((verb) => {
    const forms = formsForVerbLevel(verb.level).slice(0, 2);
    forms.forEach((form) => {
      items.push({ id: `${verb.id}-${form}`, level: verb.level, verb, form });
    });
  });
  return items;
}

export function getCoreAdjConjugationItems(): { id: string; level: JlptLevel; adj: AdjSeed; form: AdjFormKey }[] {
  const coreForms: AdjFormKey[] = ['negative', 'past', 'te', 'adverb'];
  const items: { id: string; level: JlptLevel; adj: AdjSeed; form: AdjFormKey }[] = [];
  ADJ_SEEDS.forEach((adj, idx) => {
    const form = coreForms[idx % coreForms.length];
    items.push({ id: `${adj.id}-${form}`, level: adj.level, adj, form });
  });
  return items;
}
