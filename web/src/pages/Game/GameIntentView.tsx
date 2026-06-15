// (v6+v2) Game sub-view: intent card grid (main line + side line) + Tooltip
import { INTENT_LIST } from '../../utils/constants';
import Tooltip from '../../components/Tooltip/Tooltip';

interface IntentItem { key: string; value: string; icon: string; label: string; desc: string; }

interface Props {
  selectedIntent: string;
  onSelectIntent: (item: IntentItem) => void;
  hasCareer?: boolean;
}

const TOOLTIPS: Record<string, string> = {
  CAREER: '触发事业/财富类事件，推进职业线',
  PROMOTION: '触发晋升事件，需要已有职业',
  FAMILY: '触发家庭/情感类事件，降低家庭计时器',
  SELF: '触发自我提升类事件，发展个人兴趣',
  RANDOM: '随机触发各类事件，体验未知人生',
};

export default function GameIntentView({ selectedIntent, onSelectIntent, hasCareer }: Props) {
  return (
    <div className="intent-area">
      {/* 操作指引 — 紧凑一行 */}
      <div className="intent-guidance">
        🎯 选择人生重心<span className="intent-guidance-sub"> · 每次选择推进剧情，影响命运轨迹</span>
      </div>

      <div className="intent-section-label main-label">📌 主线 · 决定人生大方向</div>
      <div className="intent-row main-line">
        {[INTENT_LIST[0], INTENT_LIST[4]].map((item) => {
          const isPromoBlocked = item.key === 'PROMOTION' && hasCareer === false;
          return (
            <Tooltip key={item.key} content={isPromoBlocked ? '需要先有职业才能选择' : TOOLTIPS[item.key] || ''}>
              <div
                className={`card interactive intent-card main-intent ${selectedIntent === item.value ? 'intent-selected' : ''} ${isPromoBlocked ? 'intent-disabled' : ''}`}
                onClick={() => !isPromoBlocked && onSelectIntent(item)}
                role="button" tabIndex={isPromoBlocked ? -1 : 0}
                onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !isPromoBlocked) { e.preventDefault(); onSelectIntent(item); } }}
              >
                <span className="intent-icon" aria-hidden="true">{item.icon}</span>
                <span className="intent-label">{item.label}</span>
                <span className="intent-desc">{item.desc}</span>
              </div>
            </Tooltip>
          );
        })}
      </div>

      <div className="intent-section-label side-label" style={{ marginTop: 10 }}>
        🌿 副线 · 生活中的调剂
      </div>
      <div className="intent-row side-line">
        {INTENT_LIST.slice(1, 4).map((item) => (
          <Tooltip key={item.key} content={TOOLTIPS[item.key] || ''}>
            <div
              className={`card interactive intent-card side-intent ${selectedIntent === item.value ? 'intent-selected' : ''}`}
              onClick={() => onSelectIntent(item)}
              role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectIntent(item); } }}
            >
              <span className="intent-icon" aria-hidden="true">{item.icon}</span>
              <span className="intent-label">{item.label}</span>
              <span className="intent-desc">{item.desc}</span>
            </div>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
