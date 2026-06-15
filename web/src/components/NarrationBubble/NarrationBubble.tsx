import type { Narration } from '../../api';
import './NarrationBubble.css';

const EMOTION_ICONS: Record<string, string> = {
  love: '❤️', pride: '🌟', worry: '😟', neutral: '😐',
  sad: '😢', happy: '😊', respect: '🎖️', disappointment: '😞',
};

interface NarrationBubbleProps {
  narration: Narration;
  showRole?: boolean;
}

export default function NarrationBubble({ narration, showRole = true }: NarrationBubbleProps) {
  if (!narration) return null;
  const emotionIcon = EMOTION_ICONS[narration.emotion] || '';
  const isAI = narration.generated_by === 'ai' || narration.generated_by === 'mock_ai';

  return (
    <div className="narration-bubble">
      <div className="narration-quote">"</div>
      {showRole && (
        <div className="narration-info">
          <span className="narration-role">
            {narration.narrator_role} · {narration.narrator_name}
          </span>
          <span className="narration-meta">
            {narration.relationship && <span className="narration-rel">({narration.relationship})</span>}
            {emotionIcon && <span className="narration-emotion" role="img" aria-label={narration.emotion}>{emotionIcon}</span>}
          </span>
        </div>
      )}
      <p className="narration-text">{narration.text}</p>
      {isAI && <span className="narration-ai-badge">🤖 AI 生成</span>}
      <div className="narration-quote end">"</div>
    </div>
  );
}
