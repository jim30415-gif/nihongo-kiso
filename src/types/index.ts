export type JlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export const JLPT_LEVELS: JlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];

/** Higher index = higher difficulty (N5=0, N4=1, N3=2, N2=3, N1=4) */
export const LEVEL_RANK: Record<JlptLevel, number> = {
  N5: 0,
  N4: 1,
  N3: 2,
  N2: 3,
  N1: 4,
};

export type StudyCategory =
  | 'vocab'
  | 'grammar'
  | 'verb_conj'
  | 'adj_conj'
  | 'particle'
  | 'pattern'
  | 'reading'
  | 'listening';

export const CATEGORY_META: Record<
  StudyCategory,
  { label: string; shortLabel: string; description: string; isFoundationCore: boolean }
> = {
  vocab: {
    label: '單字語彙',
    shortLabel: '單字',
    description: 'N5～N1 核心詞彙、假名讀音、詞性與繁中對照例句',
    isFoundationCore: true,
  },
  grammar: {
    label: '一般文法',
    shortLabel: '文法',
    description: '系統化文法接續、繁中精解與易混淆比較',
    isFoundationCore: true,
  },
  verb_conj: {
    label: '動詞變化',
    shortLabel: '動詞變化',
    description: '五段・一段・不規則動詞活用與規則推演練習',
    isFoundationCore: true,
  },
  adj_conj: {
    label: '形容詞變化',
    shortLabel: '形容詞',
    description: 'い形容詞與な形容詞時態、否定、て形與副詞化',
    isFoundationCore: true,
  },
  particle: {
    label: '助詞用法',
    shortLabel: '助詞',
    description: 'は／が、に／で、を、へ、のに等繁中母語者易錯助詞精講',
    isFoundationCore: true,
  },
  pattern: {
    label: '實用句型',
    shortLabel: '句型',
    description: '高頻日語句型架構、語氣差異與填空組句訓練',
    isFoundationCore: false,
  },
  reading: {
    label: '分級閱讀',
    shortLabel: '閱讀',
    description: 'N5～N1 短文與長文讀解，附振假名、逐句繁中與理解測驗',
    isFoundationCore: false,
  },
  listening: {
    label: '聽力實戰',
    shortLabel: '聽力',
    description: '多語速日語對話與即時應答，答題後解鎖逐字稿與翻譯',
    isFoundationCore: false,
  },
};

export const ALL_CATEGORIES: StudyCategory[] = [
  'vocab',
  'grammar',
  'verb_conj',
  'adj_conj',
  'particle',
  'pattern',
  'reading',
  'listening',
];

export interface VocabItem {
  id: string;
  level: JlptLevel;
  word: string; // e.g. 食べる
  ruby: string; // e.g. 食[た]べる
  reading: string; // e.g. たべる
  pos: string; // e.g. 一段動詞 (II)
  meaningZh: string; // Traditional Chinese
  exampleJp: string; // with ruby markup
  examplePlain: string; // plain Japanese for TTS
  exampleZh: string;
  noteZh?: string;
  source?: 'builtin' | 'anki' | 'spoken' | 'manual';
}

export interface GrammarExample {
  jpRuby: string;
  jpPlain: string;
  zh: string;
}

export interface GrammarPoint {
  id: string;
  level: JlptLevel;
  category: 'grammar' | 'particle' | 'pattern';
  title: string; // e.g. ～ている
  titleRuby?: string;
  meaningZh: string;
  connection: string; // e.g. 動詞て形 + いる
  explanationZh: string;
  pitfallZh?: string; // Common mistake for Traditional Chinese speakers
  register?: '口語' | '通用' | '書面' | '敬語/商務';
  examples: GrammarExample[];
  quiz: {
    promptRuby: string;
    promptPlain: string;
    promptZh: string;
    options: string[];
    answerIndex: number;
    explanationZh: string;
  };
}

export type VerbGroup = 'godan' | 'ichidan' | 'irregular';

export type VerbFormKey =
  | 'masu'
  | 'nai'
  | 'te'
  | 'ta'
  | 'potential'
  | 'volitional'
  | 'ba'
  | 'passive'
  | 'causative'
  | 'imperative';

export interface VerbSeed {
  id: string;
  level: JlptLevel;
  dictionary: string; // 書く
  ruby: string; // 書[か]く
  reading: string; // かく
  group: VerbGroup;
  meaningZh: string;
  exceptionNote?: string;
}

export type AdjType = 'i_adj' | 'na_adj';

export type AdjFormKey =
  | 'negative'
  | 'past'
  | 'past_negative'
  | 'te'
  | 'adverb'
  | 'noun_modifier';

export interface AdjSeed {
  id: string;
  level: JlptLevel;
  dictionary: string; // 高い or きれい
  ruby: string; // 高[たか]い
  reading: string; // たかい
  adjType: AdjType;
  meaningZh: string;
  trapNote?: string; // e.g. きれい雖以い結尾但是な形容詞
}

export interface ReadingSentence {
  jpRuby: string;
  jpPlain: string;
  zh: string;
}

export interface ReadingPassage {
  id: string;
  level: JlptLevel;
  titleRuby: string;
  titlePlain: string;
  titleZh: string;
  genre: string;
  sourceNote: string;
  sentences: ReadingSentence[];
  keyPoints: { term: string; reading: string; meaningZh: string }[];
  questions: {
    id: string;
    questionRuby: string;
    questionZh: string;
    options: string[];
    answerIndex: number;
    explanationZh: string;
  }[];
}

export interface ListeningTurn {
  speaker: 'A' | 'B' | 'N'; // N = narrator
  speakerLabel: string; // e.g. 女、男、店員、旁白
  voiceProfile: 'female' | 'male' | 'neutral';
  jpRuby: string;
  jpPlain: string;
  zh: string;
}

export interface ListeningExercise {
  id: string;
  level: JlptLevel;
  taskType: '課題理解' | '重點理解' | '即時應答' | '綜合理解';
  titleZh: string;
  situationZh: string;
  turns: ListeningTurn[];
  questionJpRuby: string;
  questionJpPlain: string;
  questionZh: string;
  options: { jpRuby: string; jpPlain: string; zh: string }[];
  answerIndex: number;
  explanationZh: string;
}

/** Unified quiz question passed into the Adaptive Foundation-Lock Arena */
export interface AdaptiveQuestion {
  id: string; // Progress tracking item ID
  questionUid: string; // Unique instance ID for dynamic drills
  level: JlptLevel;
  category: StudyCategory;
  titleLabel: string; // Short human-readable label (e.g. "動詞て形：書く", "助詞：に vs で")
  promptType: 'text' | 'audio' | 'reading_snippet';
  promptRuby: string;
  promptPlain: string;
  questionAudioJp?: string; // Guaranteed Japanese-only audio for the question (omit if prompt is Chinese/cloze)
  answerAudioJp?: string; // Guaranteed Japanese-only audio for the correct answer / complete sentence
  promptSubZh?: string;
  contextSnippet?: string;
  audioTurns?: ListeningTurn[];
  options: { label: string; subZh?: string }[];
  answerIndex: number;
  explanationZh: string;
  ruleTag?: string; // e.g. "五段動詞 て形音便"
}

export type HealthStatus = 'unseen' | 'solid' | 'rusty' | 'cracked';

export interface ItemProgress {
  itemId: string;
  level: JlptLevel;
  category: StudyCategory;
  mastery: number; // 0 - 100
  intervalDays: number;
  easeFactor: number;
  reps: number;
  consecutiveCorrect: number;
  failCount: number;
  lastReviewedAt: string | null; // ISO timestamp
  nextDueAt: string | null; // ISO timestamp
  lastResult: 'correct' | 'wrong' | null;
}

export interface FoundationLockState {
  isLocked: boolean;
  lockedLevel: JlptLevel | null;
  lockedCategory: StudyCategory | null;
  triggerItemId: string | null;
  triggerItemLabel: string | null;
  currentStreak: number;
  requiredStreak: number;
  lockedAt: string | null;
  recentHistory: ('correct' | 'wrong')[];
  /** Guaranteed count of consecutive targetLevel questions right after unlocking from a lower-level lock */
  postUnlockTargetQuota?: number;
}

export interface CustomCard {
  id: string;
  source: 'anki' | 'spoken' | 'manual';
  level: JlptLevel;
  category: 'vocab' | 'grammar' | 'pattern';
  frontJp: string;
  reading: string;
  meaningZh: string;
  exampleJp?: string;
  exampleZh?: string;
  notes?: string;
  tags: string[];
  createdAt: string;
}

export interface UserSettings {
  targetLevel: JlptLevel;
  requiredLockStreak: number; // default 4 (user can pick 3-7)
  showFurigana: boolean;
  showTranslation: boolean;
  speechRate: number; // 0.75 | 1.0 | 1.15
  ttsMode: 'auto' | 'cloud_ja' | 'browser_ja';
  theme: 'system' | 'light' | 'dark';
  geminiApiKey: string;
  voicevoxUrl: string; // optional e.g. http://127.0.0.1:50021
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export interface StudySessionMeta {
  lastActiveItemId: string | null;
  lastActiveLabel: string | null;
  lastActiveLevel: JlptLevel | null;
  lastActiveCategory: StudyCategory | null;
  lastStudyDate: string | null; // YYYY-MM-DD
  dailyStreak: number;
  totalReviews: number;
  todayReviews: number;
}

export interface AppPersistedState {
  version: number;
  settings: UserSettings;
  progress: Record<string, ItemProgress>;
  foundationLock: FoundationLockState;
  customCards: CustomCard[];
  session: StudySessionMeta;
}

// Daily Spoken Translator types
export type SpokenOccasion =
  | 'casual'
  | 'restaurant'
  | 'travel'
  | 'workplace'
  | 'apology_leave'
  | 'shopping'
  | 'messaging'
  | 'help';

export type SpokenAudience = 'friend' | 'polite' | 'staff' | 'keigo';

export interface SpokenRegisterVariant {
  audience: SpokenAudience;
  label: string;
  jpRuby: string;
  jpPlain: string;
  romaji: string;
  toneNoteZh: string;
}

export interface SpokenTranslationResult {
  inputZh: string;
  occasion: SpokenOccasion;
  targetAudience: SpokenAudience;
  primary: SpokenRegisterVariant;
  comparisons: SpokenRegisterVariant[];
  breakdown: { term: string; reading: string; roleZh: string }[];
  etiquetteTipZh: string;
  engineUsed: 'gemini' | 'free_cloud' | 'offline_match' | 'offline_composer';
}

export type AppTab = 'map' | 'practice' | 'study' | 'spoken' | 'resources' | 'settings';
