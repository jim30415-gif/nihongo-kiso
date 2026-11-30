import React, { useState } from 'react';
import {
  Send,
  Sparkles,
  Copy,
  Check,
  BookmarkPlus,
  Info,
  Settings2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AUDIENCE_OPTIONS, OCCASION_OPTIONS, OFFLINE_PHRASE_ENTRIES } from '../data/phrasebookData';
import { translateDailySpoken } from '../engine/translatorEngine';
import type {
  SpokenAudience,
  SpokenOccasion,
  SpokenTranslationResult,
} from '../types';
import { AudioButton } from './AudioButton';
import { RubyText } from './RubyText';

const QUICK_PROMPTS: { text: string; occasion: SpokenOccasion; audience: SpokenAudience }[] = [
  { text: '不好意思，今天身體不太舒服，想請假休息一天', occasion: 'apology_leave', audience: 'keigo' },
  { text: '不好意思，我不能吃牛肉，可以幫我去掉嗎？', occasion: 'restaurant', audience: 'staff' },
  { text: '請問可以幫我拍一張照片嗎？', occasion: 'travel', audience: 'polite' },
  { text: '這個超好吃！下次我們再一起來吃吧！', occasion: 'casual', audience: 'friend' },
  { text: '不好意思可以說慢一點嗎？我不太聽得懂', occasion: 'help', audience: 'staff' },
  { text: '方便請問這份資料什麼時候要交嗎？', occasion: 'workplace', audience: 'keigo' },
  { text: '請問這附近最近的車站在哪裡？', occasion: 'travel', audience: 'polite' },
  { text: '不好意思那天已經有約了，下次有機會再一起！', occasion: 'apology_leave', audience: 'polite' },
];

function buildInitialPreview(): SpokenTranslationResult {
  const first = OFFLINE_PHRASE_ENTRIES[0];
  return {
    inputZh: QUICK_PROMPTS[0].text,
    occasion: 'apology_leave',
    targetAudience: 'keigo',
    primary: first.variants.keigo,
    comparisons: (['friend', 'polite', 'staff', 'keigo'] as SpokenAudience[]).map(
      (a) => first.variants[a]
    ),
    breakdown: first.breakdown,
    etiquetteTipZh: first.etiquetteTipZh,
    engineUsed: 'offline_match',
  };
}

export const DailySpokenView: React.FC = () => {
  const { state, addCustomCards, pushToast, setActiveTab } = useApp();
  const [inputZh, setInputZh] = useState(QUICK_PROMPTS[0].text);
  const [occasion, setOccasion] = useState<SpokenOccasion>('apology_leave');
  const [audience, setAudience] = useState<SpokenAudience>('keigo');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SpokenTranslationResult | null>(() => buildInitialPreview());
  const [warning, setWarning] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const hasGemini = Boolean(state.settings.geminiApiKey.trim());

  const runTranslate = async (
    textOverride?: string,
    occOverride?: SpokenOccasion,
    audOverride?: SpokenAudience
  ) => {
    const query = (textOverride ?? inputZh).trim();
    if (!query) {
      pushToast('請先輸入想翻譯成日文的繁體中文句子！', 'warning');
      return;
    }
    setLoading(true);
    setWarning(null);
    try {
      const { result: res, warningZh } = await translateDailySpoken({
        inputZh: query,
        occasion: occOverride ?? occasion,
        targetAudience: audOverride ?? audience,
        geminiApiKey: state.settings.geminiApiKey,
      });
      if (res) {
        setResult(res);
      }
      if (warningZh) setWarning(warningZh);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      pushToast('無法自動複製，請手動長按文字選取。', 'info');
    }
  };

  const handleSaveToSrs = (jpPlain: string, jpRuby: string, toneLabel: string) => {
    const added = addCustomCards([
      {
        id: `spk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        source: 'spoken',
        level: audience === 'keigo' ? 'N3' : 'N4',
        category: 'pattern',
        frontJp: jpPlain,
        reading: jpRuby,
        meaningZh: `${inputZh.trim()}（${toneLabel}）`,
        exampleJp: jpPlain,
        exampleZh: inputZh.trim(),
        notes: result?.etiquetteTipZh,
        tags: ['日常口語', toneLabel],
        createdAt: new Date().toISOString(),
      },
    ]);
    if (added > 0) {
      pushToast('已收藏至你的學習與地基複習庫！之後練題也能抽到這句口語。', 'success');
    } else {
      pushToast('這句口語已經在你的複習庫中囉！', 'info');
    }
  };

  return (
    <div className="page-wrap">
      <header className="page-header">
        <div>
          <h1 className="page-title">日常口語情境翻譯區</h1>
          <p className="page-subtitle">
            輸入任何想說的繁體中文，依「場合」與「對象」即時翻成地道日文，並同步對照常體／丁寧語／店員／敬語四種說法。
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setActiveTab('settings')}
        >
          <Settings2 size={14} />
          {hasGemini ? 'Gemini AI 精準模式已啟用' : '免費即時翻譯已啟用（可選配 Gemini Key）'}
        </button>
      </header>

      {/* Input & Controls */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="field-group">
          <label htmlFor="spoken-input" className="field-label">
            1. 輸入你想表達的中文（繁體中文，任意句子皆可即時翻譯）
          </label>
          <textarea
            id="spoken-input"
            className="textarea-input"
            placeholder="例如：請問可以幫我拍一張照片嗎？、不好意思這件有大一號嗎？、昨天謝謝你的幫忙！"
            value={inputZh}
            onChange={(e) => setInputZh(e.target.value)}
            enterKeyHint="send"
          />
          <div className="chip-row" style={{ marginTop: 4 }}>
            {QUICK_PROMPTS.map((qp, idx) => (
              <button
                key={idx}
                type="button"
                className="chip"
                style={{ fontSize: 12, padding: '4px 10px' }}
                onClick={() => {
                  setInputZh(qp.text);
                  setOccasion(qp.occasion);
                  setAudience(qp.audience);
                  runTranslate(qp.text, qp.occasion, qp.audience);
                }}
              >
                {qp.text.slice(0, 14)}…
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">2. 選擇使用場合</span>
          <div className="chip-row">
            {OCCASION_OPTIONS.map((occ) => (
              <button
                key={occ.id}
                type="button"
                className={`chip ${occasion === occ.id ? 'active' : ''}`}
                onClick={() => setOccasion(occ.id)}
              >
                {occ.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">3. 選擇說話對象（決定敬語／語氣層級）</span>
          <div className="variant-grid">
            {AUDIENCE_OPTIONS.map((aud) => (
              <button
                key={aud.id}
                type="button"
                className={`variant-card ${audience === aud.id ? 'is-selected' : ''}`}
                style={{ textAlign: 'left', cursor: 'pointer' }}
                onClick={() => setAudience(aud.id)}
              >
                <div className="row-between">
                  <strong style={{ fontSize: 14.5 }}>{aud.label}</strong>
                  <span className="level-badge" style={{ fontSize: 11 }}>
                    {aud.registerTag}
                  </span>
                </div>
                <span className="muted" style={{ fontSize: 12.5 }}>
                  {aud.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="row-between">
          <span className="muted" style={{ fontSize: 12.5 }}>
            {hasGemini
              ? '目前將透過你的 Google Gemini 免費額度進行任意句子精準語境改寫。'
              : '免設定直接可用！系統自動翻譯你的繁體中文並依場合與對象轉換成常體／丁寧語／店員／敬語。'}
          </span>
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading}
            onClick={() => runTranslate()}
          >
            {hasGemini ? <Sparkles size={16} /> : <Send size={15} />}
            {loading ? '正在轉換地道日語...' : '翻譯成適當日文'}
          </button>
        </div>
      </section>

      {warning && (
        <div className="pitfall-note" role="alert">
          {warning}
        </div>
      )}

      {/* Translation Output */}
      {result && (
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="row-between">
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700 }}>
                最適推薦說法：{result.primary.label}
              </h2>
              <p className="muted">原句：{result.inputZh}</p>
            </div>
            <span className="reason-tag">
              引擎：
              {result.engineUsed === 'gemini'
                ? 'Gemini AI 精準改寫'
                : result.engineUsed === 'offline_match'
                ? '精選情境地道句庫'
                : result.engineUsed === 'free_cloud'
                ? '免費即時翻譯＋語氣轉換'
                : '離線語氣範本'}
            </span>
          </div>

          <div className="spoken-primary">
            <div className="spoken-jp-big">
              <RubyText text={result.primary.jpRuby} />
            </div>
            <div className="spoken-romaji">{result.primary.romaji}</div>
            <p style={{ fontSize: 14 }}>{result.primary.toneNoteZh}</p>

            <div className="row-gap" style={{ marginTop: 4 }}>
              <AudioButton text={result.primary.jpPlain} label="朗讀標準速度" />
              <AudioButton text={result.primary.jpPlain} rateOverride={0.75} label="慢速 0.75x" />
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleCopy(result.primary.jpPlain, 'primary')}
              >
                {copiedKey === 'primary' ? <Check size={14} /> : <Copy size={14} />}
                {copiedKey === 'primary' ? '已複製' : '複製日文'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  handleSaveToSrs(result.primary.jpPlain, result.primary.jpRuby, result.primary.label)
                }
              >
                <BookmarkPlus size={14} />
                加入複習庫
              </button>
            </div>
          </div>

          {/* 4-Register Side-by-Side Comparison */}
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
              同一句話，對不同對象怎麼說？（語氣光譜對照）
            </h3>
            <div className="variant-grid">
              {result.comparisons.map((v) => (
                <div
                  key={v.audience}
                  className={`variant-card ${v.audience === result.targetAudience ? 'is-selected' : ''}`}
                >
                  <div className="row-between">
                    <strong style={{ fontSize: 13.5 }}>{v.label}</strong>
                    <div className="row-gap">
                      <AudioButton text={v.jpPlain} label="聽" />
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 6px' }}
                        onClick={() => handleCopy(v.jpPlain, v.audience)}
                        title="複製"
                      >
                        {copiedKey === v.audience ? <Check size={13} /> : <Copy size={13} />}
                      </button>
                    </div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-jp)', fontSize: 15.5, lineHeight: 1.85 }}>
                    <RubyText text={v.jpRuby} />
                  </div>
                  <p className="muted" style={{ fontSize: 12.5 }}>
                    {v.toneNoteZh}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Breakdown + Cultural Tip */}
          {result.breakdown.length > 0 && (
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>關鍵字詞與文法拆解</h3>
              <div className="study-grid two-col">
                {result.breakdown.map((b, i) => (
                  <div key={i} className="card-subtle">
                    <div style={{ fontWeight: 700, fontFamily: 'var(--font-jp)' }}>
                      {b.term}{' '}
                      <span className="muted" style={{ fontWeight: 400 }}>
                        （{b.reading}）
                      </span>
                    </div>
                    <div className="muted" style={{ marginTop: 2 }}>
                      {b.roleZh}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.etiquetteTipZh && (
            <div className="pitfall-note" style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
              <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>日本文化與禮儀提醒：</strong>
                {result.etiquetteTipZh}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
