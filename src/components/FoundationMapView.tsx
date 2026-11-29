import React, { useMemo, useState } from 'react';
import {
  Play,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  MessageSquareText,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  buildFoundationHeatmap,
  buildLevelSummaries,
  getItemHealth,
} from '../engine/foundationEngine';
import { ALL_CATEGORIES, CATEGORY_META, JLPT_LEVELS, type HealthStatus } from '../types';
import { FoundationBanner } from './FoundationBanner';

const STATUS_MARK: Record<HealthStatus, { kanji: string; label: string }> = {
  solid: { kanji: '固', label: '穩固' },
  rusty: { kanji: '鏽', label: '生鏽待補' },
  cracked: { kanji: '補', label: '有破口' },
  unseen: { kanji: '未', label: '未讀' },
};

export const FoundationMapView: React.FC = () => {
  const { state, catalog, updateSettings, launchPractice, loadReturningN3Demo, setActiveTab } = useApp();

  const [nowMs] = useState(() => Date.now());
  const heatmap = useMemo(
    () => buildFoundationHeatmap(catalog, state.progress, nowMs),
    [catalog, state.progress, nowMs]
  );
  const levelSummaries = useMemo(
    () => buildLevelSummaries(catalog, state.progress, nowMs),
    [catalog, state.progress, nowMs]
  );

  const totals = useMemo(() => {
    let solid = 0;
    let rusty = 0;
    let cracked = 0;
    let unseen = 0;
    for (const item of catalog) {
      const h = getItemHealth(state.progress[item.id], nowMs);
      if (h === 'solid') solid++;
      else if (h === 'rusty') rusty++;
      else if (h === 'cracked') cracked++;
      else unseen++;
    }
    return { solid, rusty, cracked, unseen, total: catalog.length };
  }, [catalog, state.progress, nowMs]);

  const hasAnyProgress = Object.keys(state.progress).length > 0;

  return (
    <div className="page-wrap">
      <header className="page-header">
        <div>
          <h1 className="page-title">N5～N1 地基進度地圖</h1>
          <p className="page-subtitle">
            一眼看清哪些基礎「穩固」、哪些久沒讀已「生鏽」、哪些出現「破口」——不用從頭重讀，也不會跳過盲點。
          </p>
        </div>

        <div className="row-gap">
          <label htmlFor="target-level-select" className="muted" style={{ fontWeight: 600 }}>
            目前主線目標：
          </label>
          <select
            id="target-level-select"
            className="select-input"
            style={{ width: 'auto', padding: '7px 12px' }}
            value={state.settings.targetLevel}
            onChange={(e) =>
              updateSettings({ targetLevel: e.target.value as typeof state.settings.targetLevel })
            }
          >
            {JLPT_LEVELS.map((lv) => (
              <option key={lv} value={lv}>
                JLPT {lv}
              </option>
            ))}
          </select>
        </div>
      </header>

      <FoundationBanner />

      {/* Direct Quick Entry to Daily Spoken Situational Translator */}
      <section className="card-subtle">
        <div className="row-between">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1 }}>
            <MessageSquareText size={20} color="var(--indigo)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>日常口語情境翻譯區（免 API Key 即時可用）</div>
              <p className="muted" style={{ marginTop: 2 }}>
                輸入任何你想說的繁體中文，依「場合（點餐／職場／旅遊／請假等）」與「對象（朋友常體／同事丁寧語／店員／上司敬語）」轉出最道地的日文與真人發音。
              </p>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab('spoken')}>
            開啟口語翻譯
            <ArrowRight size={15} />
          </button>
        </div>
      </section>

      {/* First-time experience helper */}
      {!hasAnyProgress && (
        <section className="card" style={{ borderStyle: 'dashed' }}>
          <div className="row-between">
            <div style={{ maxWidth: 620 }}>
              <div style={{ fontWeight: 700, fontSize: 15.5, display: 'flex', alignItems: 'center', gap: 7 }}>
                <Sparkles size={17} color="var(--indigo)" />
                <span>初次開啟：馬上體驗「N3 學習者久沒讀・地基補救」情境</span>
              </div>
              <p className="muted" style={{ marginTop: 4 }}>
                你可以直接開始做題從零建立紀錄，或先一鍵載入「已有部分 N3 實力、但 N5 助詞／動詞變化有破口與 N4 生鏽」的模擬資料，立即測試答錯低難度題後的<strong>地基鎖定補救機制</strong>！
              </p>
            </div>
            <div className="row-gap">
              <button type="button" className="btn btn-primary btn-sm" onClick={loadReturningN3Demo}>
                載入 N3 歸隊情境範例
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => launchPractice()}>
                <Play size={14} />
                直接開始練題
              </button>
            </div>
          </div>
        </section>
      )}

      {/* KPI Summary Strip */}
      <section className="kpi-strip" aria-label="學習地基統計">
        <div className="kpi-tile">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <CheckCircle2 size={14} color="var(--solid)" />
            地基穩固單元
          </div>
          <div className="kpi-value" style={{ color: 'var(--solid)' }}>
            {totals.solid}
          </div>
          <div className="kpi-sub">共 {totals.total} 個核心知識點</div>
        </div>

        <div className="kpi-tile">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Clock size={14} color="var(--rusty)" />
            久未讀已生鏽
          </div>
          <div className="kpi-value" style={{ color: 'var(--rusty)' }}>
            {totals.rusty}
          </div>
          <div className="kpi-sub">超過遺忘間隔，優先喚醒</div>
        </div>

        <div className="kpi-tile">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <AlertTriangle size={14} color="var(--cracked)" />
            待修補破口
          </div>
          <div className="kpi-value" style={{ color: 'var(--cracked)' }}>
            {totals.cracked}
          </div>
          <div className="kpi-sub">近期答錯，需連對加固</div>
        </div>

        <div className="kpi-tile">
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <ShieldCheck size={14} color="var(--indigo)" />
            累計複習次數
          </div>
          <div className="kpi-value" style={{ color: 'var(--indigo)' }}>
            {state.session.totalReviews}
          </div>
          <div className="kpi-sub">
            今日 {state.session.todayReviews} 題 ｜ 連續 {state.session.dailyStreak} 天
          </div>
        </div>
      </section>

      {/* Main N5 -> N1 x 8 Skills Foundation Heatmap */}
      <section className="card">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>五階 × 八大能力地基熱力圖</h2>
            <p className="muted">點擊任一格子即可針對該等級與能力立刻開練；若低難度答錯將自動啟動同階補強鎖定。</p>
          </div>
          <div className="legend-row">
            <span className="legend-item">
              <span className="legend-dot" style={{ background: 'var(--solid)' }} />
              固・穩固
            </span>
            <span className="legend-item">
              <span className="legend-dot" style={{ background: 'var(--rusty)' }} />
              鏽・生鏽
            </span>
            <span className="legend-item">
              <span className="legend-dot" style={{ background: 'var(--cracked)' }} />
              補・破口
            </span>
            <span className="legend-item">
              <span className="legend-dot" style={{ background: 'var(--unseen)' }} />
              未・未讀
            </span>
          </div>
        </div>

        <div className="heatmap-scroll">
          <table className="heatmap-table">
            <thead>
              <tr>
                <th className="level-col">等級</th>
                {ALL_CATEGORIES.map((cat) => (
                  <th key={cat}>{CATEGORY_META[cat].shortLabel}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {JLPT_LEVELS.map((level) => {
                const summary = levelSummaries.find((s) => s.level === level)!;
                const isTarget = state.settings.targetLevel === level;
                return (
                  <tr key={level}>
                    <td>
                      <div className="level-row-tag">
                        <span>{level}</span>
                        {isTarget && <span className="target-star">目標</span>}
                      </div>
                      <div className="mono" style={{ fontSize: 11, color: 'var(--ink-tertiary)', marginTop: 2 }}>
                        穩固 {summary.stabilityPct}%
                      </div>
                    </td>
                    {ALL_CATEGORIES.map((cat) => {
                      const cell = heatmap.find((c) => c.level === level && c.category === cat)!;
                      const mark = STATUS_MARK[cell.dominantStatus];
                      return (
                        <td key={cat}>
                          <button
                            type="button"
                            className={`heat-cell status-${cell.dominantStatus}`}
                            onClick={() => launchPractice({ level, category: cat })}
                            title={`${level} ${CATEGORY_META[cat].label}：穩固 ${cell.solid} / 生鏽 ${cell.rusty} / 破口 ${cell.cracked} / 共 ${cell.total} 題`}
                          >
                            <span className="heat-mark">{mark.kanji}</span>
                            <span className="heat-count">
                              {cell.cracked > 0
                                ? `破${cell.cracked}`
                                : cell.rusty > 0
                                ? `鏽${cell.rusty}`
                                : `${cell.solid}/${cell.total}`}
                            </span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Transparent explanation of the Foundation-Lock Algorithm */}
      <section className="card-subtle">
        <h3 style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 6 }}>
          這座「地基鎖定（Foundation Lock）」演算法如何運作？
        </h3>
        <div className="muted" style={{ display: 'grid', gap: 5 }}>
          <div>
            <strong>1. 破口即刻攔截：</strong>
            當你的主線目標在 {state.settings.targetLevel}，但答錯低於目標難度（或 N5／N4 核心基礎）的單字、助詞、動詞／形容詞變化時，系統立刻鎖定在該低難度層級。
          </div>
          <div>
            <strong>2. 連續答對才解鎖：</strong>
            鎖定期間只會出同難度（優先同弱項文法規則與核心單字）的題目，必須<strong>連續答對 {state.settings.requiredLockStreak} 題</strong>（可在「設定」調整 3～7 題）才解除鎖定回到主線；中途答錯會歸零重算。
          </div>
          <div>
            <strong>3. 久沒讀免重頭來：</strong>
            每道題獨立計算記憶衰減週期（SRS），一陣子回來打開地圖，「固」的單元安心跳過，只補亮橘燈「鏽」與紅燈「補」的區塊！
          </div>
        </div>
      </section>
    </div>
  );
};
