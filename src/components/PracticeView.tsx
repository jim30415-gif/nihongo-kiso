import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  Volume2,
  Eye,
  EyeOff,
  SlidersHorizontal,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { pickNextAdaptiveQuestion, type AnswerEvaluationOutput } from '../engine/foundationEngine';
import { playListeningDialogue, stopSpeech } from '../engine/speechEngine';
import {
  ALL_CATEGORIES,
  CATEGORY_META,
  JLPT_LEVELS,
  type AdaptiveQuestion,
  type JlptLevel,
  type StudyCategory,
} from '../types';
import { AudioButton } from './AudioButton';
import { FoundationBanner } from './FoundationBanner';
import { RubyText } from './RubyText';

export const PracticeView: React.FC = () => {
  const { state, catalog, practiceConfig, recordQuizAnswer, updateSettings, pushToast } = useApp();

  const [filterLevel, setFilterLevel] = useState<JlptLevel | 'auto'>(practiceConfig.level ?? 'auto');
  const [filterCategory, setFilterCategory] = useState<StudyCategory | 'all'>(
    practiceConfig.category ?? 'all'
  );
  const [current, setCurrent] = useState<{
    question: AdaptiveQuestion;
    reasonZh: string;
  } | null>(() => {
    if (catalog.length === 0) return null;
    const picked = pickNextAdaptiveQuestion({
      catalog,
      progressMap: state.progress,
      foundationLock: state.foundationLock,
      targetLevel: state.settings.targetLevel,
      filterLevel: practiceConfig.level ?? 'auto',
      filterCategory: practiceConfig.category ?? 'all',
      excludeItemIds: [],
      respectLock: true,
    });
    return { question: picked.question, reasonZh: picked.selectionReasonZh };
  });
  const [recentIds, setRecentIds] = useState<string[]>(() => (current ? [current.question.id] : []));
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [evalOutput, setEvalOutput] = useState<AnswerEvaluationOutput | null>(null);

  // Listening state
  const [playingTurn, setPlayingTurn] = useState<number>(-1);
  const [showTranscript, setShowTranscript] = useState<boolean>(false);

  const loadNext = useCallback(
    (overrideOpts?: {
      level?: JlptLevel | 'auto';
      category?: StudyCategory | 'all';
      lockOverride?: typeof state.foundationLock;
      progressOverride?: typeof state.progress;
      exclude?: string[];
      justUnlocked?: boolean;
    }) => {
      stopSpeech();
      setPlayingTurn(-1);
      setShowTranscript(false);
      setSelectedIdx(null);
      setEvalOutput(null);

      // If we just unlocked from Foundation Lock, make sure a previously selected N5/N4 manual filter
      // does not trap the learner on the low level — switch smoothly back to smart targetLevel mode!
      let lv = overrideOpts?.level ?? filterLevel;
      let cat = overrideOpts?.category ?? filterCategory;
      if (overrideOpts?.justUnlocked && lv !== 'auto') {
        lv = 'auto';
        setFilterLevel('auto');
      }
      if (overrideOpts?.justUnlocked && cat !== 'all') {
        const hasTargetInCat = catalog.some(
          (i) => i.level === state.settings.targetLevel && i.category === cat
        );
        if (!hasTargetInCat) {
          cat = 'all';
          setFilterCategory('all');
        }
      }

      const lockToUse = overrideOpts?.lockOverride ?? state.foundationLock;
      const progressToUse = overrideOpts?.progressOverride ?? state.progress;
      const exclude = overrideOpts?.exclude ?? recentIds;

      const picked = pickNextAdaptiveQuestion({
        catalog,
        progressMap: progressToUse,
        foundationLock: lockToUse,
        targetLevel: state.settings.targetLevel,
        filterLevel: lv,
        filterCategory: cat,
        excludeItemIds: exclude,
        lastQuestionLevel: current?.question.level ?? null,
        respectLock: true,
      });

      setCurrent({ question: picked.question, reasonZh: picked.selectionReasonZh });
      setRecentIds((prev) => [...prev.slice(-5), picked.question.id]);
    },
    [
      catalog,
      state.progress,
      state.foundationLock,
      state.settings.targetLevel,
      filterLevel,
      filterCategory,
      recentIds,
      current,
    ]
  );

  // Cleanup speech playback on unmount
  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const handleSelectOption = useCallback(
    (idx: number) => {
      if (!current || selectedIdx !== null) return;
      setSelectedIdx(idx);
      const isCorrect = idx === current.question.answerIndex;
      const outcome = recordQuizAnswer({
        id: current.question.id,
        level: current.question.level,
        category: current.question.category,
        titleLabel: current.question.titleLabel,
        isCorrect,
      });
      setEvalOutput(outcome);
      if (current.question.promptType === 'audio') {
        setShowTranscript(true);
      }
    },
    [current, selectedIdx, recordQuizAnswer]
  );

  const handleAdvanceNext = useCallback(() => {
    const freshProgress = evalOutput
      ? {
          ...state.progress,
          [evalOutput.nextItemProgress.itemId]: evalOutput.nextItemProgress,
        }
      : state.progress;
    loadNext({
      lockOverride: evalOutput?.nextLock,
      progressOverride: freshProgress,
      justUnlocked: evalOutput?.event === 'lock_unlocked',
    });
  }, [evalOutput, state.progress, loadNext]);

  // Keyboard shortcuts (1-4 answer, Enter next — instant, zero animation per craft rules)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (selectedIdx === null && current) {
        const num = Number(e.key);
        if (num >= 1 && num <= current.question.options.length) {
          e.preventDefault();
          handleSelectOption(num - 1);
        }
      } else if (e.key === 'Enter' && selectedIdx !== null) {
        e.preventDefault();
        handleAdvanceNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIdx, current, handleSelectOption, handleAdvanceNext]);

  const handlePlayDialogue = async () => {
    if (!current?.question.audioTurns) return;
    if (playingTurn >= 0) {
      stopSpeech();
      setPlayingTurn(-1);
      return;
    }
    await playListeningDialogue(current.question.audioTurns, {
      rate: state.settings.speechRate,
      voicevoxUrl: state.settings.voicevoxUrl,
      ttsMode: state.settings.ttsMode,
      onTurnChange: setPlayingTurn,
      onError: (msg) => pushToast(msg, 'warning'),
      onComplete: () => setPlayingTurn(-1),
    });
  };

  const isLocked = state.foundationLock.isLocked;

  return (
    <div className="page-wrap">
      <header className="page-header">
        <div>
          <h1 className="page-title">智慧複習與練題區</h1>
          <p className="page-subtitle">
            涵蓋單字、文法、動詞／形容詞即時變化、助詞、句型、閱讀與聽力。支援鍵盤 1–4 作答與 Enter 下一題。
          </p>
        </div>
      </header>

      {/* Live Foundation Lock Banner */}
      <FoundationBanner compact />

      {/* Filter Bar (Disabled gently while Foundation Lock is enforcing low-level repair) */}
      <section className="card-subtle">
        <div className="row-between" style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 600 }}>
            <SlidersHorizontal size={15} color="var(--indigo)" />
            <span>出題模式</span>
          </div>
          {isLocked && (
            <span style={{ fontSize: 12.5, color: 'var(--cracked)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <ShieldAlert size={14} />
              地基鎖定生效中：強制出題 ≤ {state.foundationLock.lockedLevel}（連對解鎖後恢復自選）
            </span>
          )}
        </div>

        <div className="chip-row" style={{ marginBottom: 8 }}>
          <button
            type="button"
            className={`chip ${filterLevel === 'auto' ? 'active' : ''}`}
            disabled={isLocked}
            onClick={() => {
              setFilterLevel('auto');
              loadNext({ level: 'auto' });
            }}
          >
            智慧排程（主線 {state.settings.targetLevel}）
          </button>
          {JLPT_LEVELS.map((lv) => (
            <button
              key={lv}
              type="button"
              className={`chip ${filterLevel === lv ? 'active' : ''}`}
              disabled={isLocked}
              onClick={() => {
                setFilterLevel(lv);
                loadNext({ level: lv });
              }}
            >
              {lv}
            </button>
          ))}
        </div>

        <div className="chip-row">
          <button
            type="button"
            className={`chip ${filterCategory === 'all' ? 'active' : ''}`}
            disabled={isLocked}
            onClick={() => {
              setFilterCategory('all');
              loadNext({ category: 'all' });
            }}
          >
            全部能力混合
          </button>
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${filterCategory === cat ? 'active' : ''}`}
              disabled={isLocked}
              onClick={() => {
                setFilterCategory(cat);
                loadNext({ category: cat });
              }}
            >
              {CATEGORY_META[cat].shortLabel}
            </button>
          ))}
        </div>
      </section>

      {/* Main Quiz Card */}
      {current && (
        <article className="card quiz-card" key={current.question.questionUid}>
          <div className="quiz-meta-row">
            <div className="row-gap">
              <span className="level-badge">{current.question.level}</span>
              <span className="level-badge" style={{ background: 'var(--bg-inset)', color: 'var(--ink-secondary)' }}>
                {CATEGORY_META[current.question.category].label}
              </span>
              {current.question.ruleTag && (
                <span className="muted" style={{ fontSize: 12.5 }}>
                  {current.question.ruleTag}
                </span>
              )}
            </div>
            <span className="reason-tag">{current.reasonZh}</span>
          </div>

          {/* Reading passage snippet if reading question */}
          {current.question.promptType === 'reading_snippet' && current.question.contextSnippet && (
            <div className="reading-snippet-box">
              <div className="row-between" style={{ marginBottom: 8 }}>
                <span className="muted" style={{ fontSize: 12, fontWeight: 600 }}>
                  閱讀短文
                </span>
                <AudioButton text={current.question.promptPlain} label="朗讀全文" />
              </div>
              <RubyText text={current.question.contextSnippet} />
            </div>
          )}

          {/* Listening Audio Player if listening question */}
          {current.question.promptType === 'audio' && current.question.audioTurns && (
            <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="row-between">
                <div className="row-gap">
                  <button
                    type="button"
                    className={`btn ${playingTurn >= 0 ? 'btn-danger' : 'btn-primary'} btn-sm`}
                    onClick={handlePlayDialogue}
                  >
                    <Volume2 size={16} />
                    {playingTurn >= 0 ? '停止播放對話' : '播放日語聽力對話'}
                  </button>
                  <div className="chip-row">
                    {[0.75, 1.0, 1.15].map((r) => (
                      <button
                        key={r}
                        type="button"
                        className={`chip ${state.settings.speechRate === r ? 'active' : ''}`}
                        style={{ padding: '4px 9px', fontSize: 12 }}
                        onClick={() => updateSettings({ speechRate: r })}
                      >
                        {r}x
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowTranscript((v) => !v)}
                >
                  {showTranscript ? <EyeOff size={15} /> : <Eye size={15} />}
                  {showTranscript ? '隱藏逐字稿' : '偷看逐字稿'}
                </button>
              </div>

              {showTranscript ? (
                <div className="dialogue-list">
                  {current.question.audioTurns.map((turn, idx) => (
                    <div
                      key={idx}
                      className={`dialogue-turn ${playingTurn === idx ? 'active-turn' : ''}`}
                    >
                      <span className="speaker-pill">{turn.speakerLabel}</span>
                      <div>
                        <div style={{ fontFamily: 'var(--font-jp)', lineHeight: 1.85 }}>
                          <RubyText text={turn.jpRuby} />
                        </div>
                        {state.settings.showTranslation && (
                          <div className="muted" style={{ fontSize: 13 }}>
                            {turn.zh}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted" style={{ fontSize: 13 }}>
                  模擬真實 JLPT 聽力：請先按「播放日語聽力對話」盲聽作答，送出答案後自動解鎖完整逐字稿與繁中翻譯！
                </p>
              )}
            </div>
          )}

          {/* Question Prompt */}
          <div>
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <div className="quiz-prompt-jp">
                <RubyText text={current.question.promptRuby} />
              </div>
              {current.question.promptType === 'text' && current.question.questionAudioJp && (
                <AudioButton text={current.question.questionAudioJp} label="聽日語發音" />
              )}
            </div>
            {current.question.promptSubZh && state.settings.showTranslation && (
              <p className="quiz-prompt-sub" style={{ marginTop: 6 }}>
                {current.question.promptSubZh}
              </p>
            )}
          </div>

          {/* 4 Options */}
          <div className="option-grid">
            {current.question.options.map((opt, idx) => {
              const isAnswered = selectedIdx !== null;
              const isCorrectChoice = idx === current.question.answerIndex;
              const isPicked = idx === selectedIdx;
              let cls = 'option-btn';
              if (isAnswered) {
                if (isCorrectChoice) cls += ' correct';
                else if (isPicked && !isCorrectChoice) cls += ' wrong';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  className={cls}
                  disabled={isAnswered}
                  onClick={() => handleSelectOption(idx)}
                >
                  <span className="option-key">{idx + 1}</span>
                  <span>
                    <span style={{ display: 'block', fontWeight: 500 }}>{opt.label}</span>
                    {opt.subZh && isAnswered && (
                      <span className="muted" style={{ fontSize: 12.5 }}>
                        {opt.subZh}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Answer Feedback + Explanation + Foundation Lock Status */}
          {selectedIdx !== null && evalOutput && (
            <div
              className={`feedback-panel ${
                selectedIdx === current.question.answerIndex ? 'is-correct' : 'is-wrong'
              }`}
            >
              <div className="row-between">
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 15 }}>
                  {selectedIdx === current.question.answerIndex ? (
                    <>
                      <CheckCircle2 size={18} color="var(--solid)" />
                      <span style={{ color: 'var(--solid)' }}>答對了！</span>
                    </>
                  ) : (
                    <>
                      <XCircle size={18} color="var(--cracked)" />
                      <span style={{ color: 'var(--cracked)' }}>
                        答錯了！正確答案：{current.question.options[current.question.answerIndex].label}
                      </span>
                    </>
                  )}
                </div>
                {current.question.answerAudioJp && (
                  <AudioButton text={current.question.answerAudioJp} label="聽日語正解" />
                )}
              </div>

              <p style={{ fontSize: 14.5, lineHeight: 1.65 }}>{current.question.explanationZh}</p>

              <p className="muted" style={{ fontWeight: 600 }}>
                {evalOutput.bannerMessageZh}
              </p>

              <div className="row-between" style={{ marginTop: 4 }}>
                <span className="muted" style={{ fontSize: 12.5 }}>
                  記憶穩定度：{evalOutput.nextItemProgress.mastery}% ｜ 下次排程間隔：
                  {evalOutput.nextItemProgress.intervalDays >= 1
                    ? `${evalOutput.nextItemProgress.intervalDays} 天後`
                    : '今日內優先回顧'}
                </span>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleAdvanceNext}
                >
                  {evalOutput.event === 'lock_unlocked'
                    ? `回到 ${state.settings.targetLevel} 主線下一題`
                    : '下一題'}
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}
        </article>
      )}
    </div>
  );
};
