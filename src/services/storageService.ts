import { DEFAULT_FOUNDATION_LOCK } from '../engine/foundationEngine';
import type { AppPersistedState, UserSettings } from '../types';

const STORAGE_KEY = 'kiso_nihongo_state_v1';

export function getDefaultSettings(): UserSettings {
  return {
    targetLevel: 'N3',
    requiredLockStreak: 4,
    showFurigana: true,
    showTranslation: true,
    speechRate: 1.0,
    ttsMode: 'auto',
    theme: 'system',
    geminiApiKey: (import.meta.env.VITE_GEMINI_API_KEY as string | undefined) ?? '',
    voicevoxUrl: '',
    supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '',
    supabaseAnonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '',
  };
}

export function createEmptyState(): AppPersistedState {
  const settings = getDefaultSettings();
  return {
    version: 1,
    settings,
    progress: {},
    foundationLock: { ...DEFAULT_FOUNDATION_LOCK, requiredStreak: settings.requiredLockStreak },
    customCards: [],
    session: {
      lastActiveItemId: null,
      lastActiveLabel: null,
      lastActiveLevel: null,
      lastActiveCategory: null,
      lastStudyDate: null,
      dailyStreak: 0,
      totalReviews: 0,
      todayReviews: 0,
    },
  };
}

export function loadLocalState(): AppPersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Partial<AppPersistedState>;
    const empty = createEmptyState();
    return {
      version: 1,
      settings: { ...empty.settings, ...(parsed.settings ?? {}) },
      progress: parsed.progress ?? {},
      foundationLock: { ...empty.foundationLock, ...(parsed.foundationLock ?? {}) },
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      session: { ...empty.session, ...(parsed.session ?? {}) },
    };
  } catch {
    return createEmptyState();
  }
}

export function saveLocalState(state: AppPersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function exportStateAsJson(state: AppPersistedState): string {
  // Exclude sensitive API keys from backup file by default
  const safeCopy: AppPersistedState = {
    ...state,
    settings: {
      ...state.settings,
      geminiApiKey: '',
      supabaseAnonKey: '',
    },
  };
  return JSON.stringify(safeCopy, null, 2);
}
