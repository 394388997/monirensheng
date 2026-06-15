import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './Splash.css';

export default function Splash() {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [countdown, setCountdown] = useState(2);
  const startRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const goHome = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    navigate('/', { replace: true });
  };

  useEffect(() => {
    timerRef.current = setInterval(() => {
      const elapsed = (Date.now() - startRef.current) / 1000;
      const remaining = Math.max(0, 2 - elapsed);
      const pct = Math.min(100, (elapsed / 2) * 100);
      setProgress(pct);
      setCountdown(Math.ceil(remaining));
      if (elapsed >= 2) goHome();
    }, 100);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="splash-page" onClick={goHome} role="button" tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goHome(); } }}>
      <div className="splash-content animate-fade-in">
        <div className="logo-area">
          <span className="logo-icon" role="img" aria-label="模拟人生">🌊</span>
          <span className="logo-title">模拟人生</span>
          <span className="logo-subtitle">Destiny Engine</span>
        </div>
        <div className="slogan">
          <span className="slogan-text">── 你的人生，你来选择 ──</span>
        </div>
        <div className="loading-area">
          <div className="loading-bar">
            <div className="loading-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div className="hint">
          <span className="hint-text">
            {countdown > 0 ? `${countdown}秒后自动进入` : '点击任意位置进入'}
          </span>
        </div>
      </div>
    </div>
  );
}
