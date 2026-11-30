import React from 'react';
import {
  Map,
  Target,
  BookOpen,
  MessageSquareText,
  FolderOpen,
  Settings,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { DailySpokenView } from './components/DailySpokenView';
import { FoundationMapView } from './components/FoundationMapView';
import { PracticeView } from './components/PracticeView';
import { ResourcesImportView } from './components/ResourcesImportView';
import { SettingsSyncView } from './components/SettingsSyncView';
import { StudyLibraryView } from './components/StudyLibraryView';
import { ToastStack } from './components/ToastStack';
import type { AppTab } from './types';

const NAV_ITEMS: { id: AppTab; label: string; shortLabel: string; icon: React.FC<{ size?: number }> }[] = [
  { id: 'map', label: '地基進度地圖', shortLabel: '地圖', icon: Map },
  { id: 'practice', label: '智慧複習練題', shortLabel: '練題', icon: Target },
  { id: 'study', label: 'N5～N1 學習庫', shortLabel: '學習', icon: BookOpen },
  { id: 'spoken', label: '日常口語翻譯', shortLabel: '口語翻譯', icon: MessageSquareText },
  { id: 'resources', label: '免費資源＆匯入', shortLabel: '資源', icon: FolderOpen },
  { id: 'settings', label: '雲端同步＆設定', shortLabel: '設定', icon: Settings },
];

const MOBILE_BOTTOM_ITEMS = NAV_ITEMS.filter((item) => item.id !== 'settings');

const AppContent: React.FC = () => {
  const { state, activeTab, setActiveTab, practiceConfig, updateSettings } = useApp();
  const isLocked = state.foundationLock.isLocked;

  return (
    <div className="app-shell">
      {/* Desktop Left Rail */}
      <aside className="desktop-rail" aria-label="主導覽列">
        <div className="brand-mark">
          <div className="brand-seal" aria-hidden="true">
            礎
          </div>
          <div>
            <div className="brand-title">礎・日本語</div>
            <div className="brand-sub">KISO ｜ N5～N1 地基修補</div>
          </div>
        </div>

        <nav className="rail-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`rail-btn ${active ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={18} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.id === 'practice' && isLocked && (
                  <span
                    className="level-badge"
                    style={{
                      background: 'var(--cracked-soft)',
                      color: 'var(--cracked)',
                      fontSize: 10.5,
                      padding: '1px 6px',
                    }}
                  >
                    補救中
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="rail-footer">
          <button
            type="button"
            className="toggle-pill"
            onClick={() => updateSettings({ showFurigana: !state.settings.showFurigana })}
          >
            <span>漢字振假名（ふりがな）</span>
            <strong>{state.settings.showFurigana ? '顯示' : '隱藏'}</strong>
          </button>
          <button
            type="button"
            className="toggle-pill"
            onClick={() => updateSettings({ showTranslation: !state.settings.showTranslation })}
          >
            <span>繁體中文對照</span>
            <strong>{state.settings.showTranslation ? '顯示' : '隱藏'}</strong>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="app-main">
        {/* Mobile Top Sticky Header */}
        <header className="mobile-header">
          <div className="mobile-brand">
            <div className="brand-seal" aria-hidden="true">
              礎
            </div>
            <div>
              <div className="brand-title" style={{ fontSize: 15.5 }}>
                礎・日本語
              </div>
              <div className="brand-sub" style={{ fontSize: 10.5 }}>
                目標 {state.settings.targetLevel}
                {isLocked ? ` · 補強 ${state.foundationLock.lockedLevel}` : ''} · v1.4
              </div>
            </div>
          </div>

          <div className="mobile-actions">
            <button
              type="button"
              className={`mini-toggle ${state.settings.showFurigana ? 'on' : ''}`}
              onClick={() => updateSettings({ showFurigana: !state.settings.showFurigana })}
            >
              假名
            </button>
            <button
              type="button"
              className={`mini-toggle ${state.settings.showTranslation ? 'on' : ''}`}
              onClick={() => updateSettings({ showTranslation: !state.settings.showTranslation })}
            >
              繁中
            </button>
            <button
              type="button"
              className={`mini-toggle ${activeTab === 'settings' ? 'on' : ''}`}
              onClick={() => setActiveTab('settings')}
              aria-label="雲端同步與設定"
            >
              <Settings size={14} />
            </button>
          </div>
        </header>

        {activeTab === 'map' && <FoundationMapView />}
        {activeTab === 'practice' && <PracticeView key={practiceConfig.nonce} />}
        {activeTab === 'study' && <StudyLibraryView />}
        {activeTab === 'spoken' && <DailySpokenView />}
        {activeTab === 'resources' && <ResourcesImportView />}
        {activeTab === 'settings' && <SettingsSyncView />}
      </main>

      {/* Mobile Bottom Safe-Area Tab Bar */}
      <nav className="mobile-bottom-bar" aria-label="行動導覽列">
        {MOBILE_BOTTOM_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`bottom-tab ${active ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={19} />
              <span>{item.shortLabel}</span>
              {item.id === 'practice' && isLocked && <span className="lock-dot" aria-label="地基補強中" />}
            </button>
          );
        })}
      </nav>

      <ToastStack />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
