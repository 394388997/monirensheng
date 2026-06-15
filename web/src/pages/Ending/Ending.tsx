import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEnding, type EndingResponse } from '../../api';
import { useGameStore } from '../../stores/gameStore';
import StatPanel from '../../components/StatPanel/StatPanel';
import NarrationBubble from '../../components/NarrationBubble/NarrationBubble';
import './Ending.css';

export default function Ending() {
  const navigate = useNavigate();
  const { gameId, clearCurrentGame } = useGameStore();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<EndingResponse | null>(null);
  const [lockStep, setLockStep] = useState(-1);
  const [readNotifications, setReadNotifications] = useState<Set<number>>(new Set());
  // v2: E1 跳过锁屏
  const [skipLock, setSkipLock] = useState(false);

  const narrations = data?.narrations || [];
  const hasLockScreen = narrations.length > 0 && lockStep <= narrations.length && !skipLock;

  useEffect(() => {
    if (!gameId) { setLoading(false); return; }
    getEnding(gameId)
      .then(d => { setData(d); return d; })
      .then(d => {
        if (d?.narrations?.length) {
          const timer = setTimeout(() => setLockStep(0), 600);
          return () => clearTimeout(timer);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [gameId]);

  useEffect(() => {
    if (lockStep < 0 || lockStep >= narrations.length) return;
    const timer = setTimeout(() => {
      setLockStep(s => s + 1);
    }, 1500);
    return () => clearTimeout(timer);
  }, [lockStep, narrations.length]);

  const handleReadNotification = (idx: number) => {
    setReadNotifications(prev => { const n = new Set(prev); n.add(idx); return n; });
    if (idx >= narrations.length - 1) {
      setTimeout(() => setLockStep(narrations.length + 1), 600);
    }
  };

  const finalAgeText = data?.final_age ? data.final_age.toFixed(1) : '--';

  if (loading) {
    return (
      <div className="page ending-page">
        <div className="loading-area">
          <span className="loading-icon">🌅</span>
          <span className="loading-text">AI正在为你书写人生总结...</span>
          {/* v2: E2 进度提示 */}
          <span className="loading-hint">预计需要 10-15 秒</span>
          {[80, 70, 60, 50].map((w, i) => (
            <div key={i} className="skeleton" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="page ending-page">
        <div className="empty-state">
          <span className="empty-icon">📜</span>
          <span className="empty-text">没有结局数据</span>
          <button className="btn btn-secondary interactive" onClick={() => navigate('/')}>返回首页</button>
        </div>
      </div>
    );
  }

  // (v7+v2) Lock screen notification sequence
  if (hasLockScreen) {
    const brightness = lockStep > 0 ? Math.min(1, lockStep / narrations.length * 0.6) : 0;
    return (
      <div className="ending-lockscreen" style={{ background: `rgba(0,0,0,${1 - brightness})` }}>
        <div className="lockscreen-center">
          <span className="lockscreen-title">别人眼中的你</span>
        </div>
        {/* v2: E1 跳过按钮 */}
        <button
          className="lockscreen-skip"
          onClick={() => { setSkipLock(true); setLockStep(narrations.length + 1); }}
        >
          跳过 →
        </button>
        <div className="lockscreen-notifications">
          {narrations.map((n, i) => {
            const isVisible = i <= lockStep;
            const isRead = readNotifications.has(i);
            return (
              <div key={i}
                className={`lockscreen-notif ${isVisible ? 'notif-visible' : ''} ${isRead ? 'notif-read' : ''}`}
                style={{ animationDelay: `${i * 0.15}s` }}
                onClick={() => handleReadNotification(i)}
                role="button" tabIndex={isVisible ? 0 : -1}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleReadNotification(i); } }}
              >
                <div className="notif-header">
                  <span className="notif-icon">📱</span>
                  <span className="notif-sender">{n.narrator_role} {n.narrator_name}</span>
                  <span className="notif-time">刚刚</span>
                </div>
                {isRead ? (
                  <div className="notif-body animate-slide-up">
                    <p className="notif-text">"{n.text}"</p>
                    <span className="notif-emotion">{n.emotion === 'love' ? '❤️' : n.emotion === 'pride' ? '🌟' : n.emotion === 'sad' ? '😢' : '💬'}</span>
                  </div>
                ) : (
                  <span className="notif-preview">发来一条消息</span>
                )}
              </div>
            );
          })}
        </div>
        {lockStep >= narrations.length && readNotifications.size >= narrations.length && (
          <button className="btn btn-primary lockscreen-done animate-fade-in"
            onClick={() => setLockStep(narrations.length + 1)}>
            查看人生总结 →
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="page page-enter ending-page">
      <div className="ending-header">
        <span className="ending-icon">🌅</span>
        <span className="ending-title">人生终章</span>
      </div>

      <div className="card basic-info">
        <p className="character-name">{data.character_name} · 享年 {finalAgeText}岁</p>
        <StatPanel
          name={data.character_name}
          age={data.final_age || 0}
          sVector={data.final_state as {W:number,S_val:number,T:number,E:number,I:number}}
          tags={data.final_tags}
          showExtra={false}
        />
        <div className="info-meta">
          <span className="meta-item">标签：{data.final_tags?.length ? data.final_tags.join(' · ') : '无'}</span>
          <span className="meta-item">经历：{data.event_count} 个事件</span>
          <span className="meta-item">Seed: {data.seed}</span>
        </div>
      </div>

      <div className="card summary-card">
        <span className="summary-title">📖 人生总结</span>
        <p className="summary-text">{data.life_summary}</p>
      </div>

      {data.narrations?.length > 0 && (
        <div className="narrations-section">
          <span className="section-title">📸 别人眼中的你</span>
          {data.narrations.map((n, i) => (
            <NarrationBubble key={i} narration={n} showRole />
          ))}
        </div>
      )}

      <div className="ending-actions">
        <button className="btn btn-primary interactive" onClick={() => {
          const shareText = `${data.character_name}的人生 · ${finalAgeText}岁\n${data.life_summary?.slice(0, 50)}...`;
          if (navigator.share) {
            navigator.share({ title: '模拟人生', text: shareText }).catch(() => {});
          } else {
            navigator.clipboard?.writeText(shareText);
            useGameStore.getState().showToast('故事已复制到剪贴板', 'success');
          }
        }}>
          📤 分享我的故事
        </button>
        <button className="btn btn-secondary interactive" onClick={() => {
          clearCurrentGame();
          navigate('/init');
        }}>
          🔄 重走人生
        </button>
        <button className="btn btn-secondary interactive" onClick={() => navigate('/replay')}>
          📜 查看回忆
        </button>
        <button className="btn btn-ghost interactive" onClick={() => navigate('/')}>
          🏠 返回首页
        </button>
      </div>
    </div>
  );
}
