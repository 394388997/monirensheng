// (v7) NarrationPeek — side-floating avatar + slide-out narration bubble
import { useState, useRef } from 'react';
import type { Narration } from '../../api';
import NarrationBubble from '../NarrationBubble/NarrationBubble';
import './NarrationPeek.css';

const ROLE_ICONS: Record<string, string> = {
  love: '❤️', spouse: '❤️', wife: '❤️', husband: '❤️', partner: '❤️',
  pride: '🌟', mentor: '🌟', teacher: '📚', boss: '💼', colleague: '💼',
  worry: '😟', parent: '👴', mother: '👵', father: '👴',
  sad: '😢', friend: '🤝',
  happy: '😊', child: '👶',
  respect: '🎖️', rival: '⚔️',
  neutral: '😐',
};

function getIcon(narration: Narration): string {
  const role = (narration.narrator_role || '').toLowerCase();
  const emotion = (narration.emotion || '').toLowerCase();
  // Try role match first, then emotion
  for (const [key, icon] of Object.entries(ROLE_ICONS)) {
    if (role.includes(key)) return icon;
  }
  return ROLE_ICONS[emotion] || '💬';
}

function getSummary(text: string): string {
  if (!text) return '';
  return text.length > 20 ? text.slice(0, 20) + '…' : text;
}

interface Props {
  narrations: Narration[];
  visible: boolean;
}

export default function NarrationPeek({ narrations, visible }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showBubble, setShowBubble] = useState(false);
  const dragRef = useRef({ startX: 0, moved: false });

  if (!visible || narrations.length === 0) return null;

  const current = narrations[currentIdx];
  const icon = getIcon(current);

  const handleDragStart = (clientX: number) => {
    dragRef.current = { startX: clientX, moved: false };
  };

  const handleDragMove = (clientX: number) => {
    if (dragRef.current.startX - clientX > 20) {
      dragRef.current.moved = true;
      setShowBubble(true);
    }
  };

  const handleDragEnd = () => {
    if (!dragRef.current.moved) {
      setShowBubble(false);
    }
  };

  const openFull = () => {
    setExpanded(true);
  };

  const closeFull = () => {
    setExpanded(false);
    setShowBubble(false);
    // Next narration
    if (currentIdx < narrations.length - 1) {
      setCurrentIdx(c => c + 1);
    }
  };

  return (
    <>
      {/* Floating avatar — right edge */}
      <div
        className={`narration-peek ${showBubble ? 'peek-open' : ''}`}
        onMouseEnter={() => setShowBubble(true)}
        onMouseLeave={() => { if (!dragRef.current.moved) setShowBubble(false); }}
        onTouchStart={(e) => handleDragStart(e.touches[0].clientX)}
        onTouchMove={(e) => handleDragMove(e.touches[0].clientX)}
        onTouchEnd={handleDragEnd}
        role="button" tabIndex={0} aria-label="查看旁白"
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowBubble(true); } }}
      >
        <span className="peek-avatar" aria-hidden="true">{icon}</span>
        {currentIdx < narrations.length && <span className="peek-dot" />}
      </div>

      {/* Slide-out bubble */}
      {showBubble && !expanded && (
        <div className="peek-bubble" onClick={openFull}
          role="button" tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFull(); } }}>
          <span className="peek-bubble-icon">{icon}</span>
          <span className="peek-bubble-text">{getSummary(current.text)}</span>
          <span className="peek-bubble-hint">点击展开</span>
        </div>
      )}

      {/* Full narration modal */}
      {expanded && (
        <div className="peek-full-overlay" onClick={closeFull}>
          <div className="peek-full-card animate-bounce-in" onClick={e => e.stopPropagation()}>
            <div className="peek-full-header">
              <span style={{fontSize:13,color:'#ffd54f'}}>{current.narrator_role} · {current.narrator_name}</span>
              <button className="peek-full-close" onClick={closeFull}>✕</button>
            </div>
            <NarrationBubble narration={current} />
            <div className="peek-full-nav">
              <button className="btn btn-sm btn-ghost" disabled={currentIdx === 0}
                onClick={() => setCurrentIdx(c => c - 1)}>← 上一条</button>
              <span className="text-muted" style={{fontSize:12}}>{currentIdx + 1}/{narrations.length}</span>
              <button className="btn btn-sm btn-ghost" disabled={currentIdx >= narrations.length - 1}
                onClick={() => setCurrentIdx(c => c + 1)}>下一条 →</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
