// 通用折叠面板 — 所有页面共用
// Props: title, defaultExpanded=false, compactPreview (折叠时显示的一行预览)
import { useState, type ReactNode } from 'react';
import './CollapsibleSection.css';

interface Props {
  title: string;
  defaultExpanded?: boolean;
  children: ReactNode;
  compactPreview?: ReactNode;
  onToggle?: (expanded: boolean) => void;
}

export default function CollapsibleSection({
  title,
  defaultExpanded = false,
  children,
  compactPreview,
  onToggle,
}: Props) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const handleToggle = () => {
    const next = !expanded;
    setExpanded(next);
    onToggle?.(next);
  };

  return (
    <div className="collapsible-section">
      <div
        className="collapsible-header"
        onClick={handleToggle}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleToggle();
          }
        }}
      >
        <span className="collapsible-title">{title}</span>
        <span className="collapsible-arrow">
          {expanded ? '▾' : '▸'}
        </span>
      </div>
      {expanded ? children : compactPreview}
    </div>
  );
}
