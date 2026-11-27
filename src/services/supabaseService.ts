import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type {
  AppPersistedState,
  CustomCard,
  FoundationLockState,
  ItemProgress,
  JlptLevel,
  StudyCategory,
} from '../types';

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export function getSupabaseClient(url: string, anonKey: string): SupabaseClient | null {
  const u = url.trim();
  const k = anonKey.trim();
  if (!u || !k || !u.startsWith('http')) return null;

  const key = `${u}::${k}`;
  if (cachedClient && cachedConfigKey === key) return cachedClient;

  cachedClient = createClient(u, k, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  cachedConfigKey = key;
  return cachedClient;
}

export async function getCurrentSupabaseUser(url: string, anonKey: string): Promise<User | null> {
  const client = getSupabaseClient(url, anonKey);
  if (!client) return null;
  const { data } = await client.auth.getUser();
  return data.user ?? null;
}

export async function signInSupabase(url: string, anonKey: string, email: string, password: string) {
  const client = getSupabaseClient(url, anonKey);
  if (!client) throw new Error('請先填寫有效的 Supabase Project URL 與 Anon Key');
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signUpSupabase(url: string, anonKey: string, email: string, password: string) {
  const client = getSupabaseClient(url, anonKey);
  if (!client) throw new Error('請先填寫有效的 Supabase Project URL 與 Anon Key');
  const { data, error } = await client.auth.signUp({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signOutSupabase(url: string, anonKey: string) {
  const client = getSupabaseClient(url, anonKey);
  if (!client) return;
  await client.auth.signOut();
}

/**
 * Bidirectional sync with Supabase free-tier PostgreSQL tables.
 * Uses last-write-wins by updated_at / lastReviewedAt so phone & desktop stay seamlessly in sync.
 */
export async function syncWithSupabase(
  state: AppPersistedState
): Promise<{ mergedState: AppPersistedState; pushedCount: number; pulledCount: number }> {
  const client = getSupabaseClient(state.settings.supabaseUrl, state.settings.supabaseAnonKey);
  if (!client) throw new Error('Supabase 尚未設定');

  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData.user) {
    throw new Error('請先登入 Supabase 帳號再執行雲端同步');
  }
  const userId = userData.user.id;
  const nowIso = new Date().toISOString();

  // 1. Pull remote tables
  const [profileRes, progressRes, lockRes, customRes] = await Promise.all([
    client.from('kiso_profiles').select('*').eq('user_id', userId).maybeSingle(),
    client.from('kiso_item_progress').select('*').eq('user_id', userId),
    client.from('kiso_foundation_lock').select('*').eq('user_id', userId).maybeSingle(),
    client.from('kiso_custom_cards').select('*').eq('user_id', userId),
  ]);

  if (progressRes.error) {
    throw new Error(
      `無法存取資料表（${progressRes.error.message}）。請確認已在 Supabase SQL Editor 執行 schema.sql！`
    );
  }

  let pulledCount = 0;

  // 2. Merge item_progress (newest lastReviewedAt wins)
  const mergedProgress: Record<string, ItemProgress> = { ...state.progress };
  for (const row of progressRes.data ?? []) {
    const remoteItem: ItemProgress = {
      itemId: row.item_id,
      level: row.level as JlptLevel,
      category: row.category as StudyCategory,
      mastery: row.mastery,
      intervalDays: row.interval_days,
      easeFactor: row.ease_factor,
      reps: row.reps,
      consecutiveCorrect: row.consecutive_correct,
      failCount: row.fail_count,
      lastReviewedAt: row.last_reviewed_at,
      nextDueAt: row.next_due_at,
      lastResult: row.last_result,
    };
    const localItem = mergedProgress[remoteItem.itemId];
    const localTs = localItem?.lastReviewedAt ? new Date(localItem.lastReviewedAt).getTime() : 0;
    const remoteTs = remoteItem.lastReviewedAt ? new Date(remoteItem.lastReviewedAt).getTime() : 0;
    if (!localItem || remoteTs > localTs) {
      mergedProgress[remoteItem.itemId] = remoteItem;
      pulledCount++;
    }
  }

  // 3. Merge custom_cards (union by id)
  const customMap = new Map<string, CustomCard>();
  state.customCards.forEach((c) => customMap.set(c.id, c));
  for (const row of customRes.data ?? []) {
    if (!customMap.has(row.id)) {
      customMap.set(row.id, {
        id: row.id,
        source: row.source,
        level: row.level as JlptLevel,
        category: row.category,
        frontJp: row.front_jp,
        reading: row.reading ?? '',
        meaningZh: row.meaning_zh,
        exampleJp: row.example_jp ?? undefined,
        exampleZh: row.example_zh ?? undefined,
        notes: row.notes ?? undefined,
        tags: Array.isArray(row.tags) ? row.tags : [],
        createdAt: row.created_at,
      });
      pulledCount++;
    }
  }
  const mergedCustomCards = Array.from(customMap.values());

  // 4. Merge foundation lock (prefer locked state or newer locked_at)
  let mergedLock: FoundationLockState = { ...state.foundationLock };
  if (lockRes.data) {
    const remoteUpdated = lockRes.data.updated_at ? new Date(lockRes.data.updated_at).getTime() : 0;
    const localLocked = state.foundationLock.lockedAt
      ? new Date(state.foundationLock.lockedAt).getTime()
      : 0;
    if (remoteUpdated > localLocked && state.session.todayReviews === 0) {
      mergedLock = {
        isLocked: lockRes.data.is_locked,
        lockedLevel: lockRes.data.locked_level,
        lockedCategory: lockRes.data.locked_category,
        triggerItemId: lockRes.data.trigger_item_id,
        triggerItemLabel: lockRes.data.trigger_item_label,
        currentStreak: lockRes.data.current_streak,
        requiredStreak: lockRes.data.required_streak,
        lockedAt: lockRes.data.locked_at,
        recentHistory: [],
      };
    }
  }

  // 5. Merge profile settings
  const mergedSession = { ...state.session };
  const mergedSettings = { ...state.settings };
  if (profileRes.data) {
    mergedSession.totalReviews = Math.max(mergedSession.totalReviews, profileRes.data.total_reviews ?? 0);
    mergedSession.dailyStreak = Math.max(mergedSession.dailyStreak, profileRes.data.daily_streak ?? 0);
    if (!mergedSession.lastActiveItemId && profileRes.data.last_active_item_id) {
      mergedSession.lastActiveItemId = profileRes.data.last_active_item_id;
      mergedSession.lastActiveLevel = profileRes.data.last_active_level;
      mergedSession.lastActiveCategory = profileRes.data.last_active_category;
    }
  }

  // 6. Push merged state back up to Supabase
  const progressRows = Object.values(mergedProgress).map((p) => ({
    user_id: userId,
    item_id: p.itemId,
    level: p.level,
    category: p.category,
    mastery: p.mastery,
    interval_days: p.intervalDays,
    ease_factor: p.easeFactor,
    reps: p.reps,
    consecutive_correct: p.consecutiveCorrect,
    fail_count: p.failCount,
    last_reviewed_at: p.lastReviewedAt,
    next_due_at: p.nextDueAt,
    last_result: p.lastResult,
    updated_at: nowIso,
  }));

  const customRows = mergedCustomCards.map((c) => ({
    id: c.id,
    user_id: userId,
    source: c.source,
    level: c.level,
    category: c.category,
    front_jp: c.frontJp,
    reading: c.reading,
    meaning_zh: c.meaningZh,
    example_jp: c.exampleJp ?? null,
    example_zh: c.exampleZh ?? null,
    notes: c.notes ?? null,
    tags: c.tags,
    created_at: c.createdAt,
  }));

  const ops: PromiseLike<unknown>[] = [
    client.from('kiso_profiles').upsert({
      user_id: userId,
      target_level: mergedSettings.targetLevel,
      required_lock_streak: mergedSettings.requiredLockStreak,
      show_furigana: mergedSettings.showFurigana,
      show_translation: mergedSettings.showTranslation,
      speech_rate: mergedSettings.speechRate,
      last_active_item_id: mergedSession.lastActiveItemId,
      last_active_category: mergedSession.lastActiveCategory,
      last_active_level: mergedSession.lastActiveLevel,
      daily_streak: mergedSession.dailyStreak,
      last_study_date: mergedSession.lastStudyDate,
      total_reviews: mergedSession.totalReviews,
      updated_at: nowIso,
    }),
    client.from('kiso_foundation_lock').upsert({
      user_id: userId,
      is_locked: mergedLock.isLocked,
      locked_level: mergedLock.lockedLevel,
      locked_category: mergedLock.lockedCategory,
      trigger_item_id: mergedLock.triggerItemId,
      trigger_item_label: mergedLock.triggerItemLabel,
      current_streak: mergedLock.currentStreak,
      required_streak: mergedLock.requiredStreak,
      locked_at: mergedLock.lockedAt,
      updated_at: nowIso,
    }),
  ];

  if (progressRows.length > 0) {
    ops.push(client.from('kiso_item_progress').upsert(progressRows));
  }
  if (customRows.length > 0) {
    ops.push(client.from('kiso_custom_cards').upsert(customRows));
  }

  await Promise.all(ops);

  const mergedState: AppPersistedState = {
    ...state,
    settings: mergedSettings,
    progress: mergedProgress,
    foundationLock: mergedLock,
    customCards: mergedCustomCards,
    session: mergedSession,
  };

  return {
    mergedState,
    pushedCount: progressRows.length + customRows.length,
    pulledCount,
  };
}
