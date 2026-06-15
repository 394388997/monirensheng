import type { ReactNode } from 'react';
import './Modal.css';

interface ModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export default function Modal({ visible, title, onClose, children }: ModalProps) {
  if (!visible) return null;

  return (
    <div className="modal-mask" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } }}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">{title}</span>
          <span className="modal-close" onClick={onClose} role="button" tabIndex={0} aria-label="关闭"
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClose(); } }}>✕</span>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
