// (v7) RingChart — Apple Watch style concentric arcs, SVG
import { useState } from 'react';
import { DIMENSIONS } from '../../utils/constants';
import Tooltip from '../Tooltip/Tooltip';
import './RingChart.css';

interface RingData {
  key: string;
  value: number;
  color: string;
  icon: string;
  label: string;
}

interface Props {
  sVector: Record<string, number>;
  age: number;
  compact?: boolean;
  onToggle?: () => void;
}

// 5 main dims (exclude IQ, which is shown separately)
const RING_DIMS = DIMENSIONS.filter(d => !d.isStatic && d.key !== 'IQ').slice(0, 5);

const RING_CONFIG = [
  { r: 52, sw: 8 },
  { r: 42, sw: 8 },
  { r: 32, sw: 8 },
  { r: 22, sw: 8 },
  { r: 12, sw: 8 },
];

export default function RingChart({ sVector, age, compact: forceCompact, onToggle }: Props) {
  const [expanded, setExpanded] = useState(true);
  const compact = forceCompact ?? !expanded;

  const rings: RingData[] = RING_DIMS.map((d, i) => ({
    key: d.key,
    value: Math.round(sVector[d.key] || 50),
    color: d.color,
    icon: d.icon,
    label: d.label || d.key,
  }));

  const dangerKeys = rings.filter(r => r.value < 15).map(r => r.key);

  // Compact mode: 5 colored dots + age — v2: RC1 tooltip hint
  if (compact) {
    return (
      <Tooltip content="点击展开属性详情">
        <div className="ring-chart ring-compact" onClick={() => { setExpanded(true); onToggle?.(); }}
          role="button" tabIndex={0} aria-label="展开属性圆环"
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(true); onToggle?.(); } }}>
          <span className="ring-age-compact">{age.toFixed(1)}岁</span>
          {rings.map(r => (
            <span key={r.key}
              className={`ring-dot ${dangerKeys.includes(r.key) ? 'ring-dot-danger' : ''}`}
              style={{ background: r.color }}
              title={`${r.label} ${r.value}`}
            />
          ))}
        </div>
      </Tooltip>
    );
  }

  // Expanded: SVG arcs
  return (
    <div className="ring-chart ring-expanded" onClick={() => { setExpanded(false); onToggle?.(); }}
      role="button" tabIndex={0} aria-label="收缩属性圆环"
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(false); onToggle?.(); } }}>
      <svg viewBox="0 0 120 120" className="ring-svg">
        {/* Background tracks */}
        {RING_CONFIG.map((cfg, i) => (
          <circle key={`bg-${i}`} cx="60" cy="60" r={cfg.r}
            fill="none" stroke="#2a2a4a" strokeWidth={cfg.sw}
            pathLength="100"
            strokeDasharray="75 25"
            strokeDashoffset="62.5"
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
          />
        ))}
        {/* Filled arcs */}
        {rings.map((ring, i) => {
          const cfg = RING_CONFIG[i];
          const v = Math.max(1, Math.min(100, ring.value)); // clamp 1-100 so ring is always visible
          const isDanger = ring.value < 15;
          return (
            <circle key={`fill-${i}`} cx="60" cy="60" r={cfg.r}
              fill="none"
              stroke={isDanger ? '#ef5350' : ring.color}
              strokeWidth={cfg.sw}
              pathLength="100"
              strokeDasharray={`${v} ${100 - v}`}
              strokeDashoffset={100 - v / 2}
              strokeLinecap="round"
              transform="rotate(-90 60 60)"
              className={isDanger ? 'ring-danger-pulse' : ''}
              style={{ transition: 'stroke-dasharray 0.4s var(--ease-out), stroke 0.3s' }}
            />
          );
        })}
        {/* Center text: age + IQ */}
        <text x="60" y="56" textAnchor="middle" className="ring-center-age">
          {age.toFixed(1)}
        </text>
        <text x="60" y="72" textAnchor="middle" className="ring-center-label">
          岁 · IQ {Math.round(sVector.IQ || 50)}
        </text>
      </svg>
      {/* Labels */}
      <div className="ring-labels">
        {rings.map(r => (
          <span key={r.key} className={`ring-label ${dangerKeys.includes(r.key) ? 'ring-label-danger' : ''}`}
            style={{ color: r.value < 15 ? '#ef5350' : r.color }}>
            {r.icon} {r.value}
          </span>
        ))}
      </div>
    </div>
  );
}
