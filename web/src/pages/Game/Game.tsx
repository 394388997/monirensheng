import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getGameState, submitIntent, stepExecute, type EventDefinition,
  type StepExecuteResponse,
} from '../../api';
import { useGameStore } from '../../stores/gameStore';
import { INTENT_LIST, INTENT, GAME_PHASE } from '../../utils/constants';
import {
  isSensoryEnabled, setSensoryEnabled,
  isVoiceEnabled, setVoiceEnabled,
  isAnimEnabled, setAnimEnabled,
} from '../../sensory/SensoryProvider';
import CollapsibleSection from '../../components/CollapsibleSection/CollapsibleSection';
import StatPanel from '../../components/StatPanel/StatPanel';
import CareerPanel from '../../components/CareerPanel/CareerPanel';
import RingChart from '../../components/RingChart/RingChart';
import IdentityPool from '../../components/IdentityPool/IdentityPool';
import GraduationModal from '../../components/GraduationModal/GraduationModal';
import Modal from '../../components/Modal/Modal';
import ForeseeModal from '../../components/ForeseeModal/ForeseeModal';
import { EDUCATION_YEARS } from '../../utils/constants';
import GameIntentView from './GameIntentView';
import GameSelectView from './GameSelectView';
import GameSettlementView from './GameSettlementView';
import GameRedlineView from './GameRedlineView';
import GameOverView from './GameOverView';
import './Game.css';

type SubState = 'intent' | 'select' | 'foresee' | 'settlement' | 'redline';

export default function Game() {
  const navigate = useNavigate();
  const { gameId, gameState, updateGameState, showToast } = useGameStore();
  const [subState, setSubState] = useState<SubState>('intent');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // intent
  const [selectedIntent, setSelectedIntent] = useState('');
  const [familyTimerWarning, setFamilyTimerWarning] = useState(false);

  // select
  const [candidates, setCandidates] = useState<EventDefinition[]>([]);

  // foresee
  const [showForeseeModal, setShowForeseeModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventDefinition | null>(null);

  // settlement
  const [settlementResult, setSettlementResult] = useState<StepExecuteResponse | null>(null);
  const [settlementAnimStep, setSettlementAnimStep] = useState(0);
  const [showMicroEvent, setShowMicroEvent] = useState(false);
  const [autoCountdown, setAutoCountdown] = useState(0);
  const [autoPaused, setAutoPaused] = useState(false);

  // redline
  const [redlineEvent, setRedlineEvent] = useState<EventDefinition | null>(null);
  const [showRedlineForesee, setShowRedlineForesee] = useState(false);

  // game over
  const [gameOver, setGameOver] = useState(false);
  const [gameOverReason, setGameOverReason] = useState('');

  // stage report
  const [stageReport, setStageReport] = useState<Record<string, unknown> | null>(null);

  // settings modal
  const [showSettings, setShowSettings] = useState(false);
  // v2: 感官开关
  const [sensoryOn, setSensoryOn] = useState(isSensoryEnabled);
  const [voiceOn, setVoiceOn] = useState(isVoiceEnabled);
  const [animOn, setAnimOn] = useState(isAnimEnabled);

  // (v4) 双轨制 — gameId 变化时重新加载
  const lineKey = (suffix: string) => `${suffix}_${gameId || '0'}`;
  const loadLine = (suffix: string) => parseFloat(localStorage.getItem(lineKey(suffix)) || '0');
  const saveLine = (suffix: string, v: number) => localStorage.setItem(lineKey(suffix), String(v));
  const [careerLine, setCareerLine] = useState(0);
  const [lifeLine, setLifeLine] = useState(0);
  useEffect(() => {
    if (gameId) { setCareerLine(loadLine('career_line')); setLifeLine(loadLine('life_line')); }
  }, [gameId]);

  // (v4) 毕业弹窗
  const [showGraduation, setShowGraduation] = useState(false);

  // (v5) 已见事件去重 — 从localStorage恢复
  const seenKey = `seen_${gameId || '0'}`;
  const loadSeen = (): Set<string> => new Set(JSON.parse(localStorage.getItem(seenKey) || '[]'));
  const [seenEvents, setSeenEvents] = useState<Set<string>>(loadSeen);
  const markSeen = (eid: string) => {
    setSeenEvents(prev => { const n = new Set(prev); n.add(eid); localStorage.setItem(seenKey, JSON.stringify([...n])); return n; });
  };
  const [pendingGradAction, setPendingGradAction] = useState<string | null>(null);

  const settlementTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const microEventTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoPausedRef = useRef(false);
  // (v5) 记住本局已触发毕业，清空 settlementResult 后仍有效
  const graduationReachedRef = useRef(false);

  const gs = (gameState as Record<string, unknown>) || {};

  // 加载游戏状态
  const loadGameState = async () => {
    if (!gameId) {
      setLoading(false);
      setError('无法获取游戏状态');
      return;
    }
    setLoading(true);
    try {
      const result = await getGameState(gameId);
      if (result?.state) {
        const s = result.state as Record<string, unknown>;
        updateGameState(s);
        // (v4) 从后端权威数据同步双轨制
        const careerTag = (s.career_level as string) || '';
        const tagYears = (s.tag_age_years as Record<string,number>)?.[careerTag] || 0;
        if (careerLine < tagYears) { setCareerLine(tagYears); saveLine('career_line', tagYears); }
        if (lifeLine < tagYears) { setLifeLine(tagYears); saveLine('life_line', tagYears); }
        setFamilyTimerWarning(((s.family_timer_years as number) || 0) >= 1.5);
        if (s.phase === GAME_PHASE.GAME_OVER) {
          setGameOver(true);
          setGameOverReason((s.game_over_reason as string) || '');
        }
      } else {
        setError('加载游戏状态失败');
      }
    } catch { setError('无法连接服务器'); }
    setLoading(false);
  };

  useEffect(() => { loadGameState(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ===== Intent selection =====
  // (v5) 辅助：检查学生是否已达到毕业年限（含 ref 兜底）
  const isStudentAtGraduation = (): boolean => {
    // ref 记忆优先 — 结算时后端已确认毕业，即使 state 未刷新也有效
    if (graduationReachedRef.current) return true;
    const career = (gs.career_level as string) || '';
    if (!career.startsWith('career:student')) return false;
    const edu = (gs.education as string) || 'bachelor';
    const required = EDUCATION_YEARS[edu] || 4;
    const tagYears = (gs.tag_age_years as Record<string,number>)?.[career] || 0;
    return tagYears >= required;
  };

  const onSelectIntent = async (item: typeof INTENT_LIST[0]) => {
    if (!gameId) return;
    // (v5) 毕业线已达 + 职业向意图 → 直接弹毕业窗，不调 API
    if (isStudentAtGraduation() && (item.key === 'CAREER' || item.key === 'PROMOTION')) {
      setShowGraduation(true);
      return;
    }
    if (item.key === 'PROMOTION') {
      const tags = gs.tags as string[] || [];
      if (!tags.some((t) => t.startsWith('career:'))) {
        showToast('尚无职业', 'error');
        return;
      }
    }
    setSelectedIntent(item.value);
    setLoading(true);
    try {
      const result = await submitIntent(gameId, item.value);
      if (result.phase === 'redline') {
        setRedlineEvent(result.redline_event);
        setSubState('redline');
      } else {
        // (v5) 过滤已见事件
        const fresh = (result.candidates || []).filter(c => !seenEvents.has(c.event_id));
        setCandidates(fresh);
        setFamilyTimerWarning(result.family_timer_warning);
        setSubState('select');
      }
    } catch { setSelectedIntent(''); }
    setLoading(false);
  };

  // ===== Foresee =====
  const onSelectEvent = (event: EventDefinition) => {
    setSelectedEvent(event);
    setShowForeseeModal(true);
  };

  const onForeseeConfirm = async (event: EventDefinition, effort: number, timeYears?: number) => {
    if (!gameId) return;
    setShowForeseeModal(false);
    setLoading(true);
    try {
      const sNum = (gs.step_number as number) || 0;
      const result = await stepExecute(gameId, event.event_id, effort, sNum, timeYears);
      markSeen(event.event_id);  // (v5) 标记已见
      updateGameState(result.state as Record<string, unknown>);
      addLineTime(selectedIntent, timeYears || event.time_cost_years || 0.4, event.event_id);
      setSettlementResult(result);
      setSubState('settlement');
      // (v5) 毕业季：结算后立刻弹毕业窗，不走3秒等待
      if (result.graduation_reached) {
        graduationReachedRef.current = true;
        playGraduationSettlement(result);
      } else {
        playSettlementAnimation(result);
      }
      // 阶段报告
      if (result.stage_report) setStageReport(result.stage_report);
    } catch (err: any) {
      if (err?.message?.includes('步数冲突')) loadGameState();
    }
    setLoading(false);
  };

  // (v5) 毕业季快速结算：缩短动画 → 立刻毕业
  const playGraduationSettlement = (result: StepExecuteResponse) => {
    setSettlementAnimStep(0);
    setTimeout(() => setSettlementAnimStep(1), 400);
    // 800ms 后立刻弹毕业窗
    setTimeout(() => {
      setSettlementAnimStep(2);
      setShowGraduation(true);
    }, 800);
    setTimeout(() => setSettlementAnimStep(3), 1200);
  };

  // ===== Settlement animation =====
  const playSettlementAnimation = (result: StepExecuteResponse) => {
    setSettlementAnimStep(0);
    setTimeout(() => setSettlementAnimStep(1), 500);
    setTimeout(() => setSettlementAnimStep(2), 1000);
    if (result.micro_event) {
      setTimeout(() => {
        setShowMicroEvent(true);
        microEventTimerRef.current = setTimeout(() => setShowMicroEvent(false), 3000);
      }, 1200);
    }
    setTimeout(() => setSettlementAnimStep(3), 2000);
    if (!result.game_over) {
      // Start visible countdown (3s)
      setAutoCountdown(3);
      setAutoPaused(false);
      autoPausedRef.current = false;
      countdownIntervalRef.current = setInterval(() => {
        if (autoPausedRef.current) return;
        setAutoCountdown(prev => {
          if (prev <= 1) {
            if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
            backToIntent();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  const backToIntent = () => {
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    setSubState('intent');
    setSelectedIntent('');
    setCandidates([]);
    setSelectedEvent(null);
    setSettlementResult(null);
    setShowMicroEvent(false);
    setSettlementAnimStep(0);
    setAutoCountdown(0);
    setAutoPaused(false);
    setFamilyTimerWarning(((gs.family_timer_years as number) || 0) >= 1.5);
    // (v4) 检测学生毕业
    checkGraduation();
  };

  // (v4) 双轨制累加 — fallback 事件时间打折
  const addLineTime = (intent: string, timeCost: number, eventId: string) => {
    const careerIntents = [INTENT.CAREER, INTENT.PROMOTION];
    const lifeIntents = [INTENT.SELF, INTENT.FAMILY, INTENT.RANDOM];
    const isFallback = eventId?.startsWith('evt_plain_day');
    const ratio = isFallback ? 0.5 : 1.0;
    if (careerIntents.includes(intent)) {
      const v = careerLine + timeCost * ratio;
      setCareerLine(v); saveLine('career_line', v);
    } else if (lifeIntents.includes(intent)) {
      const max = EDUCATION_YEARS[(gs.education as string) || 'bachelor'] || 4;
      const v = Math.min(max, lifeLine + timeCost);
      setLifeLine(v); saveLine('life_line', v);
    }
  };

  // (v5) 学生年限检测 — 优先用后端 graduation_info（精确），fallback 用 tag_age_years
  const checkGraduation = () => {
    const career = (gs.career_level as string) || '';
    if (!career.startsWith('career:student')) return;
    // 确保学生标签存活（未被毕业事件删除）
    const tags = (gs.tags as string[]) || [];
    if (!tags.includes(career) && !tags.some(t => t.startsWith('career:student'))) return;
    const edu = (gs.education as string) || 'bachelor';
    const required = EDUCATION_YEARS[edu] || 4;
    const tagYears = (gs.tag_age_years as Record<string,number>)?.[career] || 0;
    if (tagYears >= required) setShowGraduation(true);
  };

  // (v4) CareerPanel 学生动作 → 打开 GraduationModal（而非直接调 API）
  const handleStudentAction = (action: string) => {
    setPendingGradAction(action);
    setShowGraduation(true);
  };

  const onContinueAfterSettlement = () => {
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    if (settlementTimerRef.current) clearTimeout(settlementTimerRef.current);
    setAutoCountdown(0);
    if (gameOver) { navigate('/ending', { replace: true }); return; }
    // (v5) 检查结算结果中是否有 graduation_reached
    if (settlementResult?.graduation_reached) {
      setShowGraduation(true);
      return;
    }
    backToIntent();
  };

  // ===== Redline =====
  const onSelectRedlineOption = () => {
    setShowRedlineForesee(true);
  };

  const handleRedlineConfirm = async (ev: EventDefinition, eff: number) => {
    if (!gameId) return;
    setShowRedlineForesee(false);
    setLoading(true);
    try {
      const sNum = (gs.step_number as number) || 0;
      const result = await stepExecute(gameId, ev.event_id, eff, sNum);
      updateGameState(result.state as Record<string, unknown>);
      if (result.game_over) {
        setGameOver(true);
        setGameOverReason(result.game_over_reason);
      } else {
        setRedlineEvent(null);
        setSubState('intent');
      }
    } catch (err: any) {
      if (err?.message?.includes('步数冲突')) loadGameState();
    }
    setLoading(false);
  };

  // ===== Settings =====
  const onSettings = () => {
    setShowSettings(true);
  };

  const handleSaveAndGoHome = () => {
    setShowSettings(false);
    showToast('游戏已自动保存', 'success');
    navigate('/');
  };

  // ==== Render helpers ====
  const recordAgeText = gs.age ? ((gs.age as number) - 0.4).toFixed(1) : '--';
  const recordEffortText = settlementResult?.settlement
    ? ((settlementResult.settlement.effort * 100).toFixed(0) + '%')
    : '0%';

  // Loading
  if (loading && !gs.character_name) {
    return (
      <div className="page game-page">
        {[80, 70, 60, 50, 40].map((w, i) => (
          <div key={i} className="skeleton" style={{ width: `${w}%` }} />
        ))}
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className="page game-page">
        <div className="empty-state">
          <span className="empty-icon">⚠️</span>
          <span className="empty-text">{error}</span>
          <button className="btn btn-secondary" onClick={loadGameState}>重试</button>
        </div>
      </div>
    );
  }

  // Game Over
  if (gameOver) {
    return <GameOverView gameOverReason={gameOverReason} />;
  }

  return (
    <div className="page game-page">
      {/* Nav bar */}
      <div className="game-nav">
        <span className="nav-title">模拟人生</span>
        <div className="nav-actions">
          <span className="nav-btn interactive" onClick={() => navigate('/replay')}
            role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/replay'); } }}>
            <span aria-hidden="true">📜</span>回忆</span>
          <span className="nav-btn interactive" onClick={onSettings}
            role="button" tabIndex={0} aria-label="设置"
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSettings(); } }}>⚙️</span>
        </div>
      </div>

      {/* v2: GG2 当前步骤标签 */}
      <div className="game-step-label">
        {subState === 'intent' && '📍 选择生活意图'}
        {subState === 'select' && '📍 选择事件'}
        {subState === 'foresee' && '📍 预测调参'}
        {subState === 'settlement' && '📍 结算中'}
        {subState === 'redline' && '🚨 命运危机'}
      </div>

      {/* CareerPanel — 置顶，紧凑一行 */}
      {(gs.career_level || gs.education) && (
        <CollapsibleSection
          defaultExpanded
          title={`💼 职业路径 · ${(gs.career_level as string) || (gs.education as string) || ''}`}
          compactPreview={
            <div className="dash-compact-preview">
              <span style={{fontSize:12, color:'#ffffff'}}>
                {(gs.career_level as string) || (gs.education as string) || '待业'}
              </span>
              <span className="text-muted" style={{fontSize:10}}>点击展开</span>
            </div>
          }
        >
          <CareerPanel
            careerLevel={(gs.career_level as string) || ''}
            education={(gs.education as string) || ''}
            studentCategory={(gs.student_category as string) || ''}
            careerPoints={(gs.s_vector as Record<string,number>)?.career_points || 0}
            careerLine={careerLine}
            lifeLine={lifeLine}
            onStudentAction={handleStudentAction}
          />
        </CollapsibleSection>
      )}

      {/* ===== 主循环：主线/副线选择（CTA 前置，置顶中部） ===== */}
      {subState === 'intent' && (
        <GameIntentView
          selectedIntent={selectedIntent}
          onSelectIntent={onSelectIntent}
          hasCareer={((gs.tags as string[]) || []).some((t) => t.startsWith('career:'))}
        />
      )}

      {/* ===== 事件选择：在职业路径和角色面板之间 ===== */}
      {subState === 'select' && (
        <GameSelectView
          candidates={candidates}
          onSelectEvent={onSelectEvent}
          onBack={() => { setSubState('intent'); setSelectedIntent(''); }}
          intentLabel={INTENT_LIST.find(i => i.value === selectedIntent)?.label}
        />
      )}

      {/* ===== 事件结算提示：同样在职业路径和角色面板之间 ===== */}
      {subState === 'settlement' && settlementResult && (
        <GameSettlementView
          settlementResult={settlementResult}
          settlementAnimStep={settlementAnimStep}
          showMicroEvent={showMicroEvent}
          autoCountdown={autoCountdown}
          autoPaused={autoPaused}
          recordAgeText={recordAgeText}
          recordEffortText={recordEffortText}
          onContinue={onContinueAfterSettlement}
          onTogglePause={() => { setAutoPaused(p => { autoPausedRef.current = !p; return !p; }); }}
          onSkip={() => { if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current); backToIntent(); }}
          onDismissMicroEvent={() => { setShowMicroEvent(false); if (microEventTimerRef.current) clearTimeout(microEventTimerRef.current); }}
        />
      )}

      {/* ===== 红线危机：同样在中间 ===== */}
      {subState === 'redline' && redlineEvent && (
        <GameRedlineView
          redlineEvent={redlineEvent}
          showForesee={showRedlineForesee}
          gameId={gameId || ''}
          gs={gs}
          onSelectRedline={onSelectRedlineOption}
          onConfirmRedline={handleRedlineConfirm}
          onCancelForesee={() => setShowRedlineForesee(false)}
        />
      )}

      {/* 角色面板 — Dashboard + StatPanel 二合一，点一下全展开 */}
      <CollapsibleSection
        defaultExpanded
        title={`📊 角色面板 · ${(gs.character_name as string) || '无名氏'} · ${((gs.age as number) || 18).toFixed(1)}岁`}
        compactPreview={
          <div className="dash-compact-preview">
            <RingChart
              sVector={(gs.s_vector as Record<string, number>) || { W: 50, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 }}
              age={(gs.age as number) || 18}
              compact
            />
            <span className="text-muted" style={{fontSize: 11}}>点击展开</span>
          </div>
        }
      >
        <RingChart
          sVector={(gs.s_vector as Record<string, number>) || { W: 50, S_val: 50, T: 50, E: 50, I: 50, IQ: 50 }}
          age={(gs.age as number) || 18}
          compact={false}
        />
        <IdentityPool
          careerLevel={(gs.career_level as string) || ''}
          education={(gs.education as string) || ''}
          studentCategory={(gs.student_category as string) || ''}
          housingState={(gs.housing_state as string) || ''}
          vehicleState={(gs.vehicle_state as string) || ''}
          parentsState={(gs.parents_state as string) || ''}
          tags={(gs.tags as string[]) || []}
          careerLine={careerLine}
          lifeLine={lifeLine}
          gameState={gs}
          onStudentAction={handleStudentAction}
        />
        <StatPanel
          name={(gs.character_name as string) || '无名氏'}
          age={(gs.age as number) || 18}
          sVector={(gs.s_vector as Record<string, number>) || { W: 50, S_val: 50, T: 50, E: 50, I: 50 }}
          tags={(gs.tags as string[]) || []}
          careerLevel={(gs.career_level as string) || ''}
          education={(gs.education as string) || ''}
          studentCategory={(gs.student_category as string) || ''}
          housingState={(gs.housing_state as string) || ''}
          vehicleState={(gs.vehicle_state as string) || ''}
          parentsState={(gs.parents_state as string) || ''}
          modifierSummary={{}}
          compact={false}
          gameState={gs}
        />
      </CollapsibleSection>

      {/* Family timer warning */}
      {familyTimerWarning && subState === 'intent' && (
        <div className={`timer-warning ${((gs.family_timer_years as number) || 0) >= 2.0 ? 'timer-red' : 'timer-yellow'}`}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
            <span style={{fontSize:13,fontWeight:600}}>🕐 家庭计时器</span>
            <span style={{fontSize:12,color:'#ffffff'}}>{((gs.family_timer_years as number) || 0).toFixed(1)}/2.0 年</span>
          </div>
          <div style={{height:6,background:'#2a2a4a',borderRadius:3,overflow:'hidden',marginBottom:4}}>
            <div style={{height:'100%',width:`${Math.min(100, ((gs.family_timer_years as number)||0)/2.0*100)}%`,
              background:((gs.family_timer_years as number)||0)>=2.0?'#ef5350':'#ffa726',borderRadius:3,transition:'width .4s'}} />
          </div>
          <span style={{fontSize:11,color:'var(--text-muted)'}}>长期不选"避风港"将触发家庭危机事件</span>
        </div>
      )}

      {/* ===== 5c: Foresee Modal ===== */}
      <ForeseeModal
        visible={showForeseeModal}
        event={selectedEvent}
        gameId={gameId || ''}
        onConfirm={onForeseeConfirm}
        onCancel={() => setShowForeseeModal(false)}
      />

      {/* (v4) 毕业弹窗 */}
      <GraduationModal
        visible={showGraduation}
        education={(gs.education as string) || ''}
        studentCategory={(gs.student_category as string) || ''}
        careerLevel={(gs.career_level as string) || ''}
        studentYears={careerLine}
        tagYears={(gs.tag_age_years as Record<string,number>)?.[(gs.career_level as string) || ''] || 0}
        initialAction={pendingGradAction}
        onClose={() => {
          setShowGraduation(false);
          setPendingGradAction(null);
          graduationReachedRef.current = false;  // (v5) 毕业选择完成，清除标记
          setCareerLine(0); saveLine('career_line', 0);
          setLifeLine(0); saveLine('life_line', 0);
        }}
      />

      {/* Stage Report Modal */}
      {stageReport && (
        <Modal visible={!!stageReport} title="📊 阶段报告" onClose={() => setStageReport(null)}>
          {(stageReport.summary || stageReport.text || JSON.stringify(stageReport)) as string}
        </Modal>
      )}

      {/* Settings Modal — v2: GG4 标题修正 + 感官开关 */}
      <Modal visible={showSettings} title="游戏菜单" onClose={() => setShowSettings(false)}>
        <p style={{fontSize:14,color:'#ffffff',marginBottom:8}}>确定要返回首页吗？游戏会自动保存。</p>

        {/* v2: 感官开关 */}
        <div className="settings-sensory" style={{marginBottom:16}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 0'}}
            onClick={() => { const v = !sensoryOn; setSensoryOn(v); setSensoryEnabled(v); }}
            role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const v = !sensoryOn; setSensoryOn(v); setSensoryEnabled(v); } }}>
            <span style={{fontSize:13,color:'#ffffff'}}>🎬 感官效果</span>
            <span className={`toggle-switch ${sensoryOn ? 'toggle-on' : ''}`} style={{
              width:40,height:22,borderRadius:11,background:sensoryOn?'#4fc3f7':'#2a2a4a',
              display:'inline-block',position:'relative',transition:'background .2s',cursor:'pointer'
            }}>
              <span style={{position:'absolute',top:2,left:sensoryOn?20:2,width:18,height:18,borderRadius:'50%',background:'#fff',transition:'left .2s'}} />
            </span>
          </div>
          {sensoryOn && (
            <div style={{paddingLeft:8,borderLeft:'2px solid #2a2a4a'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 0'}}
                onClick={() => { const v = !animOn; setAnimOn(v); setAnimEnabled(v); }}
                role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const v = !animOn; setAnimOn(v); setAnimEnabled(v); } }}>
                <span style={{fontSize:12,color:'#ffffff'}}>✨ 动画特效</span>
                <span style={{fontSize:12,color:animOn?'#66bb6a':'#f0f0f0'}}>{animOn ? '开' : '关'}</span>
              </div>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 0'}}
                onClick={() => { const v = !voiceOn; setVoiceOn(v); setVoiceEnabled(v); }}
                role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const v = !voiceOn; setVoiceOn(v); setVoiceEnabled(v); } }}>
                <span style={{fontSize:12,color:'#ffffff'}}>🔊 语音播报</span>
                <span style={{fontSize:12,color:voiceOn?'#66bb6a':'#f0f0f0'}}>{voiceOn ? '开' : '关'}</span>
              </div>
            </div>
          )}
        </div>

        <div style={{display:'flex',gap:12}}>
          <button className="btn btn-secondary interactive" style={{flex:1}} onClick={() => setShowSettings(false)}>继续游戏</button>
          <button className="btn btn-primary interactive" style={{flex:1}} onClick={handleSaveAndGoHome}>保存并返回首页</button>
        </div>
      </Modal>
    </div>
  );
}
