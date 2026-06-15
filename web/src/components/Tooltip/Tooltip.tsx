// (v6) Lightweight tooltip — hover/focus to reveal, touch long-press on mobile
import { useState, useRef, useCallback } from 'react';
import './Tooltip.css';

interface Props {
  content: string;
  position?: 'top' | 'bottom';
  children: React.ReactNode;
}

export default function Tooltip({ content, position = 'bottom', children }: Props) {
  const [visible, setVisible] = useState(false);
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearLongPress = useCallback(() => {
    if (longPressRef.current) {
      clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
  }, []);

  const onTouchStart = () => {
    longPressRef.current = setTimeout(() => setVisible(true), 500);
  };
  const onTouchEnd = () => {
    clearLongPress();
    // Auto-hide after 1.5s on mobile
    if (visible) {
      setTimeout(() => setVisible(false), 1500);
    }
  };

  return (
    <span
      className="tooltip-host"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchMove={clearLongPress}
    >
      {children}
      {visible && (
        <span className={`tooltip-bubble ${position}`} role="tooltip">
          {content}
        </span>
      )}
    </span>
  );
}
