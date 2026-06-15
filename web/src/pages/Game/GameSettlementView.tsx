// (v6+v2) Game sub-view: settlement animation + v2 手动继续/暴击说明/加大按钮
import type { StepExecuteResponse } from '../../api';
import NarrationBubble from '../../components/NarrationBubble/NarrationBubble';
import NarrationPeek from '../../components/NarrationPeek/NarrationPeek';

interface Props {
  settlementResult: StepExecuteResponse;
  settlementAnimStep: number;
  showMicroEvent: boolean;
  autoCountdown: number;
  autoPaused: boolean;
  recordAgeText: string;
  recordEffortText: string;
  onContinue: () => void;
  onTogglePause: () => void;
  onSkip: () => void;
  onDismissMicroEvent: () => void;
}

export default function GameSettlementView({
  settlementResult,
  settlementAnimStep,
  showMicroEvent,
  autoCountdown,
  autoPaused,
  recordAgeText,
  recordEffortText,
  onContinue,
  onTogglePause,
  onSkip,
  onDismissMicroEvent,
}: Props) {
  const critLabel = (tier: string, mult: number) => {
    if (tier === 'perfect') return `⚡ 完美暴击！属性变化 ×${mult} 倍！`;
    if (tier === 'major') return `✨ 大暴击！属性变化 ×${mult} 倍！`;
    return `💫 暴击！属性变化 ×${mult} 倍！`;
  };

  return (
    <div className="settlement-area">
      <div className="settlement-result animate-bounce-in">
        <p className={`result-text ${settlementResult.settlement?.success ? 'color-green' : 'color-red'}`}>
          {settlementResult.settlement?.success ? '✅ 成功！' : '❌ 失败'}
        </p>
        {/* Crit flash overlay */}
        {settlementResult.crit_tier === 'perfect' && (
          <div className="screen-flash-white" style={{ position: 'fixed', inset: 0, zIndex: 9999, pointerEvents: 'none' }} />
        )}
        {/* v2: ST3 暴击说明优化 */}
        {settlementResult.crit_tier && settlementResult.crit_tier !== 'none' && (
          <div style={{
            textAlign: 'center', padding: '12px 20px', borderRadius: 8, margin: '8px 0',
            background: settlementResult.crit_tier === 'perfect' ? 'rgba(233,69,96,.25)' : settlementResult.crit_tier === 'major' ? 'rgba(255,167,38,.2)' : 'rgba(255,213,79,.15)',
            color: settlementResult.crit_tier === 'perfect' ? '#e94560' : settlementResult.crit_tier === 'major' ? '#ffa726' : '#ffd54f',
            fontSize: settlementResult.crit_tier === 'perfect' ? '1.3rem' : '1.1rem', fontWeight: 'bold',
            animation: settlementResult.crit_tier === 'perfect' ? 'shake .3s' : 'pulse .5s',
          }}>
            {critLabel(settlementResult.crit_tier, settlementResult.crit_multiplier || 2)}
          </div>
        )}
        {settlementResult.parent_intervened && (
          <div style={{
            textAlign: 'center', padding: '10px 16px', borderRadius: 8, margin: '8px 0',
            background: 'rgba(79,195,247,.15)', border: '1px solid rgba(79,195,247,.3)',
            color: '#4fc3f7', fontSize: 13, fontWeight: 600,
          }}>
            👨‍👩‍👧 父母及时介入，帮你挽回了一次危机
          </div>
        )}
        <p className="result-name">{settlementResult.settlement?.event_name}</p>
      </div>

      {settlementAnimStep >= 1 && (
        <div className="settlement-deltas animate-slide-up">
          <p className="delta-text">{settlementResult.settlement?.delta_summary}</p>
          {/* (v6) 学历加成提示 */}
          {settlementResult.education_bonus && (
            <p style={{fontSize:12,color:'#ba68c8',marginTop:4,textAlign:'center'}}>
              🎓 学历加成生效 · 每维度 +{settlementResult.education_bonus.amount}
            </p>
          )}
        </div>
      )}

      {settlementAnimStep >= 2 && (
        <div className="card record-card animate-slide-up">
          <div className={`record-header ${settlementResult.settlement?.success ? 'border-green' : 'border-red'}`}>
            <span className="record-age">📅 {recordAgeText}岁</span>
            <span className="record-effort">投入 {recordEffortText}</span>
            <span className={`record-status ${settlementResult.settlement?.success ? 'color-green' : 'color-red'}`}>
              [{settlementResult.settlement?.success ? '成功' : '失败'}]
            </span>
          </div>
          <span className="record-summary">{settlementResult.settlement?.delta_summary}</span>
        </div>
      )}

      {/* v2: ST4 微事件不自动消失 — 增加关闭按钮 */}
      {showMicroEvent && settlementResult.micro_event && (
        <div className="card micro-card animate-slide-up">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <span className="micro-icon">🍜</span>
            <span className="micro-title">平淡的一天</span>
            <button
              className="btn btn-sm btn-ghost interactive"
              style={{ padding: '2px 8px', fontSize: 12, marginLeft: 'auto' }}
              onClick={onDismissMicroEvent}
              aria-label="关闭"
            >
              ✕
            </button>
          </div>
          <span className="micro-delta">{settlementResult.micro_event.delta_summary}</span>
        </div>
      )}

      {settlementAnimStep >= 3 && settlementResult.narrations?.map((n, i) => (
        <NarrationBubble key={i} narration={n} />
      ))}

      <NarrationPeek
        narrations={settlementResult.narrations || []}
        visible={settlementAnimStep >= 3}
      />

      {/* v2: ST1 默认手动继续，自动改为可选项 */}
      {settlementAnimStep >= 3 && (
        <div className="continue-area">
          <button className="btn btn-primary interactive" style={{ width: '100%', padding: '14px 24px', fontSize: 16 }} onClick={onContinue}>
            继续下一步 →
          </button>
          {/* v2: ST2 自动倒计时改为右上角小开关 */}
          {autoCountdown > 0 && (
            <div className="auto-countdown-bar">
              <button
                className="btn btn-sm btn-ghost interactive"
                style={{ padding: '6px 14px', fontSize: 13 }}
                onClick={onTogglePause}
                aria-label={autoPaused ? '恢复倒计时' : '暂停倒计时'}
              >
                {autoPaused ? '▶ 继续' : '⏸ 暂停'}
              </button>
              <span className="text-muted" style={{ fontSize: 12 }}>
                {autoPaused ? '已暂停' : `自动继续 ${autoCountdown}s`}
              </span>
              <button
                className="btn btn-sm btn-ghost interactive"
                style={{ padding: '6px 14px', fontSize: 13 }}
                onClick={onSkip}
              >
                跳过 ⏭
              </button>
            </div>
          )}
          {autoPaused && autoCountdown > 0 && (
            <span className="text-muted" style={{ fontSize: 11, display: 'block', textAlign: 'center', marginTop: 4 }}>
              已暂停自动跳转
            </span>
          )}
        </div>
      )}
    </div>
  );
}
