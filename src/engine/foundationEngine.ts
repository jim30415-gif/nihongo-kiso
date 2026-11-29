import type { TrackableCatalogItem } from '../data/allContent';
import {
  ALL_CATEGORIES,
  JLPT_LEVELS,
  LEVEL_RANK,
  type AdaptiveQuestion,
  type FoundationLockState,
  type HealthStatus,
  type ItemProgress,
  type JlptLevel,
  type StudyCategory,
} from '../types';

export const DEFAULT_FOUNDATION_LOCK: FoundationLockState = {
  isLocked: false,
  lockedLevel: null,
  lockedCategory: null,
  triggerItemId: null,
  triggerItemLabel: null,
  currentStreak: 0,
  requiredStreak: 4,
  lockedAt: null,
  recentHistory: [],
  postUnlockTargetQuota: 0,
};

/**
 * Determine an item's live Foundation Health status.
 * Solves "一陣子沒讀不知道哪些生鏽了":
 * - unseen: never practiced
 * - cracked: last attempt was wrong OR mastery < 50
 * - rusty: previously learned, but past due date (time decay!) or mastery 50-74
 * - solid: mastery >= 75 and still fresh within SRS interval
 */
export function getItemHealth(progress: ItemProgress | undefined, nowMs = Date.now()): HealthStatus {
  if (!progress || !progress.lastReviewedAt) return 'unseen';
  if (progress.lastResult === 'wrong' || progress.mastery < 50) return 'cracked';

  const dueMs = progress.nextDueAt ? new Date(progress.nextDueAt).getTime() : 0;
  if (dueMs > 0 && nowMs > dueMs) return 'rusty';
  if (progress.mastery < 75) return 'rusty';
  return 'solid';
}

export interface HeatmapCellStats {
  level: JlptLevel;
  category: StudyCategory;
  total: number;
  solid: number;
  rusty: number;
  cracked: number;
  unseen: number;
  dominantStatus: HealthStatus;
  healthScore: number; // 0-100
}

export function buildFoundationHeatmap(
  catalog: TrackableCatalogItem[],
  progressMap: Record<string, ItemProgress>,
  nowMs = Date.now()
): HeatmapCellStats[] {
  const cells: HeatmapCellStats[] = [];

  for (const level of JLPT_LEVELS) {
    for (const category of ALL_CATEGORIES) {
      const items = catalog.filter((i) => i.level === level && i.category === category);
      let solid = 0;
      let rusty = 0;
      let cracked = 0;
      let unseen = 0;

      for (const item of items) {
        const h = getItemHealth(progressMap[item.id], nowMs);
        if (h === 'solid') solid++;
        else if (h === 'rusty') rusty++;
        else if (h === 'cracked') cracked++;
        else unseen++;
      }

      let dominantStatus: HealthStatus = 'unseen';
      if (cracked > 0) dominantStatus = 'cracked';
      else if (rusty > 0) dominantStatus = 'rusty';
      else if (solid > 0 && solid >= Math.ceil(items.length * 0.5)) dominantStatus = 'solid';
      else if (solid > 0) dominantStatus = 'rusty';

      const total = items.length;
      const healthScore =
        total === 0 ? 0 : Math.round(((solid * 100 + rusty * 50 + cracked * 15) / (total * 100)) * 100);

      cells.push({
        level,
        category,
        total,
        solid,
        rusty,
        cracked,
        unseen,
        dominantStatus,
        healthScore,
      });
    }
  }

  return cells;
}

export interface LevelSummary {
  level: JlptLevel;
  total: number;
  solid: number;
  rusty: number;
  cracked: number;
  unseen: number;
  stabilityPct: number;
}

export function buildLevelSummaries(
  catalog: TrackableCatalogItem[],
  progressMap: Record<string, ItemProgress>,
  nowMs = Date.now()
): LevelSummary[] {
  return JLPT_LEVELS.map((level) => {
    const items = catalog.filter((i) => i.level === level);
    let solid = 0;
    let rusty = 0;
    let cracked = 0;
    let unseen = 0;
    for (const item of items) {
      const h = getItemHealth(progressMap[item.id], nowMs);
      if (h === 'solid') solid++;
      else if (h === 'rusty') rusty++;
      else if (h === 'cracked') cracked++;
      else unseen++;
    }
    const total = items.length;
    const stabilityPct = total === 0 ? 0 : Math.round((solid / total) * 100);
    return { level, total, solid, rusty, cracked, unseen, stabilityPct };
  });
}

export interface AnswerEvaluationOutput {
  nextItemProgress: ItemProgress;
  nextLock: FoundationLockState;
  event:
    | 'lock_triggered'
    | 'lock_deepened'
    | 'lock_streak_reset'
    | 'lock_progress'
    | 'lock_unlocked'
    | 'normal_correct'
    | 'normal_wrong';
  bannerMessageZh: string;
}

/**
 * Core Adaptive Foundation-Lock Algorithm:
 * - Updates SM-2-inspired SRS interval & mastery for the answered item.
 * - Whenever a lower-difficulty item (< targetLevel) OR core N5/N4 foundation item is answered WRONG:
 *   triggers Foundation Lock at that lower difficulty level until the learner achieves `requiredStreak`
 *   CONSECUTIVE correct answers at that low-difficulty tier!
 */
export function evaluateAnswerWithFoundationLock(params: {
  item: { id: string; level: JlptLevel; category: StudyCategory; titleLabel: string };
  isCorrect: boolean;
  existingProgress: ItemProgress | undefined;
  currentLock: FoundationLockState;
  targetLevel: JlptLevel;
  requiredStreak: number;
  now?: Date;
}): AnswerEvaluationOutput {
  const { item, isCorrect, existingProgress, currentLock, targetLevel, requiredStreak } = params;
  const now = params.now ?? new Date();
  const nowIso = now.toISOString();

  // 1. Update SRS ItemProgress
  const prev: ItemProgress = existingProgress ?? {
    itemId: item.id,
    level: item.level,
    category: item.category,
    mastery: 0,
    intervalDays: 1,
    easeFactor: 2.5,
    reps: 0,
    consecutiveCorrect: 0,
    failCount: 0,
    lastReviewedAt: null,
    nextDueAt: null,
    lastResult: null,
  };

  let nextMastery: number;
  let nextInterval: number;
  let nextEase = prev.easeFactor;
  let nextReps = prev.reps;
  let nextConsecutive = prev.consecutiveCorrect;
  let nextFailCount = prev.failCount;

  if (isCorrect) {
    nextConsecutive += 1;
    nextReps += 1;
    nextMastery = Math.min(100, Math.max(60, prev.mastery + (prev.mastery < 50 ? 35 : 18)));
    if (nextReps === 1) nextInterval = 1;
    else if (nextReps === 2) nextInterval = 4;
    else nextInterval = Math.min(60, Math.round(prev.intervalDays * nextEase * 10) / 10);
    nextEase = Math.min(2.8, +(prev.easeFactor + 0.08).toFixed(2));
  } else {
    nextConsecutive = 0;
    nextReps = 0;
    nextFailCount += 1;
    nextMastery = Math.max(15, Math.round(prev.mastery * 0.45));
    nextInterval = 0.25; // Review again within 6 hours
    nextEase = Math.max(1.5, +(prev.easeFactor - 0.22).toFixed(2));
  }

  const nextDue = new Date(now.getTime() + nextInterval * 24 * 60 * 60 * 1000).toISOString();
  const nextItemProgress: ItemProgress = {
    ...prev,
    level: item.level,
    category: item.category,
    mastery: nextMastery,
    intervalDays: nextInterval,
    easeFactor: nextEase,
    reps: nextReps,
    consecutiveCorrect: nextConsecutive,
    failCount: nextFailCount,
    lastReviewedAt: nowIso,
    nextDueAt: nextDue,
    lastResult: isCorrect ? 'correct' : 'wrong',
  };

  // 2. Evaluate Foundation Lock state machine
  const itemRank = LEVEL_RANK[item.level];
  const targetRank = LEVEL_RANK[targetLevel];
  const isLowerDifficulty = itemRank < targetRank || itemRank <= LEVEL_RANK.N4;

  // Case A: Already in Foundation Lock
  if (currentLock.isLocked && currentLock.lockedLevel) {
    const lockedRank = LEVEL_RANK[currentLock.lockedLevel];

    if (isCorrect) {
      const updatedStreak = currentLock.currentStreak + 1;
      const history = [...currentLock.recentHistory, 'correct' as const].slice(-8);

      if (updatedStreak >= currentLock.requiredStreak) {
        return {
          nextItemProgress,
          nextLock: {
            ...DEFAULT_FOUNDATION_LOCK,
            requiredStreak,
            postUnlockTargetQuota: 3,
          },
          event: 'lock_unlocked',
          bannerMessageZh: `地基補救完成！你已連續答對 ${updatedStreak} 題 ${currentLock.lockedLevel} 基礎題，正式解鎖回到 ${targetLevel} 進度！`,
        };
      }

      return {
        nextItemProgress,
        nextLock: {
          ...currentLock,
          currentStreak: updatedStreak,
          recentHistory: history,
        },
        event: 'lock_progress',
        bannerMessageZh: `地基鞏固中（${currentLock.lockedLevel}）：已連續答對 ${updatedStreak} / ${currentLock.requiredStreak} 題，繼續保持！`,
      };
    } else {
      // Wrong while locked -> reset streak! Deepen level if error is even lower.
      const deeper = itemRank < lockedRank;
      const newLockedLevel = deeper ? item.level : currentLock.lockedLevel;
      const history = [...currentLock.recentHistory, 'wrong' as const].slice(-8);

      return {
        nextItemProgress,
        nextLock: {
          ...currentLock,
          isLocked: true,
          lockedLevel: newLockedLevel,
          lockedCategory: item.category,
          triggerItemId: item.id,
          triggerItemLabel: item.titleLabel,
          currentStreak: 0,
          requiredStreak,
          recentHistory: history,
          postUnlockTargetQuota: 0,
        },
        event: deeper ? 'lock_deepened' : 'lock_streak_reset',
        bannerMessageZh: deeper
          ? `偵測到更底層的 ${newLockedLevel} 破口！補強難度已下修至 ${newLockedLevel}，連對 ${requiredStreak} 題即可解鎖。`
          : `這題還不夠穩，連勝歸零重算（0 / ${requiredStreak}），我們繼續同難度補強直到完全熟練！`,
      };
    }
  }

  // Case B: Normal Mode (not currently locked)
  if (!isCorrect && isLowerDifficulty) {
    return {
      nextItemProgress,
      nextLock: {
        isLocked: true,
        lockedLevel: item.level,
        lockedCategory: item.category,
        triggerItemId: item.id,
        triggerItemLabel: item.titleLabel,
        currentStreak: 0,
        requiredStreak,
        lockedAt: nowIso,
        recentHistory: ['wrong'],
        postUnlockTargetQuota: 0,
      },
      event: 'lock_triggered',
      bannerMessageZh: `觸發地基保護！因 ${item.level} 基礎題（${item.titleLabel}）答錯，接下來將暫時鎖定 ${item.level} 同難度補強，連續答對 ${requiredStreak} 題後自動回到 ${targetLevel}！`,
    };
  }

  const prevQuota = currentLock.postUnlockTargetQuota ?? 0;
  const nextQuota =
    item.level === targetLevel && prevQuota > 0 ? Math.max(0, prevQuota - 1) : prevQuota;

  if (isCorrect) {
    return {
      nextItemProgress,
      nextLock: { ...currentLock, requiredStreak, postUnlockTargetQuota: nextQuota },
      event: 'normal_correct',
      bannerMessageZh: '答對了！這項知識的記憶穩定度已提升。',
    };
  }

  return {
    nextItemProgress,
    nextLock: { ...currentLock, requiredStreak, postUnlockTargetQuota: nextQuota },
    event: 'normal_wrong',
    bannerMessageZh: '已標記為待加強破口，系統會在近期安排回顧複習。',
  };
}

export interface QuestionPickOptions {
  catalog: TrackableCatalogItem[];
  progressMap: Record<string, ItemProgress>;
  foundationLock: FoundationLockState;
  targetLevel: JlptLevel;
  filterLevel?: JlptLevel | 'auto';
  filterCategory?: StudyCategory | 'all';
  excludeItemIds?: string[];
  lastQuestionLevel?: JlptLevel | null;
  /** Force smart mode to obey Foundation Lock strictly */
  respectLock?: boolean;
}

/**
 * Selects the next optimal question:
 * 1. If Foundation Lock is active (and respectLock !== false):
 *    STRICTLY serves low-difficulty items (level <= lockedLevel) until consecutive streak completes.
 * 2. Right after unlocking (postUnlockTargetQuota > 0):
 *    GUARANTEES consecutive targetLevel (e.g. N3) questions so the learner visibly returns to their main track!
 * 3. Normal Auto Mode:
 *    Primary track (~72%+) is targetLevel; occasional lower-level foundation check-ins (~28%)
 *    are interleaved cleanly (never two lower-level check-ins in a row unless lock triggers).
 */
export function pickNextAdaptiveQuestion(opts: QuestionPickOptions): {
  question: AdaptiveQuestion;
  selectionReasonZh: string;
} {
  const {
    catalog,
    progressMap,
    foundationLock,
    targetLevel,
    filterLevel = 'auto',
    filterCategory = 'all',
    excludeItemIds = [],
    lastQuestionLevel = null,
    respectLock = true,
  } = opts;

  const recentSet = new Set(excludeItemIds.slice(-3));
  const nowMs = Date.now();

  const pickWeighted = (pool: TrackableCatalogItem[], preferFresh = true): TrackableCatalogItem => {
    const fresh = preferFresh ? pool.filter((i) => !recentSet.has(i.id)) : pool;
    const usable = fresh.length > 0 ? fresh : pool;
    return usable[Math.floor(Math.random() * usable.length)];
  };

  const pickBestTargetItem = (targetPool: TrackableCatalogItem[], reasonOverride?: string) => {
    const targetCracked = targetPool.filter((i) => getItemHealth(progressMap[i.id], nowMs) === 'cracked');
    if (targetCracked.length > 0 && Math.random() < 0.5) {
      const chosen = pickWeighted(targetCracked);
      return {
        question: chosen.buildQuestion(),
        selectionReasonZh: reasonOverride ?? `主線修補（${targetLevel}）：複習先前答錯的 ${targetLevel} 題目`,
      };
    }

    const targetRusty = targetPool.filter((i) => getItemHealth(progressMap[i.id], nowMs) === 'rusty');
    if (targetRusty.length > 0 && Math.random() < 0.45) {
      const chosen = pickWeighted(targetRusty);
      return {
        question: chosen.buildQuestion(),
        selectionReasonZh: reasonOverride ?? `主線喚醒（${targetLevel}）：複習到期生鏽的 ${targetLevel} 內容`,
      };
    }

    const targetUnseen = targetPool.filter((i) => getItemHealth(progressMap[i.id], nowMs) === 'unseen');
    if (targetUnseen.length > 0) {
      const chosen = pickWeighted(targetUnseen);
      return {
        question: chosen.buildQuestion(),
        selectionReasonZh: reasonOverride ?? `接續主線進度：推進 ${targetLevel} 新單元`,
      };
    }

    const chosen = pickWeighted(targetPool);
    return {
      question: chosen.buildQuestion(),
      selectionReasonZh: reasonOverride ?? `主線綜合練習（${targetLevel}）`,
    };
  };

  // === MODE 1: FOUNDATION LOCK ACTIVE ===
  if (respectLock && foundationLock.isLocked && foundationLock.lockedLevel) {
    const lockedRank = LEVEL_RANK[foundationLock.lockedLevel];
    const lowTierPool = catalog.filter((i) => LEVEL_RANK[i.level] <= lockedRank);

    // On final step before unlock, give a chance to re-verify the original trigger item if not just asked
    if (
      foundationLock.triggerItemId &&
      foundationLock.currentStreak === foundationLock.requiredStreak - 1 &&
      !recentSet.has(foundationLock.triggerItemId) &&
      Math.random() < 0.5
    ) {
      const triggerItem = lowTierPool.find((i) => i.id === foundationLock.triggerItemId);
      if (triggerItem) {
        return {
          question: triggerItem.buildQuestion(),
          selectionReasonZh: `地基解鎖前最終驗收：重測剛答錯的 ${foundationLock.lockedLevel} 原破口`,
        };
      }
    }

    // 1a. Same locked level + same category
    const exactMatch = lowTierPool.filter(
      (i) =>
        i.level === foundationLock.lockedLevel &&
        foundationLock.lockedCategory &&
        i.category === foundationLock.lockedCategory &&
        !recentSet.has(i.id)
    );
    if (exactMatch.length > 0 && Math.random() < 0.65) {
      const chosen = pickWeighted(exactMatch, true);
      return {
        question: chosen.buildQuestion(),
        selectionReasonZh: `地基鎖定補強：針對剛答錯的 ${foundationLock.lockedLevel} 同類基礎加練`,
      };
    }

    // 1b. Same locked level across core pillars
    const sameLevelCore = lowTierPool.filter(
      (i) =>
        i.level === foundationLock.lockedLevel &&
        ['vocab', 'grammar', 'verb_conj', 'adj_conj', 'particle', 'pattern'].includes(i.category)
    );
    if (sameLevelCore.length > 0) {
      const chosen = pickWeighted(sameLevelCore, true);
      return {
        question: chosen.buildQuestion(),
        selectionReasonZh: `地基鎖定補強：維持 ${foundationLock.lockedLevel} 低難度題組，穩固底層實力`,
      };
    }

    const fallbackLow = pickWeighted(lowTierPool.length > 0 ? lowTierPool : catalog, true);
    return {
      question: fallbackLow.buildQuestion(),
      selectionReasonZh: `地基鎖定補強：${foundationLock.lockedLevel} 基礎回顧`,
    };
  }

  // === MODE 2: MANUAL LEVEL OR CATEGORY FILTER ===
  if (filterLevel !== 'auto' || filterCategory !== 'all') {
    let pool = catalog;
    if (filterLevel !== 'auto') {
      pool = pool.filter((i) => i.level === filterLevel);
    }
    if (filterCategory !== 'all') {
      pool = pool.filter((i) => i.category === filterCategory);
    }
    if (pool.length === 0) pool = catalog;

    // Even when category is filtered (filterLevel === 'auto'), honor post-unlock targetLevel return if available
    const quota = foundationLock.postUnlockTargetQuota ?? 0;
    if (filterLevel === 'auto' && quota > 0) {
      const targetInCat = pool.filter((i) => i.level === targetLevel);
      if (targetInCat.length > 0) {
        return pickBestTargetItem(
          targetInCat,
          `已解鎖回歸 ${targetLevel} 主線（回歸保護 ${4 - Math.min(3, quota)}/3）`
        );
      }
    }

    const cracked = pool.filter((i) => getItemHealth(progressMap[i.id], nowMs) === 'cracked');
    if (cracked.length > 0 && Math.random() < 0.4) {
      const chosen = pickWeighted(cracked);
      return {
        question: chosen.buildQuestion(),
        selectionReasonZh: `專項練習：優先修補先前答錯的破口題`,
      };
    }
    const chosen = pickWeighted(pool);
    return {
      question: chosen.buildQuestion(),
      selectionReasonZh: `專項自選練習（${chosen.level}）`,
    };
  }

  // === MODE 3: AUTO SMART PROGRESSION (Main track = targetLevel) ===
  const targetRank = LEVEL_RANK[targetLevel];
  const eligible = catalog.filter((i) => LEVEL_RANK[i.level] <= targetRank);
  const targetItems = eligible.filter((i) => i.level === targetLevel);
  const lowerItems = eligible.filter((i) => LEVEL_RANK[i.level] < targetRank);

  // Priority 0: Guaranteed return to targetLevel right after unlocking Foundation Lock!
  const unlockQuota = foundationLock.postUnlockTargetQuota ?? 0;
  if (unlockQuota > 0 && targetItems.length > 0) {
    const step = Math.max(1, 4 - Math.min(3, unlockQuota));
    return pickBestTargetItem(
      targetItems,
      `已解鎖回歸 ${targetLevel} 主線（回歸保護 ${step}/3）`
    );
  }

  // If the previous question was already a lower-level check-in (and user got it right),
  // immediately return to targetLevel so unlocked auto-mode never feels stuck in N5/N4!
  const lastWasLower = lastQuestionLevel !== null && LEVEL_RANK[lastQuestionLevel] < targetRank;

  // Unified ~28% chance for a periodic lower-level foundation check-in (only when previous wasn't already lower)
  if (!lastWasLower && lowerItems.length > 0 && Math.random() < 0.28) {
    const lowerCracked = lowerItems.filter((i) => getItemHealth(progressMap[i.id], nowMs) === 'cracked');
    if (lowerCracked.length > 0) {
      lowerCracked.sort((a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level]);
      const chosen = pickWeighted(lowerCracked.slice(0, 4));
      return {
        question: chosen.buildQuestion(),
        selectionReasonZh: `地基抽檢（${chosen.level} 破口）：順手驗收先前答錯的基礎`,
      };
    }

    const lowerRusty = lowerItems.filter((i) => getItemHealth(progressMap[i.id], nowMs) === 'rusty');
    if (lowerRusty.length > 0) {
      lowerRusty.sort((a, b) => LEVEL_RANK[a.level] - LEVEL_RANK[b.level]);
      const chosen = pickWeighted(lowerRusty.slice(0, 6));
      return {
        question: chosen.buildQuestion(),
        selectionReasonZh: `防生鏽抽檢（${chosen.level}）：喚醒久未讀的底層記憶`,
      };
    }

    const chosen = pickWeighted(lowerItems);
    return {
      question: chosen.buildQuestion(),
      selectionReasonZh: `地基抽檢（${chosen.level}）：確認往 ${targetLevel} 前進時底層穩固`,
    };
  }

  // Main Track (~72%+ of all questions, and 100% right after a lower check-in!): Serve targetLevel!
  if (targetItems.length > 0) {
    return pickBestTargetItem(targetItems);
  }

  const chosen = pickWeighted(eligible.length > 0 ? eligible : catalog);
  return {
    question: chosen.buildQuestion(),
    selectionReasonZh: `主線綜合練習（${chosen.level}）`,
  };
}

/**
 * Generates a realistic "Returning N3 Learner with Rusty N5/N4 Foundation" snapshot
 * so the user can immediately see how the Heatmap & Foundation-Lock rescue work!
 */
export function buildReturningN3DemoProgress(catalog: TrackableCatalogItem[]): Record<string, ItemProgress> {
  const map: Record<string, ItemProgress> = {};
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  catalog.forEach((item, idx) => {
    if (item.level === 'N5') {
      // Mostly solid, but verb conjugation & particles have some rust/cracks
      const isCracked =
        item.id === 'pt-n5-01' ||
        item.id === 'vb-n5-02-te' ||
        item.id === 'aj-n5-06-negative';
      const isRusty = !isCracked && idx % 3 === 0;
      map[item.id] = {
        itemId: item.id,
        level: 'N5',
        category: item.category,
        mastery: isCracked ? 32 : isRusty ? 68 : 88,
        intervalDays: isCracked ? 0.25 : isRusty ? 7 : 14,
        easeFactor: isCracked ? 1.9 : 2.5,
        reps: isCracked ? 0 : 3,
        consecutiveCorrect: isCracked ? 0 : 3,
        failCount: isCracked ? 2 : 0,
        lastReviewedAt: new Date(now - (isRusty ? 18 : 3) * day).toISOString(),
        nextDueAt: new Date(now + (isCracked ? -1 : isRusty ? -5 : 10) * day).toISOString(),
        lastResult: isCracked ? 'wrong' : 'correct',
      };
    } else if (item.level === 'N4') {
      // Half rusty from taking a break, some solid, some unseen
      if (idx % 4 === 0) return; // unseen
      const isRusty = idx % 2 === 0;
      map[item.id] = {
        itemId: item.id,
        level: 'N4',
        category: item.category,
        mastery: isRusty ? 64 : 82,
        intervalDays: isRusty ? 5 : 10,
        easeFactor: 2.35,
        reps: 2,
        consecutiveCorrect: 2,
        failCount: isRusty ? 1 : 0,
        lastReviewedAt: new Date(now - (isRusty ? 21 : 4) * day).toISOString(),
        nextDueAt: new Date(now + (isRusty ? -8 : 6) * day).toISOString(),
        lastResult: 'correct',
      };
    } else if (item.level === 'N3') {
      // Partially studied N3 vocab & grammar — just like the user described!
      if (item.category === 'vocab' || item.category === 'grammar') {
        if (idx % 2 === 0) {
          map[item.id] = {
            itemId: item.id,
            level: 'N3',
            category: item.category,
            mastery: 78,
            intervalDays: 6,
            easeFactor: 2.4,
            reps: 2,
            consecutiveCorrect: 2,
            failCount: 0,
            lastReviewedAt: new Date(now - 5 * day).toISOString(),
            nextDueAt: new Date(now + 2 * day).toISOString(),
            lastResult: 'correct',
          };
        }
      }
    }
  });

  return map;
}
