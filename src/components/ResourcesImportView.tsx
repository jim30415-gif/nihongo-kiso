import React, { useMemo, useState } from 'react';
import { ExternalLink, Upload, FileText, Trash2, CheckCircle2, Layers } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FREE_RESOURCES } from '../data/freeResourcesData';
import { parseAnkiOrDatasetText, type ParsedImportPreview } from '../engine/ankiImporter';
import { JLPT_LEVELS, type JlptLevel } from '../types';

const RESOURCE_TABS = ['全部', '開源資料', '單字', '文法', '閱讀', '聽力', '日常口語'];

export const ResourcesImportView: React.FC = () => {
  const { state, addCustomCards, removeCustomCard, pushToast } = useApp();
  const [resFilter, setResFilter] = useState('全部');

  // Anki / CSV / JSON importer state
  const [rawText, setRawText] = useState('');
  const [defaultLevel, setDefaultLevel] = useState<JlptLevel>('N4');
  const [defaultCategory, setDefaultCategory] = useState<'vocab' | 'grammar' | 'pattern'>('vocab');
  const [preview, setPreview] = useState<ParsedImportPreview | null>(null);

  const filteredResources = useMemo(() => {
    if (resFilter === '全部') return FREE_RESOURCES;
    return FREE_RESOURCES.filter((r) => r.categories.includes(resFilter));
  }, [resFilter]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setRawText(text);
      const parsed = parseAnkiOrDatasetText(text, defaultLevel, defaultCategory);
      setPreview(parsed);
    };
    reader.readAsText(file, 'utf-8');
  };

  const handlePreviewText = () => {
    if (!rawText.trim()) {
      pushToast('請先上傳檔案或貼上 Anki 匯出文字 / CSV / JSON 內容！', 'warning');
      return;
    }
    const parsed = parseAnkiOrDatasetText(rawText, defaultLevel, defaultCategory);
    setPreview(parsed);
  };

  const handleConfirmImport = () => {
    if (!preview || preview.cards.length === 0) return;
    const added = addCustomCards(preview.cards);
    pushToast(
      `成功匯入 ${added} 張新卡片至地基複習系統！（重複項已自動略過）`,
      'success'
    );
    setRawText('');
    setPreview(null);
  };

  const loadSampleAnkiPaste = () => {
    const sample = `#separator:tab
#html:true
約束\tやくそく\t約定、承諾\t友達と約束があります。\t我和朋友有約。\tN4
準備\tじゅんび\t準備\t明日の準備をしました。\t做了明天的準備。\tN4
説明する\tせつめいする\t說明、解釋\t日本語で説明できますか。\t能用日文說明嗎？\tN4
当たり前\tあたりまえ\t理所當然\t失敗するのは当たり前だ。\t失敗是理所當然的。\tN3`;
    setRawText(sample);
    setPreview(parseAnkiOrDatasetText(sample, 'N4', 'vocab'));
  };

  return (
    <div className="page-wrap">
      <header className="page-header">
        <div>
          <h1 className="page-title">免費開源資源地圖 & Anki 匯入</h1>
          <p className="page-subtitle">
            嚴選 100% 免費且合法授權的 N5～N1 單字、文法、閱讀、聽力與繁中教材，並支援直接把你的 Anki 牌組匯入地基系統。
          </p>
        </div>
      </header>

      {/* ==================== ANKI / CSV / JSON IMPORTER ==================== */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="row-between">
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 7 }}>
              <Upload size={18} color="var(--indigo)" />
              匯入你的 Anki 牌組 / OpenJLPT CSV / JSON
            </h2>
            <p className="muted" style={{ marginTop: 2 }}>
              已經有網友整理的 Anki 牌組？在 Anki 點「<strong>檔案 → 匯出 → 純文字筆記 (.txt)</strong>」，直接上傳或貼在下方即可併入本 App 的「地基鎖定」複習與 Supabase 雲端同步！
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadSampleAnkiPaste}>
            載入範例測試匯入
          </button>
        </div>

        <div className="row-gap">
          <div className="field-group" style={{ minWidth: 130 }}>
            <label htmlFor="imp-level" className="field-label">
              預設難度等級（若檔案未標註）
            </label>
            <select
              id="imp-level"
              className="select-input"
              value={defaultLevel}
              onChange={(e) => setDefaultLevel(e.target.value as JlptLevel)}
            >
              {JLPT_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  JLPT {lv}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group" style={{ minWidth: 130 }}>
            <label htmlFor="imp-cat" className="field-label">
              預設分類
            </label>
            <select
              id="imp-cat"
              className="select-input"
              value={defaultCategory}
              onChange={(e) => setDefaultCategory(e.target.value as 'vocab' | 'grammar' | 'pattern')}
            >
              <option value="vocab">單字語彙</option>
              <option value="grammar">一般文法</option>
              <option value="pattern">實用句型</option>
            </select>
          </div>

          <div className="field-group" style={{ flex: 1, minWidth: 200 }}>
            <label htmlFor="imp-file" className="field-label">
              上傳檔案（.txt / .tsv / .csv / .json）
            </label>
            <input
              id="imp-file"
              type="file"
              accept=".txt,.tsv,.csv,.json"
              className="text-input"
              style={{ padding: 7 }}
              onChange={handleFileUpload}
            />
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="imp-paste" className="field-label">
            或直接貼上內容（支援欄位：日文 [Tab或逗號] 假名 [Tab或逗號] 繁中意思 [選填例句]）
          </label>
          <textarea
            id="imp-paste"
            className="textarea-input mono"
            style={{ fontSize: 13.5, minHeight: 90 }}
            placeholder={'例：\n約束\tやくそく\t約定、承諾\n準備\tじゅんび\t準備'}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
          />
        </div>

        <div className="row-between">
          <span className="muted" style={{ fontSize: 12.5 }}>
            自動濾除 Anki HTML 標籤與 [sound:...] 語法，並自動辨識文字內的 N5～N1 標籤。
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handlePreviewText}>
            <FileText size={14} />
            解析預覽
          </button>
        </div>

        {preview && (
          <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="row-between">
              <div style={{ fontWeight: 700, color: 'var(--solid)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} />
                <span>
                  解析完成（格式：{preview.detectedFormat}）：可匯入 {preview.cards.length} 張卡片
                  {preview.skippedLines > 0 ? `，略過 ${preview.skippedLines} 行無效列` : ''}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={preview.cards.length === 0}
                onClick={handleConfirmImport}
              >
                確認寫入學習庫
              </button>
            </div>

            {preview.cards.slice(0, 5).map((c) => (
              <div key={c.id} className="row-between" style={{ fontSize: 13.5, borderTop: '1px solid var(--border)', paddingTop: 6 }}>
                <span>
                  <span className="level-badge" style={{ marginRight: 6 }}>
                    {c.level}
                  </span>
                  <strong>{c.frontJp}</strong>（{c.reading}）→ {c.meaningZh}
                </span>
              </div>
            ))}
            {preview.cards.length > 5 && (
              <span className="muted" style={{ fontSize: 12 }}>
                ...以及其餘 {preview.cards.length - 5} 張卡片
              </span>
            )}
          </div>
        )}

        {/* Saved custom cards summary */}
        {state.customCards.length > 0 && (
          <div style={{ marginTop: 6, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <div className="row-between" style={{ marginBottom: 8 }}>
              <strong style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Layers size={15} color="var(--indigo)" />
                目前已匯入／收藏的自訂卡片（{state.customCards.length} 張）
              </strong>
              <span className="muted" style={{ fontSize: 12 }}>
                會自動出現在「學習庫 → 單字」與「智慧練題區」
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
              {state.customCards.slice(0, 20).map((c) => (
                <div key={c.id} className="card-subtle row-between" style={{ padding: '8px 12px' }}>
                  <div style={{ fontSize: 13.5 }}>
                    <span className="level-badge" style={{ marginRight: 6 }}>
                      {c.level}
                    </span>
                    <span className="reason-tag" style={{ marginRight: 6 }}>
                      {c.source === 'spoken' ? '口語收藏' : 'Anki匯入'}
                    </span>
                    <strong>{c.frontJp}</strong> — {c.meaningZh}
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => removeCustomCard(c.id)}
                    aria-label="刪除此卡片"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ==================== CURATED FREE RESOURCE DIRECTORY ==================== */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="row-between">
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>N5～N1 精選免費學習資源清單</h2>
            <p className="muted">
              補齊 Anki 以外的完整拼圖：官方免費繁中教材、真人聽力、分級閱讀、開源詞典與語音合成。
            </p>
          </div>
        </div>

        <div className="chip-row">
          {RESOURCE_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className={`chip ${resFilter === tab ? 'active' : ''}`}
              onClick={() => setResFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="study-grid two-col">
          {filteredResources.map((res) => (
            <article key={res.id} className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div className="row-between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <div className="row-gap" style={{ marginBottom: 4 }}>
                    <span className="level-badge">{res.levels}</span>
                    {res.importableToApp && (
                      <span
                        className="level-badge"
                        style={{ background: 'var(--solid-soft)', color: 'var(--solid)' }}
                      >
                        可匯入本 App
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: 15.5, fontWeight: 700 }}>{res.name}</h3>
                  <div className="muted" style={{ fontSize: 12 }}>
                    {res.provider} ｜ {res.licenseOrCost}
                  </div>
                </div>
                <a
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  前往
                  <ExternalLink size={13} />
                </a>
              </div>

              <div style={{ fontSize: 12.5, color: 'var(--indigo)', fontWeight: 600 }}>
                語言支援：{res.languageNote}
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.55 }}>{res.whyGreatZh}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
