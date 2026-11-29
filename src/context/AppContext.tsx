import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { buildUnifiedCatalog, type TrackableCatalogItem } from '../data/allContent';
import {
  buildReturningN3DemoProgress,
  DEFAULT_FOUNDATION_LOCK,
  evaluateAnswerWithFoundationLock,
  type AnswerEvaluationOutput,
} from '../engine/foundationEngine';
import { createEmptyState, loadLocalState, saveLocalState } from '../services/storageService';
import { getCurrentSupabaseUser, syncWithSupabase } from '../services/supabaseService';
import type {
  AppPersistedState,
  AppTab,
  CustomCard,
  JlptLevel,
  StudyCategory,
  UserSettings,
} from '../types';

export interface ToastItem {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
  message: string;
}

export interface PracticeLaunchConfig {
  level?: JlptLevel | 'auto';
  category?: StudyCategory | 'all';
  nonce: number;
}

interface AppContextValue {
  state: AppPersistedState;
  catalog: TrackableCatalogItem[];
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  practiceConfig: PracticeLaunchConfig;
  launchPractice: (opts?: { level?: JlptLevel | 'auto'; category?: StudyCategory | 'all' }) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  recordQuizAnswer: (params: {
    id: string;
    level: JlptLevel;
    category: StudyCategory;
    titleLabel: string;
    isCorrect: boolean;
  }) => AnswerEvaluationOutput;
  addCustomCards: (cards: CustomCard[]) => number;
  removeCustomCard: (id: string) => void;
  resetAllProgress: () => void;
  loadReturningN3Demo: () => void;
  importFullBackup: (rawJson: string) => boolean;
  manualReleaseLock: () => void;
  // Cloud Sync
  cloudUserEmail: string | null;
  cloudSyncing: boolean;
  lastSyncedAt: string | null;
  refreshCloudUser: () => Promise<void>;
  triggerCloudSync: (silent?: boolean) => Promise<void>;
  // Toasts
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppPersistedState>(() => loadLocalState());
  const [activeTab, setActiveTab] = useState<AppTab>('map');
  const [practiceConfig, setPracticeConfig] = useState<PracticeLaunchConfig>({
    level: 'auto',
    category: 'all',
    nonce: 0,
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [cloudUserEmail, setCloudUserEmail] = useState<string | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const catalog = useMemo(() => buildUnifiedCatalog(state.customCards), [state.customCards]);

  // Persist to localStorage on state changes
  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  // Apply theme & update mobile status bar theme-color dynamically
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', state.settings.theme);
    }

    const isDark =
      state.settings.theme === 'dark' ||
      (state.settings.theme === 'system' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    const metaLight = document.querySelector('meta[name="theme-color"][media*="light"]');
    const metaDark = document.querySelector('meta[name="theme-color"][media*="dark"]');
    if (state.settings.theme !== 'system') {
      const col = isDark ? '#161513' : '#F7F4EE';
      metaLight?.setAttribute('content', col);
      metaDark?.setAttribute('content', col);
    } else {
      metaLight?.setAttribute('content', '#F7F4EE');
      metaDark?.setAttribute('content', '#161513');
    }
  }, [state.settings.theme]);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshCloudUser = useCallback(async () => {
    try {
      const user = await getCurrentSupabaseUser(
        state.settings.supabaseUrl,
        state.settings.supabaseAnonKey
      );
      setCloudUserEmail(user?.email ?? null);
    } catch {
      setCloudUserEmail(null);
    }
  }, [state.settings.supabaseUrl, state.settings.supabaseAnonKey]);

  useEffect(() => {
    let active = true;
    getCurrentSupabaseUser(state.settings.supabaseUrl, state.settings.supabaseAnonKey)
      .then((user) => {
        if (active) setCloudUserEmail(user?.email ?? null);
      })
      .catch(() => {
        if (active) setCloudUserEmail(null);
      });
    return () => {
      active = false;
    };
  }, [state.settings.supabaseUrl, state.settings.supabaseAnonKey]);

  const triggerCloudSync = useCallback(
    async (silent = false) => {
      if (!state.settings.supabaseUrl || !state.settings.supabaseAnonKey) {
        if (!silent) pushToast('尚未填寫 Supabase 連線設定，目前資料安全保存在本機。', 'info');
        return;
      }
      setCloudSyncing(true);
      try {
        const { mergedState, pushedCount, pulledCount } = await syncWithSupabase(state);
        setState(mergedState);
        setLastSyncedAt(new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' }));
        if (!silent) {
          pushToast(`雲端同步完成！已上傳 ${pushedCount} 筆，合併雲端 ${pulledCount} 筆。`, 'success');
        }
      } catch (err) {
        if (!silent) {
          pushToast(err instanceof Error ? err.message : '雲端同步失敗', 'danger');
        }
      } finally {
        setCloudSyncing(false);
      }
    },
    [state, pushToast]
  );

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      foundationLock:
        patch.requiredLockStreak !== undefined
          ? { ...prev.foundationLock, requiredStreak: patch.requiredLockStreak }
          : prev.foundationLock,
    }));
  }, []);

  const launchPractice = useCallback(
    (opts?: { level?: JlptLevel | 'auto'; category?: StudyCategory | 'all' }) => {
      setPracticeConfig({
        level: opts?.level ?? 'auto',
        category: opts?.category ?? 'all',
        nonce: Date.now(),
      });
      setActiveTab('practice');
    },
    []
  );

  const recordQuizAnswer = useCallback(
    (params: {
      id: string;
      level: JlptLevel;
      category: StudyCategory;
      titleLabel: string;
      isCorrect: boolean;
    }): AnswerEvaluationOutput => {
      const outcome = evaluateAnswerWithFoundationLock({
        item: {
          id: params.id,
          level: params.level,
          category: params.category,
          titleLabel: params.titleLabel,
        },
        isCorrect: params.isCorrect,
        existingProgress: state.progress[params.id],
        currentLock: state.foundationLock,
        targetLevel: state.settings.targetLevel,
        requiredStreak: state.settings.requiredLockStreak,
      });

      const today = getTodayStr();
      setState((prev) => {
        const isSameDay = prev.session.lastStudyDate === today;
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(
          2,
          '0'
        )}-${String(yesterday.getDate()).padStart(2, '0')}`;

        const nextStreak = isSameDay
          ? Math.max(1, prev.session.dailyStreak)
          : prev.session.lastStudyDate === yesterdayStr
          ? prev.session.dailyStreak + 1
          : 1;

        return {
          ...prev,
          progress: {
            ...prev.progress,
            [params.id]: outcome.nextItemProgress,
          },
          foundationLock: outcome.nextLock,
          session: {
            lastActiveItemId: params.id,
            lastActiveLabel: params.titleLabel,
            lastActiveLevel: params.level,
            lastActiveCategory: params.category,
            lastStudyDate: today,
            dailyStreak: nextStreak,
            totalReviews: prev.session.totalReviews + 1,
            todayReviews: isSameDay ? prev.session.todayReviews + 1 : 1,
          },
        };
      });

      if (outcome.event === 'lock_triggered' || outcome.event === 'lock_deepened') {
        pushToast(outcome.bannerMessageZh, 'warning');
      } else if (outcome.event === 'lock_unlocked') {
        pushToast(outcome.bannerMessageZh, 'success');
      }

      return outcome;
    },
    [state.progress, state.foundationLock, state.settings.targetLevel, state.settings.requiredLockStreak, pushToast]
  );

  const addCustomCards = useCallback(
    (cards: CustomCard[]) => {
      let added = 0;
      setState((prev) => {
        const existingKeys = new Set(prev.customCards.map((c) => `${c.frontJp}::${c.meaningZh}`));
        const unique = cards.filter((c) => !existingKeys.has(`${c.frontJp}::${c.meaningZh}`));
        added = unique.length;
        return {
          ...prev,
          customCards: [...unique, ...prev.customCards],
        };
      });
      return added;
    },
    []
  );

  const removeCustomCard = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customCards: prev.customCards.filter((c) => c.id !== id),
    }));
  }, []);

  const resetAllProgress = useCallback(() => {
    setState((prev) => {
      const empty = createEmptyState();
      return {
        ...empty,
        settings: prev.settings,
        customCards: prev.customCards,
      };
    });
    pushToast('已重置所有學習進度與地基紀錄（保留個人設定與匯入卡片）。', 'info');
  }, [pushToast]);

  const loadReturningN3Demo = useCallback(() => {
    const demoProgress = buildReturningN3DemoProgress(catalog);
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, targetLevel: 'N3' },
      progress: demoProgress,
      foundationLock: { ...DEFAULT_FOUNDATION_LOCK, requiredStreak: prev.settings.requiredLockStreak },
      session: {
        lastActiveItemId: 'gr-n3-01',
        lastActiveLabel: '～わけではない',
        lastActiveLevel: 'N3',
        lastActiveCategory: 'grammar',
        lastStudyDate: prev.session.lastStudyDate,
        dailyStreak: Math.max(prev.session.dailyStreak, 3),
        totalReviews: Math.max(prev.session.totalReviews, 28),
        todayReviews: prev.session.todayReviews,
      },
    }));
    pushToast('已載入「N3 學習者久未複習（N5/N4 有破口與生鏽）」情境範例，快到地圖與練題體驗！', 'success');
  }, [catalog, pushToast]);

  const importFullBackup = useCallback(
    (rawJson: string): boolean => {
      try {
        const parsed = JSON.parse(rawJson) as AppPersistedState;
        if (!parsed || typeof parsed !== 'object' || !parsed.progress) return false;
        setState((prev) => ({
          ...prev,
          progress: parsed.progress,
          foundationLock: parsed.foundationLock ?? prev.foundationLock,
          customCards: Array.isArray(parsed.customCards) ? parsed.customCards : prev.customCards,
          session: parsed.session ?? prev.session,
          settings: {
            ...prev.settings,
            targetLevel: parsed.settings?.targetLevel ?? prev.settings.targetLevel,
            requiredLockStreak: parsed.settings?.requiredLockStreak ?? prev.settings.requiredLockStreak,
          },
        }));
        pushToast('已成功還原 JSON 備份紀錄！', 'success');
        return true;
      } catch {
        pushToast('JSON 備份檔格式無效，還原失敗。', 'danger');
        return false;
      }
    },
    [pushToast]
  );

  const manualReleaseLock = useCallback(() => {
    setState((prev) => ({
      ...prev,
      foundationLock: {
        ...DEFAULT_FOUNDATION_LOCK,
        requiredStreak: prev.settings.requiredLockStreak,
        postUnlockTargetQuota: 3,
      },
    }));
    setPracticeConfig({
      level: 'auto',
      category: 'all',
      nonce: Date.now(),
    });
    pushToast(`已手動解除地基鎖定，回到 ${state.settings.targetLevel} 主線進度。`, 'info');
  }, [pushToast, state.settings.targetLevel]);

  return (
    <AppContext.Provider
      value={{
        state,
        catalog,
        activeTab,
        setActiveTab,
        practiceConfig,
        launchPractice,
        updateSettings,
        recordQuizAnswer,
        addCustomCards,
        removeCustomCard,
        resetAllProgress,
        loadReturningN3Demo,
        importFullBackup,
        manualReleaseLock,
        cloudUserEmail,
        cloudSyncing,
        lastSyncedAt,
        refreshCloudUser,
        triggerCloudSync,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
