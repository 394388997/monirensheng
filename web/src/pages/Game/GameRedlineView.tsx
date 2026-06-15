// (v7+v2) Game sub-view: redline crisis + v2 说明段落/按钮文案 + 感官底座注册
import { useState, useEffect } from 'react';
import type { EventDefinition } from '../../api';
import EventCard from '../../components/EventCard/EventCard';
import ForeseeModal from '../../components/ForeseeModal/ForeseeModal';
import { useSensoryTrack } from '../../sensory/perception/ComponentTracker';

interface Props {
  redlineEvent: EventDefinition;
  showForesee: boolean;
  gameId: string;
  gs: Record<string, unknown>;
  onSelectRedline: () => void;
  onConfirmRedline: (ev: EventDefinition, eff: number) => Promise<void>;
  onCancelForesee: () => void;
}

export default function GameRedlineView({
  redlineEvent,
  showForesee,
  gameId,
  onSelectRedline,
  onConfirmRedline,
  onCancelForesee,
}: Props) {
  useSensoryTrack('GameRedlineView'); // 感官底座：组件挂载触发红线动画
  const [animStep, setAnimStep] = useState(0);

  useEffect(() => {
    setAnimStep(0);
    const t1 = setTimeout(() => setAnimStep(1), 100);
    const t2 = setTimeout(() => setAnimStep(2), 400);
    const t3 = setTimeout(() => setAnimStep(3), 800);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [redlineEvent.event_id]);

  return (
    <>
      <div className={`redline-overlay ${animStep >= 1 ? 'active' : ''}`} />

      <div className="redline-area">
        <div className={`redline-banner ${animStep >= 1 ? 'animate-slide-up' : ''}`} style={{ opacity: animStep >= 1 ? 1 : 0 }}>
          <span>🚨 命运危机降临</span>
        </div>

        {/* v2: R1 危机说明段落 */}
        <div className={`redline-explanation ${animStep >= 1 ? 'animate-fade-in' : ''}`}
          style={{ opacity: animStep >= 1 ? 1 : 0, transition: 'opacity 0.5s' }}>
          这是你人生中的关键时刻，无法回避。无论成败，都将深刻影响你的未来。
        </div>

        <div className={`redline-card-wrapper ${animStep >= 2 ? 'animate-bounce-in' : ''}`}
          style={{ opacity: animStep >= 2 ? 1 : 0 }}>
          <div className="redline-glow">
            <EventCard event={redlineEvent} onSelect={onSelectRedline} />
          </div>
        </div>

        {/* v2: R2 按钮文案调整 */}
        <div style={{ textAlign: 'center', marginTop: 16, opacity: animStep >= 3 ? 1 : 0, transition: 'opacity 0.3s' }}>
          <button className="btn btn-primary redline-fate-btn interactive"
            onClick={onSelectRedline}>
            ⚡ 面对命运 →
          </button>
          <span className="text-muted" style={{ fontSize: 11, display: 'block', marginTop: 6 }}>
            无法逃避，必须面对
          </span>
          {/* v2: R3 后果预告 */}
          <span className="text-muted" style={{ fontSize: 10, display: 'block', marginTop: 4 }}>
            成功可获得双倍收益，失败则损失加倍
          </span>
        </div>

        <ForeseeModal
          visible={showForesee}
          event={redlineEvent}
          gameId={gameId}
          title="红线处置"
          onConfirm={onConfirmRedline}
          onCancel={onCancelForesee}
        />
      </div>
    </>
  );
}
