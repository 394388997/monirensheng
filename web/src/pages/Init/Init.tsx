// (v7) Init — 3步引导式：选背景 → 调属性 → 起名字
import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createGame } from '../../api';
import { useGameStore } from '../../stores/gameStore';
import { ALL_DIM_KEYS, DIM_LABELS, DIM_ICONS, PRESETS, STAGE_NAMES, stageIdx, randomName } from '../../utils/constants';
import CollapsibleSection from '../../components/CollapsibleSection/CollapsibleSection';
import Tooltip from '../../components/Tooltip/Tooltip';
import './Init.css';

const DIM_TOOLTIPS: Record<string, string> = {
  IQ: '智力水平，影响高考成绩和学术类事件成功率',
  W: '财富：影响住房、车辆、消费能力',
  S_val: '社会地位：影响社交圈、人脉、家庭关系',
  T: '时间资源：影响可投入的时间精力',
  E: '情感：影响情感关系质量、心理韧性',
  I: '认同感：影响他人对你的认同度、职业声誉',
};

const BG_LABELS: Record<string, string> = {
  wealthy: '富裕家庭', middle: '中产家庭', working: '工薪家庭',
  rural: '农村家庭', hard: '困境家庭',
};

type InitStep = 'bg' | 'sliders' | 'name';

export default function Init() {
  const navigate = useNavigate();
  const { setCurrentGame } = useGameStore();
  const [step, setStep] = useState<InitStep>('bg');
  const [name, setName] = useState(randomName());
  const [sliders, setSliders] = useState<Record<string, number>>(() => {
    const s: Record<string, number> = {};
    ALL_DIM_KEYS.forEach((d) => (s[d] = 50));
    return s;
  });
  const [selPreset, setSelPreset] = useState('middle');
  const [selBg, setSelBg] = useState('middle');
  const [nameError, setNameError] = useState<string | null>(null);
  const [flashDims, setFlashDims] = useState<Set<string>>(new Set());
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 初始化默认预设
  useEffect(() => {
    setSliders({ ...PRESETS['middle'] });
    setSelPreset('middle');
    setSelBg('middle');
  }, []);

  const drawRadar = () => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const size = 200;
    c.width = size * dpr;
    c.height = size * dpr;
    c.style.width = size + 'px';
    c.style.height = size + 'px';
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const cx = 100, cy = 100, r = 70, n = ALL_DIM_KEYS.length;
    ctx.clearRect(0, 0, size, size);
    for (let i = 1; i <= 5; i++) {
      ctx.beginPath();
      for (let j = 0; j < n; j++) {
        const a = (Math.PI * 2 * j) / n - Math.PI / 2,
          x = cx + ((r * i) / 5) * Math.cos(a),
          y = cy + ((r * i) / 5) * Math.sin(a);
        j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = '#2a2a4a';
      ctx.stroke();
    }
    for (let j = 0; j < n; j++) {
      const a = (Math.PI * 2 * j) / n - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      ctx.strokeStyle = '#2a2a4a';
      ctx.stroke();
    }
    ctx.save();
    ctx.shadowColor = 'rgba(233,69,96,.4)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let j = 0; j < n; j++) {
      const d = ALL_DIM_KEYS[j],
        v = (sliders[d] || 50) / 100,
        rr = v * r,
        a = (Math.PI * 2 * j) / n - Math.PI / 2,
        x = cx + rr * Math.cos(a),
        y = cy + rr * Math.sin(a);
      j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(233,69,96,.25)';
    ctx.fill();
    ctx.strokeStyle = '#e94560';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    for (let j = 0; j < n; j++) {
      const d = ALL_DIM_KEYS[j],
        v = (sliders[d] || 50) / 100,
        rr = v * r,
        a = (Math.PI * 2 * j) / n - Math.PI / 2,
        x = cx + rr * Math.cos(a),
        y = cy + rr * Math.sin(a);
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#e94560';
      ctx.fill();
      const lx = cx + (r + 12) * Math.cos(a),
        ly = cy + (r + 12) * Math.sin(a);
      ctx.fillStyle = '#e0e0e0';
      ctx.font = '9px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(DIM_ICONS[d], lx, ly);
    }
  };

  useEffect(() => {
    drawRadar();
  }, [sliders]);

  const onSlider = (dim: string, val: string) => {
    const v = parseInt(val);
    setSliders((s) => ({ ...s, [dim]: v }));
    setSelPreset('');
    setFlashDims((prev) => new Set(prev).add(dim));
    setTimeout(() => setFlashDims((prev) => {
      const next = new Set(prev);
      next.delete(dim);
      return next;
    }), 300);
  };

  const onPreset = (k: string) => {
    setSliders({ ...PRESETS[k] });
    setSelPreset(k);
    setSelBg(k);
  };
  const onRandom = () => {
    const s: Record<string, number> = {};
    ALL_DIM_KEYS.forEach((d) => (s[d] = 10 + Math.floor(Math.random() * 81)));
    setSliders(s);
    setSelPreset('');
  };

  const insight = () => {
    const s = sliders;
    const dimKeys = ['W', 'S_val', 'T', 'E', 'I'];
    let maxDim = 'W', minDim = 'W';
    let maxV = 0, minV = 100;
    dimKeys.forEach((d) => {
      if (s[d] > maxV) { maxV = s[d]; maxDim = d; }
      if (s[d] < minV) { minV = s[d]; minDim = d; }
    });

    if (s.IQ > 70 && s.W < 30) return { text: '高智商低起点型：凭才智白手起家', theme: 'scholar' };
    if (s.IQ > 70 && s.W > 60) return { text: '天之骄子型：高智商+好出身', theme: 'wealthy' };
    if (s.T > 70 && s.E > 70) return { text: '生活平衡型：时间情感双丰收', theme: 'default' };
    if (s.W < 20) return { text: '极限挑战型：赤贫开局', theme: 'worker' };
    if (maxV === s.W) return { text: '财富导向型：追求物质成功', theme: 'wealthy' };
    if (maxV === s.E) return { text: '情感丰富型：以心换心', theme: 'artist' };
    if (maxV === s.S_val) return { text: '社交达人型：人脉即力量', theme: 'politician' };
    if (maxV === s.I) return { text: '声誉至上型：追求社会认可', theme: 'politician' };
    if (minV === s.W && s.W < 30) return { text: '白手起家型：无财亦有志', theme: 'worker' };
    return { text: '均衡发展型', theme: 'default' };
  };

  const onNameChange = (val: string) => {
    if (val.length > 8) val = val.slice(0, 8);
    setName(val);
    if (val.length === 0) {
      setNameError('请输入角色名');
    } else if (val.length < 2) {
      setNameError('至少2个字');
    } else {
      setNameError(null);
    }
  };

  const onSubmit = async () => {
    if (name.length < 2) {
      setNameError('角色名至少2字');
      return;
    }
    setNameError(null);
    try {
      const r = await createGame(name, selBg, sliders);
      setCurrentGame(r.game_id, r.state as Record<string, unknown>);
      navigate('/gaokao');
    } catch {}
  };

  const insightData = insight();

  // ====== StepIndicator ======
  const steps: { key: InitStep; label: string }[] = [
    { key: 'bg', label: '① 选背景' },
    { key: 'sliders', label: '② 调属性' },
    { key: 'name', label: '③ 起名' },
  ];
  const stepIndex = steps.findIndex(s => s.key === step);

  const StepIndicator = () => (
    <div className="step-indicator">
      {steps.map((s, i) => {
        const active = i === stepIndex;
        const done = i < stepIndex;
        return (
          <span
            key={s.key}
            className={`step-dot ${active ? 'step-active' : ''} ${done ? 'step-done' : ''}`}
          >
            {done ? '✓' : s.label}
          </span>
        );
      })}
    </div>
  );

  const handleBgSelect = (k: string) => {
    onPreset(k);
  };

  const gotoSliders = () => {
    if (!selBg) return;
    setStep('sliders');
  };

  // ====== Step 1: 选背景 ======
  if (step === 'bg') {
    return (
      <div className="page page-enter init-page">
        <StepIndicator />
        <h2 className="page-title">创建角色</h2>
        <div className="guidance-text">
          🎯 请选择你的出身背景 — 不同背景决定初始属性与人生起点
        </div>

        <div className="bg-list">
          {Object.keys(PRESETS).map((k) => {
            const sel = selPreset === k;
            const p = PRESETS[k];
            return (
              <div
                key={k}
                className={`bg-card card interactive ${sel ? 'bg-selected' : ''}`}
                onClick={() => handleBgSelect(k)}
                role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleBgSelect(k); } }}
              >
                <div className="bg-header">
                  <span className="bg-name">{BG_LABELS[k] || k}</span>
                  {sel && <span className="bg-check">✓</span>}
                </div>
                <div className="bg-desc">
                  {k === 'wealthy'
                    ? '🏢 自带公寓 · 🚗 有车 · 👨‍👩‍👧 父母30%概率干预'
                    : k === 'middle'
                    ? '🏠 租房起步 · 🚶 无车 · 👨‍👩‍👧 父母15%概率干预'
                    : k === 'working'
                    ? '🏠 租房起步 · 🚶 无车 · 👨‍👩‍👧 父母5%概率干预'
                    : k === 'rural'
                    ? '🏠 租房起步 · 🚶 无车 · 父母不干预 · 资源匮乏但情感深厚'
                    : '🏠 租房起步 · 🚶 无车 · 父母不干预 · 物质匮乏锻造坚韧'}
                </div>
                <div className="bg-stats">
                  {ALL_DIM_KEYS.map((d) => (
                    <span key={d} className="bg-stat">{DIM_ICONS[d]} {p[d]}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <button
          className="btn btn-primary interactive"
          style={{ width: '100%', marginTop: 16 }}
          onClick={gotoSliders}
        >
          下一步：调整属性 →
        </button>

        <Link to="/" className="back-link" style={{ display: 'block', textAlign: 'center', marginTop: 12 }}>
          ← 返回首页
        </Link>
      </div>
    );
  }

  // ====== Step 2: 调属性 ======
  if (step === 'sliders') {
    const presetDeviation = (): string | null => {
      if (!selPreset || !PRESETS[selPreset]) return null;
      const preset = PRESETS[selPreset];
      let totalDiff = 0;
      ALL_DIM_KEYS.forEach((d) => {
        totalDiff += Math.abs((sliders[d] || 50) - (preset[d] || 50));
      });
      if (totalDiff > 75) return selPreset;
      return null;
    };
    const deviatedPreset = presetDeviation();

    return (
      <div className="page page-enter init-page">
        <StepIndicator />
        <h2 className="page-title">调整属性</h2>
        <div className="guidance-text">
          🔧 微调初始属性 — 已根据"{BG_LABELS[selBg] || selBg}"预设
        </div>

        {/* 滑块面板 — 默认展开 */}
        <CollapsibleSection title="🎛️ 属性分配" defaultExpanded>
          <div className="section">
            {ALL_DIM_KEYS.map((d) => {
              const v = sliders[d] || 50;
              const si = stageIdx(v);
              const color = d === 'IQ' ? '#7e57c2' : '#e94560';
              const isFlashing = flashDims.has(d);
              return (
                <div key={d} className="slider-row">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      {DIM_ICONS[d]} {DIM_LABELS[d]}
                      <Tooltip content={DIM_TOOLTIPS[d] || ''}>
                        <span className="dim-help-icon" aria-label={`${DIM_LABELS[d]}说明`}>?</span>
                      </Tooltip>
                    </span>
                    <span
                      className={isFlashing ? 'number-flash-positive' : ''}
                      style={{ color, fontWeight: 600, transition: 'color 0.3s' }}
                    >
                      {v}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={v}
                    onChange={(e) => onSlider(d, e.target.value)}
                    style={{ width: '100%' }}
                  />
                  <div style={{ fontSize: 11, color: '#ffffff' }}>{STAGE_NAMES[d][si]}</div>
                </div>
              );
            })}
          </div>

          <button className="btn btn-secondary interactive random-btn" onClick={onRandom}>
            🎲 随机分配
          </button>

          {deviatedPreset && (
            <div className="deviation-hint">
              ⚠️ 当前分配与 {BG_LABELS[deviatedPreset] || deviatedPreset} 预设不匹配，
              <button className="link-btn" onClick={() => onPreset(deviatedPreset!)}>
                点击自动匹配
              </button>
            </div>
          )}
        </CollapsibleSection>

        {/* 雷达图 — 默认折叠 */}
        <CollapsibleSection title="📊 能力雷达">
          <div style={{ textAlign: 'center', padding: 8 }}>
            <canvas ref={canvasRef} width={200} height={200} />
            <div style={{ color: '#ffa726', fontSize: 12, marginTop: 4 }}>
              {insightData.text}
            </div>
          </div>
        </CollapsibleSection>

        <button
          className="btn btn-primary interactive"
          style={{ width: '100%', marginTop: 16 }}
          onClick={() => setStep('name')}
        >
          下一步：起名字 →
        </button>

        <button
          className="btn btn-ghost interactive"
          style={{ width: '100%', marginTop: 6 }}
          onClick={() => setStep('bg')}
        >
          ← 返回重新选背景
        </button>
      </div>
    );
  }

  // ====== Step 3: 起名字 + 提交 ======
  return (
    <div className="page page-enter init-page">
      <StepIndicator />
      <h2 className="page-title">起名并开始</h2>
      <div className="guidance-text">
        ✏️ 为你的角色起一个名字，然后开始人生
      </div>

      {/* 名字输入 */}
      <div className="section">
        <label className="section-label">你的名字</label>
        <div className="input-wrap">
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              value={name}
              maxLength={8}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="输入角色名（2-8字）"
              className={nameError ? 'input-error' : ''}
              style={{
                flex: 1, padding: '10px 14px', borderRadius: 10,
                border: '1px solid #2a2a4a', background: '#1a1a2e', color: '#e0e0e0', fontSize: 15,
              }}
            />
            <button
              className="btn btn-secondary interactive"
              onClick={() => { setName(randomName()); setNameError(null); }}
              aria-label="随机名字"
              style={{ padding: '10px 14px' }}
            >
              🎲
            </button>
          </div>
          {nameError && (
            <span className="error-text animate-shake" style={{ color: '#ef5350', fontSize: 12, marginTop: 4, display: 'block' }}>
              {nameError}
            </span>
          )}
          {!nameError && name.length > 0 && name.length < 2 && (
            <span className="error-text" style={{ color: '#ffa726', fontSize: 12, marginTop: 4, display: 'block' }}>
              至少需要2个字
            </span>
          )}
        </div>
      </div>

      {/* 洞察文案 */}
      <div style={{ textAlign: 'center', padding: '8px 0', color: '#ffa726', fontSize: 13 }}>
        {insightData.text}
      </div>

      {/* 角色摘要卡 */}
      <div className="card summary-card" style={{ padding: 14 }}>
        <div className="summary-row">
          <span>背景</span>
          <span style={{ color: '#4fc3f7' }}>{BG_LABELS[selBg] || selBg}</span>
        </div>
        {ALL_DIM_KEYS.map(d => (
          <div key={d} className="summary-row">
            <span>{DIM_ICONS[d]} {DIM_LABELS[d]}</span>
            <span style={{ color: d === 'IQ' ? '#7e57c2' : '#e94560', fontWeight: 600 }}>
              {sliders[d] || 50}
            </span>
          </div>
        ))}
      </div>

      {/* 唯一 CTA */}
      <button
        className="btn btn-primary interactive"
        onClick={onSubmit}
        style={{ width: '100%', marginTop: 16, padding: '16px 24px', fontSize: 17 }}
      >
        🚀 开始人生
      </button>

      <button
        className="btn btn-ghost interactive"
        style={{ width: '100%', marginTop: 6 }}
        onClick={() => setStep('sliders')}
      >
        ← 返回调整属性
      </button>
    </div>
  );
}
