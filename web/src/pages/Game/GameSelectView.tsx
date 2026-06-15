// (v6+v2) Game sub-view: event candidate list + v2 空状态分类
import type { EventDefinition } from '../../api';
import EventCard from '../../components/EventCard/EventCard';

interface Props {
  candidates: EventDefinition[];
  onSelectEvent: (event: EventDefinition) => void;
  onBack: () => void;
  intentLabel?: string;
}

export default function GameSelectView({ candidates, onSelectEvent, onBack, intentLabel }: Props) {
  return (
    <div className="select-area">
      <div className="select-header">
        <span className="section-label">选择你要面对的事件</span>
        <button className="btn btn-ghost interactive" style={{ padding: '8px 16px', fontSize: 13 }}
          onClick={onBack}>
          ← 返回
        </button>
      </div>
      {candidates.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📭</span>
          <span className="empty-text">
            {intentLabel
              ? `"${intentLabel}"方向暂无更多新事件`
              : '暂无事件'}
          </span>
          <span className="empty-sub">
            该方向所有事件你都已历过，请返回选择其他人生方向
          </span>
          <button className="btn btn-secondary interactive" style={{ marginTop: 12 }} onClick={onBack}>
            ← 重新选择意图
          </button>
        </div>
      ) : (
        candidates.map((ev, i) => (
          <EventCard key={`${ev.event_id}_${i}`} event={ev} onSelect={onSelectEvent} />
        ))
      )}
    </div>
  );
}
