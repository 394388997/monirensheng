/**
 * (v7) 高考 — 二次幂律公式 + 幸运倍率 + 手动覆盖学校
 *
 * 公式: rate = min(0.95, 0.15 + 0.50×((IQ-50)/80)² + 0.30×effort² + bgBonus)
 */
import { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useGameStore } from '../../stores/gameStore';
import { gaokaoExecute, educationEnroll, setManualSchool } from '../../api';
import { PROVINCES, predictTier, SCHOOL_TIERS, CATEGORIES, type Province } from '../../utils/constants';
import StatPanel from '../../components/StatPanel/StatPanel';
import CollapsibleSection from '../../components/CollapsibleSection/CollapsibleSection';
import Tooltip from '../../components/Tooltip/Tooltip';
import './Gaokao.css';

type Step = 'predict' | 'confirm' | 'result';

// v2: G1 背景→省份推荐
const BG_PROVINCE_MAP: Record<string, string[]> = {
  wealthy: ['北京', '上海'],
  middle: ['浙江', '江苏'],
  working: ['山东', '河北'],
  rural: ['河南', '山东'],
  hardship: ['河南', '四川'],
};

// v2: G6 属性→专业推荐
const DIM_CATEGORY_MAP: Record<string, string> = {
  IQ: 'stem',
  W: 'business',
  S_val: 'law',
  E: 'education',
  I: 'business',
  T: 'vocational',
};

export default function Gaokao() {
  const navigate = useNavigate();
  const { gameId, gameState, updateGameState } = useGameStore();
  const gs = (gameState as Record<string, unknown>) || {};
  const sVector = (gs.s_vector as Record<string, number>) || {};

  const iq = sVector?.IQ || 50;
  const bgKey = (gs.background as string) || 'middle';

  // v2: G1 根据背景推荐省份
  const defaultProvince = useMemo(() => {
    const recs = BG_PROVINCE_MAP[bgKey] || ['浙江'];
    return PROVINCES.find((p) => p.name === recs[0]) || PROVINCES[0];
  }, [bgKey]);

  // v2: G6 根据最高属性推荐专业大类
  const defaultCategory = useMemo(() => {
    const dimKeys = ['IQ', 'W', 'S_val', 'T', 'E', 'I'];
    let maxDim = 'IQ', maxV = 0;
    dimKeys.forEach((d) => {
      const v = sVector?.[d] || 50;
      if (v > maxV) { maxV = v; maxDim = d; }
    });
    return DIM_CATEGORY_MAP[maxDim] || 'stem';
  }, [sVector]);

  const [province, setProvince] = useState<Province>(defaultProvince);
  const [effort, setEffort] = useState(0.8);
  const [luckMultiplier, setLuckMultiplier] = useState(4.0); // (v8) 用户选择幸运倍率 1x-8x
  const [selCategory, setSelCategory] = useState(defaultCategory);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [step, setStep] = useState<Step>('predict');
  const [loading, setLoading] = useState(false);
  const [resultMsg, setResultMsg] = useState('');
  const [resultOk, setResultOk] = useState(false);
  // (v7) 手动覆盖学校
  const [manualSchool, setManualSchool] = useState('');
  const [manualSchoolTier, setManualSchoolTier] = useState('');
  const [settledLuckMult, setSettledLuckMult] = useState<number|null>(null);

  const prediction = useMemo(
    () => predictTier(iq, bgKey, effort, province, luckMultiplier),
    [iq, bgKey, effort, province, luckMultiplier],
  );

  const effortLabel = () => {
    if (effort <= 0.3) return '😴 划水';
    if (effort <= 0.6) return '📖 正常复习';
    if (effort <= 0.85) return '🔥 刻苦刷题';
    return '💀 卷王';
  };

  // v2: G4 实时差值对比
  const effortDiff = useMemo(() => {
    const at05 = predictTier(iq, bgKey, 0.5, province, luckMultiplier);
    const at08 = predictTier(iq, bgKey, 0.8, province, luckMultiplier);
    return { at05, at08 };
  }, [iq, bgKey, province, luckMultiplier]);

  const onSubmit = async () => {
    if (!gameId || !selCategory) return;
    setLoading(true);
    try {
      const execResult = await gaokaoExecute(gameId, effort, luckMultiplier);
      if (execResult.game_over) {
        setResultOk(false);
        setResultMsg(`💀 高考失利\n\n${execResult.game_over_reason || '未能通过高考'}`);
        setLoading(false);
        setStep('result');
        return;
      }
      const { school_tier, school_label, major, narrations, luck_multiplier, iq_bonus, effort_bonus } = execResult;
      const enrollResult = await educationEnroll(gameId, selCategory, school_tier);
      updateGameState(enrollResult.state as Record<string, unknown>);

      // (v7) 保存幸运倍率用于展示
      setSettledLuckMult(luck_multiplier ?? null);

      // (v7) 如果用户填写了手动学校，保存
      if (manualSchool.trim()) {
        await setManualSchool(gameId, manualSchool.trim(), manualSchoolTier);
      }

      const narText = (narrations || [])
        .slice(0, 2)
        .map(
          (n: { text: string; narrator_name?: string }) =>
            `💬 ${n.narrator_name ? n.narrator_name + '：' : ''}"${n.text}"`,
        )
        .join('\n');
      const schoolDisplay = manualSchool.trim() || school_label;
      setResultOk(true);
      setResultMsg(
        `🎉 录取通知！\n\n` +
          `${schoolDisplay} · ${CATEGORIES[selCategory]?.name || selCategory} · ${major || ''}\n` +
          `综合评分: ${(prediction.rate * 100).toFixed(0)} 分\n` +
          `省排名: 第 ${prediction.rank.toLocaleString()} 名\n` +
          (luck_multiplier ? `🍀 幸运倍率: ${luck_multiplier.toFixed(1)}x\n` : '') +
          `\n` +
          (narText || ''),
      );
    } catch {
      setResultOk(false);
      setResultMsg('😔 高考结算失败\n\n服务器连接异常，请重试。');
    }
    setLoading(false);
    setStep('result');
  };

  const enterGame = () => navigate('/game', { replace: true });

  // v7: 基于2025年实际录取数据的省份难度分级
  const getDifficulty = (p: Province) => ({
    label: p.difficultyLabel,
    color: p.difficultyColor,
    score: p.difficulty,
  });

  // ====== v2: 步骤指示器 ======
  const StepIndicator = () => (
    <div className="step-indicator">
      {(['predict', 'confirm', 'result'] as Step[]).map((s, i) => {
        const labels = ['① 估分', '② 确认提交', '③ 结果'];
        const active = s === step;
        const done = (step === 'confirm' && i === 0) || (step === 'result' && i < 2);
        return (
          <span
            key={s}
            className={`step-dot ${active ? 'step-active' : ''} ${done ? 'step-done' : ''}`}
          >
            {done ? '✓' : labels[i]}
          </span>
        );
      })}
    </div>
  );

  // ====== Step 1: 预测 ======
  if (step === 'predict') {
    return (
      <div className="page page-enter gaokao-page">
        <StepIndicator />
        <h2 style={{ marginBottom: 12 }}>📝 高考估分</h2>

        <CollapsibleSection title="👤 角色信息" compactPreview={
          <StatPanel
            name={(gs.character_name as string) || '无名氏'}
            age={18}
            sVector={sVector}
            tags={(gs.tags as string[]) || []}
            compact
          />
        }>
          <StatPanel
            name={(gs.character_name as string) || '无名氏'}
            age={18}
            sVector={sVector}
            tags={(gs.tags as string[]) || []}
          />
        </CollapsibleSection>

        {/* v2: G1+G2 省份选择 — 卡片式 */}
        <div className="card" style={{ marginTop: 12 }}>
          <span className="section-label">
            📍 你的省份
            <Tooltip content="根据你的家庭背景推荐了最匹配的省份">
              <span className="dim-help-icon" style={{ marginLeft: 6 }}>?</span>
            </Tooltip>
          </span>
          <select
            value={province.name}
            onChange={(e) => {
              const p = PROVINCES.find((x) => x.name === e.target.value);
              if (p) setProvince(p);
            }}
            style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #2a2a4a', background: '#1a1a2e', color: '#ffffff', fontSize: 14, marginTop: 6 }}
          >
            {PROVINCES.map((p) => {
              const d = getDifficulty(p);
              return (
                <option key={p.name} value={p.name} style={{ background: '#1a1a2e' }}>
                  {p.name} · {d.label} · 难度系数{d.score}
                </option>
              );
            })}
          </select>
          <div className="province-recommendation" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: province.difficultyColor, fontWeight: 600 }}>
              {province.difficultyLabel} · 难度系数 {province.difficulty}/100
            </span>
            <span>💡 推荐：{defaultProvince.name}（{BG_PROVINCE_MAP[bgKey]?.join(' / ') || '根据背景推荐'}）</span>
          </div>
        </div>

        {/* 努力滑块 */}
        <div className="card">
          <span className="section-label">
            💪 努力程度
            <Tooltip content="越高成功率越高，但投入过大可能得不偿失。推荐 0.5-0.8">
              <span className="dim-help-icon" style={{ marginLeft: 6 }}>?</span>
            </Tooltip>
          </span>
          <input
            type="range"
            min="0.1"
            max="1.0"
            step="0.05"
            value={effort}
            onChange={(e) => setEffort(parseFloat(e.target.value))}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#e0e0e0' }}>
            <span>敷衍</span><span>正常</span><span>拼命</span>
          </div>
          <span style={{ display: 'block', textAlign: 'center', fontSize: 15, marginTop: 4, color: '#ffffff' }}>
            {effortLabel()}
          </span>
          {/* v2: G4 effort 实时差值提示 */}
          <div className="effort-diff-hint">
            📊 正常投入(0.5) → <b style={{ color: SCHOOL_TIERS[effortDiff.at05.tier]?.color || '#fff' }}>{SCHOOL_TIERS[effortDiff.at05.tier]?.label || effortDiff.at05.tier}</b>
            {' · '}
            奋力一搏(0.8) → <b style={{ color: SCHOOL_TIERS[effortDiff.at08.tier]?.color || '#fff' }}>{SCHOOL_TIERS[effortDiff.at08.tier]?.label || effortDiff.at08.tier}</b>
          </div>
        </div>

        {/* (v8) 幸运倍率滑块 */}
        <div className="card">
          <span className="section-label">
            🍀 幸运倍率
            <Tooltip content="模拟考试运气。1x=倒霉透顶，4x=正常发挥，8x=天选之人。作用于录取奖励加成。">
              <span className="dim-help-icon" style={{ marginLeft: 6 }}>?</span>
            </Tooltip>
          </span>
          <input
            type="range"
            min="1"
            max="8"
            step="0.5"
            value={luckMultiplier}
            onChange={(e) => setLuckMultiplier(parseFloat(e.target.value))}
            style={{ accentColor: '#ba68c8' }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#e0e0e0' }}>
            <span>1x 倒霉</span><span>4x 正常</span><span>8x 天选</span>
          </div>
          <span style={{ display: 'block', textAlign: 'center', fontSize: 15, marginTop: 4, color: '#ba68c8' }}>
            🍀 {luckMultiplier.toFixed(1)}x {luckMultiplier <= 2 ? '😢 运气不佳' : luckMultiplier <= 4 ? '🙂 正常发挥' : luckMultiplier <= 6 ? '😊 好运连连' : '🌟 天选之人'}
          </span>
          <div style={{ fontSize: 11, color: '#f0f0f0', marginTop: 4, textAlign: 'center' }}>
            奖励系数: {prediction.bonusMultiplier.toFixed(2)}x ({prediction.bonusMultiplier < 1 ? '奖励缩水' : prediction.bonusMultiplier > 1 ? '奖励翻倍' : '标准奖励'})
          </div>
        </div>

        {/* 预测结果 */}
        <div className="card" style={{ textAlign: 'center', background: '#1a1a2e' }}>
          <span className="section-label">📊 预测结果</span>
          <div style={{ fontSize: 36, fontWeight: 800, color: prediction.color, margin: '8px 0' }}>
            {SCHOOL_TIERS[prediction.tier]?.label || prediction.tier}
          </div>
          <div style={{ fontSize: 13, color: '#ffffff' }}>
            综合评分 {Math.round(prediction.rate * 100)} 分
          </div>
          <div style={{ fontSize: 12, color: '#ffffff', marginTop: 4 }}>
            IQ {iq} · 背景 {bgKey} · 努力 {effort.toFixed(1)}
          </div>
          <div style={{ fontSize: 11, color: '#f0f0f0', marginTop: 6 }}>
            🧠 IQ贡献 {prediction.iqBonus >= 0 ? '+' : ''}{Math.round(prediction.iqBonus * 100)}%
            {' · '}💪 努力贡献 +{Math.round(prediction.effortBonus * 100)}%
            {' · '}🏠 家庭贡献 {prediction.bgBonus >= 0 ? '+' : ''}{Math.round(prediction.bgBonus * 100)}%
          </div>
          <div style={{ fontSize: 11, color: '#ba68c8', marginTop: 6 }}>
            🍀 幸运倍率: {prediction.luckMultiplier.toFixed(1)}x · 奖励系数: {prediction.bonusMultiplier.toFixed(2)}x
          </div>
          <div style={{ fontSize: 12, color: '#f0f0f0', marginTop: 8 }}>
            {province.name}省排名: 第 <b>{prediction.rank.toLocaleString()}</b> 名 (前 {prediction.pct.toFixed(1)}%)
          </div>
          <div style={{ fontSize: 11, color: province.difficultyColor, marginTop: 4, fontWeight: 600 }}>
            {province.difficultyLabel} · 难度系数 {province.difficulty}/100 · {province.total.toLocaleString()}考生
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
            {province.name}实际录取线: 985 {(province.cutoffs['985'] * 100).toFixed(1)}% | 211 {(province.cutoffs['211'] * 100).toFixed(1)}% | 一本{(province.cutoffs['一本'] * 100).toFixed(1)}% | 二本{(province.cutoffs['二本'] * 100).toFixed(1)}%
          </div>
          <button
            className="btn btn-primary interactive"
            style={{ width: '100%', marginTop: 14 }}
            onClick={() => setStep('confirm')}
          >
            🎯 确认提交高考 →
          </button>
        </div>
      </div>
    );
  }

  // ====== Step 2: 确认提交 ======
  if (step === 'confirm') {
    return (
      <div className="page page-enter gaokao-page">
        <StepIndicator />
        <h2 style={{ marginBottom: 12 }}>🎯 确认提交</h2>

        <div className="card" style={{ textAlign: 'center' }}>
          <span className="section-label">📊 基于当前努力的预测</span>
          <div style={{ fontSize: 36, fontWeight: 800, color: prediction.color, margin: '8px 0' }}>
            {SCHOOL_TIERS[prediction.tier]?.label || prediction.tier}
          </div>
          <div style={{ fontSize: 13, color: '#ffffff' }}>
            综合评分 {Math.round(prediction.rate * 100)} 分 · IQ {iq} · {bgKey} · 努力 {effort.toFixed(1)}
          </div>
          <div style={{ fontSize: 11, color: '#f0f0f0', marginTop: 4 }}>
            🧠 IQ贡献 +{Math.round(prediction.iqBonus * 100)}%
            {' · '}💪 努力贡献 +{Math.round(prediction.effortBonus * 100)}%
            {' · '}🏠 家庭贡献 {prediction.bgBonus >= 0 ? '+' : ''}{Math.round(prediction.bgBonus * 100)}%
          </div>
          <div style={{ fontSize: 11, color: '#ba68c8', marginTop: 4 }}>
            🍀 幸运倍率: {prediction.luckMultiplier.toFixed(1)}x · 奖励系数: {prediction.bonusMultiplier.toFixed(2)}x
          </div>
        </div>

        {/* (v7) 手动填写实际录取学校 */}
        <div className="card">
          <span className="section-label">
            ✏️ 实际录取学校（可选）
            <Tooltip content="如果你的实际录取学校与预测不同，可以在这里填写。留空则使用系统预测结果。">
              <span className="dim-help-icon" style={{ marginLeft: 6 }}>?</span>
            </Tooltip>
          </span>
          <input
            type="text"
            placeholder="输入实际录取学校名称（可选）"
            value={manualSchool}
            onChange={(e) => setManualSchool(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #2a2a4a', background: '#1a1a2e', color: '#ffffff', fontSize: 14, boxSizing: 'border-box' }}
          />
          {manualSchool.trim() && (
            <select
              value={manualSchoolTier}
              onChange={(e) => setManualSchoolTier(e.target.value)}
              style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #2a2a4a', background: '#1a1a2e', color: '#ffffff', fontSize: 14, marginTop: 8 }}
            >
              <option value="">选择学校档次（可选）</option>
              <option value="985">985 名校</option>
              <option value="211">211 重点</option>
              <option value="first_tier">一本院校</option>
              <option value="second_tier">二本院校</option>
              <option value="vocational">专科院校</option>
            </select>
          )}
        </div>

        <div className="card">
          <span className="section-label">💪 努力程度（已锁定）</span>
          <input type="range" min="0.1" max="1.0" step="0.05" value={effort} disabled style={{ opacity: 0.6 }} />
          <span style={{ display: 'block', textAlign: 'center', fontSize: 15, marginTop: 4, color: '#ffffff' }}>
            {effortLabel()}
          </span>
        </div>

        <div className="card">
          <span className="section-label">🍀 幸运倍率（已锁定）</span>
          <input type="range" min="1" max="8" step="0.5" value={luckMultiplier} disabled style={{ opacity: 0.6, accentColor: '#ba68c8' }} />
          <span style={{ display: 'block', textAlign: 'center', fontSize: 15, marginTop: 4, color: '#ba68c8' }}>
            🍀 {luckMultiplier.toFixed(1)}x · 奖励系数: {prediction.bonusMultiplier.toFixed(2)}x
          </span>
        </div>

        {/* v2: G3 专业大类 — 可展开详情 */}
        <div className="card">
          <span className="section-label">
            📚 选择专业大类
            <Tooltip content="选择不同专业将影响你未来的职业方向">
              <span className="dim-help-icon" style={{ marginLeft: 6 }}>?</span>
            </Tooltip>
          </span>
          <div className="guidance-text" style={{ textAlign: 'center', fontSize: 13, color: '#ffffff', marginBottom: 8 }}>
            🎯 请选择你的专业方向 — 这决定了你未来的职业道路
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {Object.entries(CATEGORIES).map(([k, v]) => {
              const sel = selCategory === k;
              const expanded = expandedCategory === k;
              const recommended = k === defaultCategory;
              return (
                <div key={k}>
                  <div
                    onClick={() => setSelCategory(sel ? '' : k)}
                    onDoubleClick={() => setExpandedCategory(expanded ? null : k)}
                    className="interactive"
                    style={{
                      padding: 10, textAlign: 'center', borderRadius: 8, cursor: 'pointer',
                      background: sel ? '#1a3a5e' : '#16213e',
                      border: sel ? '2px solid #4fc3f7' : '2px solid transparent',
                      opacity: sel ? 1 : 0.7, position: 'relative',
                    }}
                  >
                    <span style={{ fontSize: 18 }}>{v.icon}</span>
                    <span style={{ display: 'block', fontSize: 12, fontWeight: 600, marginTop: 2 }}>
                      {v.name}
                      {recommended && !sel && (
                        <span style={{ fontSize: 10, color: '#ffa726', display: 'block' }}>⭐ 推荐</span>
                      )}
                    </span>
                  </div>
                  {/* v2: G3 展开详情 */}
                  {expanded && (
                    <div className="category-detail animate-slide-up" style={{
                      background: '#1a1a2e', borderRadius: 8, padding: 10, marginTop: 4,
                      fontSize: 11, color: '#ffffff', border: '1px solid #2a2a4a',
                    }}>
                      <div style={{ fontWeight: 600, color: '#ffffff', marginBottom: 4 }}>对应职业：</div>
                      <div>{(v.careers || []).slice(0, 5).join(' · ') || '多种职业选择'}</div>
                      <div style={{ marginTop: 4 }}>
                        <span style={{ color: '#f0f0f0' }}>建议能力：</span>
                        {k === 'stem' ? 'IQ≥60' : k === 'business' ? 'W≥50' : k === 'law' ? 'S≥50' : k === 'education' ? 'E≥50' : k === 'medical' ? 'IQ≥55' : '均衡发展'}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6, textAlign: 'center' }}>
            双击卡片查看专业详情
          </div>
        </div>

        <button
          className="btn btn-primary interactive"
          style={{ width: '100%', marginTop: 12 }}
          disabled={!selCategory || loading}
          onClick={onSubmit}
        >
          {loading ? '结算中...' : '🚀 提交高考'}
        </button>
        <button
          className="btn btn-ghost interactive"
          style={{ width: '100%', marginTop: 6 }}
          onClick={() => setStep('predict')}
        >
          ← 返回调整
        </button>
      </div>
    );
  }

  // ====== Step 3: 结果 ======
  return (
    <div className="page page-enter gaokao-page" style={{ textAlign: 'center' }}>
      <StepIndicator />
      <div className="card" style={{ padding: 28, marginTop: 40 }}>
        <span style={{ fontSize: 48, display: 'block', marginBottom: 12 }}>
          {resultOk ? '🎉' : '😔'}
        </span>
        <p style={{ fontSize: 16, lineHeight: 1.8, whiteSpace: 'pre-wrap', color: '#ffffff' }}>
          {resultMsg}
        </p>
      </div>

      {resultOk ? (
        <button className="btn btn-primary interactive" style={{ width: '100%', marginTop: 16 }} onClick={enterGame}>
          ⚡ 开启大学生活
        </button>
      ) : (
        <>
          <button className="btn btn-secondary interactive" style={{ width: '100%', marginTop: 16 }} onClick={() => setStep('confirm')}>
            重新提交
          </button>
          {/* v2: G5 失败页增加重新创建角色 */}
          <Link to="/init" className="btn btn-ghost" style={{ width: '100%', marginTop: 8, textDecoration: 'none' }}>
            🔄 重新创建角色
          </Link>
        </>
      )}
    </div>
  );
}
