import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="region" aria-label="通知訊息">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item tone-${t.tone}`}>
          <span>{t.message}</span>
          <button
            type="button"
            className="btn-ghost"
            style={{ padding: 2, borderRadius: 6, border: 'none', cursor: 'pointer' }}
            onClick={() => dismissToast(t.id)}
            aria-label="關閉通知"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};
