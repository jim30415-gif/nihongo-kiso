import React from 'react';
import { ShieldAlert, ArrowRight, Compass, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CATEGORY_META } from '../types';

export const FoundationBanner: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { state, launchPractice, manualReleaseLock } = useApp();
  const { foundationLock, session, settings } = state;

  if (foundationLock.isLocked && foundationLock.lockedLevel) {
    const bricks = Array.from({ length: foundationLock.requiredStreak });
    return (
      <div className="foundation-banner locked" role="status" aria-live="polite">
        <div className="lock-banner-left">
          <div className="hanko-badge hanko-cracked">補</div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14.5 }}>
              <ShieldAlert size={16} color="var(--cracked)" />
              <span>
                地基鎖定補強中：{foundationLock.lockedLevel} 基礎保護（連對 {foundationLock.currentStreak} /{' '}
                {foundationLock.requiredStreak} 題解鎖 {settings.targetLevel}）
              </span>
            </div>
            <p className="muted" style={{ marginTop: 3 }}>
              因基礎題「{foundationLock.triggerItemLabel ?? foundationLock.lockedLevel}」答錯，系統已將接下來的題目鎖定於{' '}
              <strong>{foundationLock.lockedLevel}</strong> 同難度，直到連續答對穩固地基。
            </p>
            <div className="brick-row" aria-label="連勝補強進度">
              {bricks.map((_, idx) => (
                <div
                  key={idx}
                  className={`brick-slot ${idx < foundationLock.currentStreak ? 'filled' : ''}`}
                />
              ))}
              <span className="mono" style={{ fontSize: 12, color: 'var(--ink-secondary)', marginLeft: 4 }}>
                {foundationLock.currentStreak}/{foundationLock.requiredStreak}
              </span>
            </div>
          </div>
        </div>
        <div className="row-gap">
          {!compact && (
            <button type="button" className="btn btn-danger btn-sm" onClick={() => launchPractice()}>
              立即補強地基
              <ArrowRight size={15} />
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={manualReleaseLock}
            title="若確定已經掌握，可手動解除鎖定"
          >
            <RotateCcw size={14} />
            手動解鎖
          </button>
        </div>
      </div>
    );
  }

  if (compact) return null;

  return (
    <div className="foundation-banner">
      <div className="lock-banner-left">
        <div className="hanko-badge hanko-solid">固</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Compass size={16} color="var(--indigo)" />
            <span>
              目前目標進度：<strong>{settings.targetLevel}</strong>
              {session.lastActiveLabel ? ` ｜ 上次停在「${session.lastActiveLabel}」` : ' ｜ 尚未開始今日練習'}
            </span>
          </div>
          <p className="muted" style={{ marginTop: 2 }}>
            {session.lastActiveLevel && session.lastActiveCategory
              ? `最後學習單元：${session.lastActiveLevel}・${CATEGORY_META[session.lastActiveCategory].label}。系統會自動穿插地基抽檢，答錯低難度題會即刻鎖定補強。`
              : '免從頭重讀！系統會記住你每個單元的掌握度與時間衰減，隔一陣子回來也能精準續學。'}
          </p>
        </div>
      </div>
      <button type="button" className="btn btn-primary btn-sm" onClick={() => launchPractice()}>
        接續智慧複習
        <ArrowRight size={15} />
      </button>
    </div>
  );
};
