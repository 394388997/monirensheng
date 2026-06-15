import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { listSaves, type SaveItem } from '../../api';
import { useGameStore } from '../../stores/gameStore';
import Modal from '../../components/Modal/Modal';
import Tooltip from '../../components/Tooltip/Tooltip';
import './Home.css';

const WELCOME_DISMISSED_KEY = 'moni_welcome_dismissed';

export default function Home() {
  const navigate = useNavigate();
  const { setCurrentGame } = useGameStore();
  const [saves, setSaves] = useState<SaveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAbout, setShowAbout] = useState(false);
  const [showSavesList, setShowSavesList] = useState(false);
  const [showWelcome, setShowWelcome] = useState(
    () => !localStorage.getItem(WELCOME_DISMISSED_KEY),
  );

  const loadSaves = async () => {
    setLoading(true);
    const result = await listSaves(10);
    setSaves(
      result.saves.map((s) => ({
        ...s,
        ageDisplay: s.age ? s.age.toFixed(1) : '18.0',
      })) as (SaveItem & { ageDisplay: string })[],
    );
    setLoading(false);
  };

  useEffect(() => { loadSaves(); }, []);

  const dismissWelcome = () => {
    setShowWelcome(false);
    localStorage.setItem(WELCOME_DISMISSED_KEY, '1');
  };

  const recentSave: (SaveItem & { ageDisplay?: string }) | null =
    saves.length > 0 ? saves[0] : null;

  const onContinue = () => {
    if (!recentSave) return;
    setCurrentGame(recentSave.game_id, null);
    navigate('/game');
  };

  const onSelectSave = (save: SaveItem) => {
    setCurrentGame(save.game_id, null);
    setShowSavesList(false);
    navigate('/game');
  };

  const bgLabel = (key: string) =>
    ({ wealthy: '富裕家庭', middle: '中产家庭', working: '工薪家庭', rural: '农村家庭', hard: '困境家庭' }[key] || key);

  return (
    <div className="page page-enter home-page">
      {/* 右上角关于按钮 */}
      <Tooltip content="游戏说明">
        <button
          className="about-btn-top"
          onClick={() => setShowAbout(true)}
          aria-label="关于"
        >
          ℹ️
        </button>
      </Tooltip>

      {/* 欢迎横幅 — 最顶部，新用户第一时间看到指引 */}
      {showWelcome && (
        <div className="welcome-banner animate-slide-up">
          <div className="welcome-banner-content">
            <span className="welcome-emoji">🎮</span>
            <div>
              <div className="welcome-title">欢迎来到模拟人生</div>
              <div className="welcome-desc">从18岁高考开始，每个选择决定你的一生</div>
            </div>
          </div>
          <button className="welcome-dismiss" onClick={dismissWelcome} aria-label="关闭">✕</button>
        </div>
      )}

      {loading ? (
        <div className="card">
          <div className="skeleton" style={{ width: '60%' }} />
          <div className="skeleton" style={{ width: '80%' }} />
          <div className="skeleton" style={{ width: '40%' }} />
          <div className="skeleton-loading-text text-muted text-sm text-center" style={{ marginTop: 8 }}>
            正在检查存档...
          </div>
        </div>
      ) : (
        <>
          {/* 开始新游戏 — 视觉突出 card-highlight */}
          <div
            className={`card interactive menu-card card-highlight ${showWelcome ? 'attention-pulse' : ''}`}
            onClick={() => navigate('/init')}
            role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/init'); } }}
          >
            <div className="menu-icon" aria-hidden="true">📜</div>
            <div className="menu-text">
              <span className="menu-title">开始新游戏</span>
              <span className="menu-desc">从18岁高考开始你的故事</span>
            </div>
            <span className="arrow" aria-hidden="true">→</span>
          </div>

          {/* 继续游戏 / 无存档占位 */}
          {recentSave ? (
            <div
              className="card interactive menu-card"
              onClick={onContinue}
              role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onContinue(); } }}
            >
              <div className="menu-icon" aria-hidden="true">▶</div>
              <div className="menu-text">
                <span className="menu-title">继续游戏</span>
                <span className="menu-desc">
                  {(recentSave as Record<string, unknown>).character_name || '无名氏'} · {(recentSave as Record<string, string>).ageDisplay || '18.0'}岁 · 进行中
                </span>
              </div>
            </div>
          ) : (
            <div
              className="card interactive menu-card menu-card-empty"
              onClick={() => navigate('/init')}
              role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/init'); } }}
            >
              <div className="menu-icon" aria-hidden="true">📭</div>
              <div className="menu-text">
                <span className="menu-title">还没有存档记录</span>
                <span className="menu-desc">开始你的第一次人生 →</span>
              </div>
            </div>
          )}

          {/* 存档列表 — 默认折叠 */}
          {saves.length > 1 && (
            <div
              className="card interactive menu-card"
              onClick={() => setShowSavesList(!showSavesList)}
              role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowSavesList(!showSavesList); } }}
            >
              <div className="menu-icon" aria-hidden="true">📋</div>
              <div className="menu-text">
                <span className="menu-title">存档列表</span>
                <span className="menu-desc">{saves.length}个存档</span>
              </div>
              <span className="arrow" aria-hidden="true">{showSavesList ? '▲' : '▼'}</span>
            </div>
          )}

          {showSavesList && (
            <div className="saves-list animate-slide-up">
              {saves.map((s) => (
                <div
                  key={s.game_id}
                  className="card interactive save-item"
                  onClick={() => onSelectSave(s)}
                  role="button" tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectSave(s); } }}
                >
                  <span className="save-name">👤 {s.character_name || '无名氏'}</span>
                  <span className="save-age">{(s as Record<string, string>).ageDisplay || '18.0'}岁</span>
                  <span className="save-bg">{bgLabel((s as Record<string, string>).background || '')}</span>
                  <span className="save-time text-sm text-muted">{s.updated_at || ''}</span>
                </div>
              ))}
            </div>
          )}

          {/* 关于链接 — 次要入口 */}
          <div
            className="about-link interactive"
            onClick={() => setShowAbout(true)}
            role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShowAbout(true); } }}
          >
            <span className="text-muted">ℹ️ 关于</span>
          </div>
        </>
      )}

      {/* Logo 缩小移至底部品牌装饰 */}
      <div className="brand-footer">
        <span className="brand-icon" role="img" aria-label="模拟人生">🌊</span>
        <span className="brand-title">模拟人生</span>
        <span className="brand-slogan">你的人生，你来选择</span>
      </div>

      <Modal visible={showAbout} title="关于 模拟人生" onClose={() => setShowAbout(false)}>
        <p className="about-line">🌊 命运引擎 v4.0.0</p>
        <p className="about-line text-muted">你的人生，你来选择</p>
        <hr className="about-divider" />
        <p className="about-line text-sm text-muted">从18岁高考开始，每步约0.4年</p>
        <p className="about-line text-sm text-muted">选择人生重心，面对命运挑战</p>
        <p className="about-line text-sm text-muted">40-100步后，AI为你书写人生总结</p>
        <hr className="about-divider" />
        <p className="about-line text-sm text-muted">已加载 22 个职业路径</p>
        <p className="about-line text-sm text-muted">含家庭、社会资产、黑天鹅事件</p>
      </Modal>
    </div>
  );
}
