import { useGameStore } from '../../stores/gameStore';
import './Toast.css';

export default function Toast() {
  const toast = useGameStore((s) => s.toast);
  const hideToast = useGameStore((s) => s.hideToast);

  if (!toast.visible) return null;

  const icons: Record<string, string> = {
    success: '✅',
    error: '❌',
    info: 'ℹ️',
    none: '',
  };

  return (
    <div className={`toast-overlay ${toast.visible ? 'toast-visible' : ''}`} onClick={hideToast}
      role="status" aria-live="polite"
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); hideToast(); } }}>
      <div className="toast-box">
        {toast.type !== 'none' && <span className="toast-icon" aria-hidden="true">{icons[toast.type]}</span>}
        <span className="toast-message">{toast.message}</span>
      </div>
    </div>
  );
}
