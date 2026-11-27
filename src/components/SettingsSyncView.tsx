import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  RefreshCw,
  Download,
  Upload,
  Copy,
  Check,
  KeyRound,
  Volume2,
  Trash2,
  LogOut,
  Database,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { exportStateAsJson } from '../services/storageService';
import {
  signInSupabase,
  signOutSupabase,
  signUpSupabase,
} from '../services/supabaseService';
import { JLPT_LEVELS, type JlptLevel } from '../types';

const SCHEMA_SQL_SNIPPET = `-- 貼至 Supabase Dashboard -> SQL Editor 執行一次即可完成建表與 RLS 安全設定
create table if not exists public.kiso_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  target_level text not null default 'N3',
  required_lock_streak integer not null default 4,
  show_furigana boolean not null default true,
  show_translation boolean not null default true,
  speech_rate real not null default 1.0,
  last_active_item_id text, last_active_category text, last_active_level text,
  daily_streak integer not null default 0, last_study_date text,
  total_reviews integer not null default 0, updated_at timestamptz not null default now()
);
create table if not exists public.kiso_item_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null, level text not null, category text not null,
  mastery integer not null default 0, interval_days real not null default 1,
  ease_factor real not null default 2.5, reps integer not null default 0,
  consecutive_correct integer not null default 0, fail_count integer not null default 0,
  last_reviewed_at timestamptz, next_due_at timestamptz, last_result text,
  updated_at timestamptz not null default now(), primary key (user_id, item_id)
);
create table if not exists public.kiso_foundation_lock (
  user_id uuid primary key references auth.users(id) on delete cascade,
  is_locked boolean not null default false, locked_level text, locked_category text,
  trigger_item_id text, trigger_item_label text, current_streak integer not null default 0,
  required_streak integer not null default 4, locked_at timestamptz,
  updated_at timestamptz not null default now()
);
create table if not exists public.kiso_custom_cards (
  id text not null, user_id uuid not null references auth.users(id) on delete cascade,
  source text not null default 'anki', level text not null default 'N4',
  category text not null default 'vocab', front_jp text not null, reading text,
  meaning_zh text not null, example_jp text, example_zh text, notes text,
  tags jsonb not null default '[]'::jsonb, created_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.kiso_profiles enable row level security;
alter table public.kiso_item_progress enable row level security;
alter table public.kiso_foundation_lock enable row level security;
alter table public.kiso_custom_cards enable row level security;
create policy "own_profile" on public.kiso_profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_progress" on public.kiso_item_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_lock" on public.kiso_foundation_lock for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_cards" on public.kiso_custom_cards for all using (auth.uid() = user_id) with check (auth.uid() = user_id);`;

export const SettingsSyncView: React.FC = () => {
  const {
    state,
    updateSettings,
    cloudUserEmail,
    cloudSyncing,
    lastSyncedAt,
    refreshCloudUser,
    triggerCloudSync,
    importFullBackup,
    loadReturningN3Demo,
    resetAllProgress,
    pushToast,
  } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [showSql, setShowSql] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleAuth = async (mode: 'signin' | 'signup') => {
    if (!email.trim() || !password.trim()) {
      pushToast('請輸入 Email 與密碼（至少 6 碼）。', 'warning');
      return;
    }
    setAuthBusy(true);
    try {
      if (mode === 'signin') {
        await signInSupabase(state.settings.supabaseUrl, state.settings.supabaseAnonKey, email, password);
        pushToast('登入成功！現在可以點擊「立即雲端同步」跨裝置同步進度。', 'success');
      } else {
        await signUpSupabase(state.settings.supabaseUrl, state.settings.supabaseAnonKey, email, password);
        pushToast('註冊成功！若專案有開啟信箱驗證，請至信箱點擊確認後即可登入同步。', 'success');
      }
      await refreshCloudUser();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : '認證失敗', 'danger');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutSupabase(state.settings.supabaseUrl, state.settings.supabaseAnonKey);
    await refreshCloudUser();
    pushToast('已登出雲端帳號（本機學習紀錄仍保留）。', 'info');
  };

  const handleDownloadBackup = () => {
    const json = exportStateAsJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kiso-nihongo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('已下載本機進度 JSON 備份檔！', 'success');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importFullBackup(String(reader.result ?? ''));
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SCHEMA_SQL_SNIPPET);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 1800);
      pushToast('已複製 Supabase 建表 SQL！', 'success');
    } catch {
      pushToast('請手動全選上方 SQL 複製。', 'info');
    }
  };

  return (
    <div className="page-wrap">
      <header className="page-header">
        <div>
          <h1 className="page-title">學習偏好與免費雲端同步</h1>
          <p className="page-subtitle">
            調整地基鎖定敏感度、接上免費 Supabase 雲端資料庫（手機電腦即時同步），以及設定免費 Gemini API Key。
          </p>
        </div>
      </header>

      {/* ==================== 1. FOUNDATION & LEARNING TUNING ==================== */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700 }}>地基鎖定規則與閱讀顯示</h2>

        <div className="study-grid two-col">
          <div className="field-group">
            <label htmlFor="set-target" className="field-label">
              主線目標程度（答錯低於此難度即觸發地基鎖定）
            </label>
            <select
              id="set-target"
              className="select-input"
              value={state.settings.targetLevel}
              onChange={(e) => updateSettings({ targetLevel: e.target.value as JlptLevel })}
            >
              {JLPT_LEVELS.map((lv) => (
                <option key={lv} value={lv}>
                  JLPT {lv}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="set-streak" className="field-label">
              地基解鎖門檻：需連續答對幾題？
            </label>
            <select
              id="set-streak"
              className="select-input"
              value={state.settings.requiredLockStreak}
              onChange={(e) => updateSettings({ requiredLockStreak: Number(e.target.value) })}
            >
              {[3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  連續答對 {n} 題同難度才解鎖{n === 4 ? '（推薦）' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="set-rate" className="field-label">
              日語語音預設語速
            </label>
            <select
              id="set-rate"
              className="select-input"
              value={state.settings.speechRate}
              onChange={(e) => updateSettings({ speechRate: Number(e.target.value) })}
            >
              <option value={0.75}>0.75x（初學慢速清晰）</option>
              <option value={1.0}>1.0x（自然標準語速）</option>
              <option value={1.15}>1.15x（檢定實戰偏快）</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="set-tts-mode" className="field-label">
              日語發音引擎（強制純日語，絕不誤用中文語音）
            </label>
            <select
              id="set-tts-mode"
              className="select-input"
              value={state.settings.ttsMode}
              onChange={(e) =>
                updateSettings({ ttsMode: e.target.value as 'auto' | 'cloud_ja' | 'browser_ja' })
              }
            >
              <option value="auto">自動（優先雲端標準日語 MP3，離線切裝置日語語音）</option>
              <option value="cloud_ja">強制雲端標準日語（最適合沒裝日文語音包的 Windows／手機）</option>
              <option value="browser_ja">僅使用瀏覽器內建日語（ja-JP）語音</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="set-theme" className="field-label">
              介面外觀主題
            </label>
            <select
              id="set-theme"
              className="select-input"
              value={state.settings.theme}
              onChange={(e) =>
                updateSettings({ theme: e.target.value as 'system' | 'light' | 'dark' })
              }
            >
              <option value="system">跟隨系統設定</option>
              <option value="light">和紙淺色（Washi）</option>
              <option value="dark">墨黑深色（Sumi）</option>
            </select>
          </div>
        </div>
      </section>

      {/* ==================== 2. SUPABASE FREE CLOUD SYNC ==================== */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="row-between">
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 7 }}>
              {cloudUserEmail ? (
                <Cloud size={18} color="var(--solid)" />
              ) : (
                <CloudOff size={18} color="var(--ink-tertiary)" />
              )}
              免費雲端同步（Supabase Free Tier）
            </h2>
            <p className="muted" style={{ marginTop: 2 }}>
              Supabase 免費方案提供 500MB PostgreSQL ＋ 50,000 名額登入驗證，完全免信用卡就能手機與電腦雙向同步所有學習進度、地基鎖定狀態與匯入卡片！
            </p>
          </div>
          {cloudUserEmail && (
            <span className="level-badge" style={{ background: 'var(--solid-soft)', color: 'var(--solid)' }}>
              已登入：{cloudUserEmail}
            </span>
          )}
        </div>

        <div className="study-grid two-col">
          <div className="field-group">
            <label htmlFor="sb-url" className="field-label">
              Supabase Project URL
            </label>
            <input
              id="sb-url"
              type="url"
              className="text-input"
              placeholder="https://xxxxxxxxxxxx.supabase.co"
              value={state.settings.supabaseUrl}
              onChange={(e) => updateSettings({ supabaseUrl: e.target.value })}
            />
          </div>
          <div className="field-group">
            <label htmlFor="sb-key" className="field-label">
              Supabase Anon Public Key
            </label>
            <input
              id="sb-key"
              type="password"
              className="text-input"
              placeholder="eyJhbGciOiJIUzI1NiIs..."
              value={state.settings.supabaseAnonKey}
              onChange={(e) => updateSettings({ supabaseAnonKey: e.target.value })}
            />
          </div>
        </div>

        {!cloudUserEmail ? (
          <div className="card-subtle" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 600, fontSize: 14 }}>登入或註冊你的跨裝置同步帳號</div>
            <div className="study-grid two-col">
              <input
                type="email"
                className="text-input"
                placeholder="你的 Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoCapitalize="none"
              />
              <input
                type="password"
                className="text-input"
                placeholder="密碼（至少 6 碼）"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="row-gap">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={authBusy}
                onClick={() => handleAuth('signin')}
              >
                登入同步帳號
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={authBusy}
                onClick={() => handleAuth('signup')}
              >
                首次註冊帳號
              </button>
            </div>
          </div>
        ) : (
          <div className="card-subtle row-between">
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>
                雲端同步就緒 {lastSyncedAt ? `（上次同步：${lastSyncedAt}）` : ''}
              </div>
              <div className="muted" style={{ fontSize: 12.5 }}>
                雙向合併：以最新複習時間為主，不會覆蓋另一台裝置剛完成的進度。
              </div>
            </div>
            <div className="row-gap">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={cloudSyncing}
                onClick={() => triggerCloudSync(false)}
              >
                <RefreshCw size={14} />
                {cloudSyncing ? '同步中...' : '立即雲端同步'}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleSignOut}>
                <LogOut size={14} />
                登出
              </button>
            </div>
          </div>
        )}

        <div>
          <div className="row-gap">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowSql((v) => !v)}
            >
              <Database size={14} />
              {showSql ? '隱藏 Supabase 建表 SQL' : '檢視一鍵建表 SQL（supabase/schema.sql）'}
            </button>
            {showSql && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopySql}>
                {copiedSql ? <Check size={14} /> : <Copy size={14} />}
                {copiedSql ? '已複製 SQL' : '複製建表 SQL'}
              </button>
            )}
          </div>
          {showSql && (
            <pre className="code-block" style={{ marginTop: 8 }}>
              {SCHEMA_SQL_SNIPPET}
            </pre>
          )}
        </div>
      </section>

      {/* ==================== 3. GEMINI FREE API & VOICEVOX ==================== */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 7 }}>
          <KeyRound size={17} color="var(--indigo)" />
          選配免費增強引擎（Gemini 口語 AI ＋ VOICEVOX 擬真發音）
        </h2>

        <div className="study-grid two-col">
          <div className="field-group">
            <label htmlFor="set-gemini" className="field-label">
              Google Gemini API Key（免費額度，僅保存在本機瀏覽器）
            </label>
            <input
              id="set-gemini"
              type="password"
              className="text-input"
              placeholder="AIzaSy..."
              value={state.settings.geminiApiKey}
              onChange={(e) => updateSettings({ geminiApiKey: e.target.value })}
            />
            <span className="muted" style={{ fontSize: 12 }}>
              填入後，「日常口語區」將對你輸入的任何中文句子即時產出 4 種場合／對象語氣日文。
            </span>
          </div>

          <div className="field-group">
            <label htmlFor="set-voicevox" className="field-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Volume2 size={14} />
              本機 VOICEVOX 語音引擎位址（選填）
            </label>
            <input
              id="set-voicevox"
              type="url"
              className="text-input"
              placeholder="http://127.0.0.1:50021（留空即使用系統免費日語語音）"
              value={state.settings.voicevoxUrl}
              onChange={(e) => updateSettings({ voicevoxUrl: e.target.value })}
            />
            <span className="muted" style={{ fontSize: 12 }}>
              在電腦端開啟開源免費的 VOICEVOX 後貼上位址，即可升級接近真人的多聲線朗讀。
            </span>
          </div>
        </div>
      </section>

      {/* ==================== 4. BACKUP & DEMO CONTROLS ==================== */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ fontSize: 17, fontWeight: 700 }}>本機備份與測試情境</h2>
        <div className="row-gap">
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadBackup}>
            <Download size={14} />
            匯出 JSON 進度備份
          </button>

          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            還原 JSON 備份
            <input
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleRestoreFile}
            />
          </label>

          <button type="button" className="btn btn-secondary btn-sm" onClick={loadReturningN3Demo}>
            載入「N3 歸隊地基生鏽」範例
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--cracked)' }}
            onClick={resetAllProgress}
          >
            <Trash2 size={14} />
            清除學習進度重來
          </button>
        </div>
      </section>
    </div>
  );
};
