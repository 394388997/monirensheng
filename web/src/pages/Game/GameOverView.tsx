// (v6+v2) Game sub-view: game over + v2 返回首页/统计预览/原因人性化 + 感官底座注册
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../stores/gameStore';
import { useSensoryTrack } from '../../sensory/perception/ComponentTracker';

interface Props {
  gameOverReason: string;
  lifeStats?: {
    age?: number;
    eventCount?: number;
    careerName?: string;
  };
}

const REASON_MAP: Record<string, string> = {
  natural: '自然终老',
  'W depleted': '财富耗尽，穷困潦倒',
  'I depleted': '众叛亲离，孤独终老',
};

function humanizeReason(raw: string): string {
  if (REASON_MAP[raw]) return REASON_MAP[raw];
  if (raw === 'natural') return '自然终老';
  // Try partial match
  for (const [key, label] of Object.entries(REASON_MAP)) {
    if (raw.includes(key)) return label;
  }
  return raw || '命运无常';
}

export default function GameOverView({ gameOverReason, lifeStats }: Props) {
  useSensoryTrack('GameOverView'); // 感官底座：组件挂载触发终末动画
  const navigate = useNavigate();
  const { gameState } = useGameStore();
  const gs = (gameState as Record<string, unknown>) || {};

  const age = lifeStats?.age ?? (gs.age as number) ?? 0;
  const eventCount = lifeStats?.eventCount ?? (gs.step_number as number) ?? 0;
  const careerName = lifeStats?.careerName ?? '未知';

  return (
    <div className="page game-page">
      <div className="card gameover-card">
        <span className="gameover-icon">🌅</span>
        <span className="gameover-title">人生终章</span>
        <span className="gameover-reason">{humanizeReason(gameOverReason)}</span>

        {/* v2: O2 一生统计预览 */}
        <div className="gameover-stats">
          <div className="gameover-stat-row">
            <span>🎂 终年</span>
            <span className="gameover-stat-value">{typeof age === 'number' ? age.toFixed(1) : age} 岁</span>
          </div>
          <div className="gameover-stat-row">
            <span>📋 经历事件</span>
            <span className="gameover-stat-value">{eventCount} 个</span>
          </div>
          <div className="gameover-stat-row">
            <span>💼 最终职业</span>
            <span className="gameover-stat-value">{careerName}</span>
          </div>
        </div>

        <div className="gameover-actions">
          <button className="btn btn-primary interactive" style={{ width: '100%' }}
            onClick={() => navigate('/ending')}>
            📖 查看结局
          </button>
          <div className="gameover-secondary">
            <button className="btn btn-ghost interactive" style={{ width: '100%' }}
              onClick={() => navigate('/')}>
              🏠 返回首页
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
