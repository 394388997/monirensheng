// (v4+v2) 毕业抉择弹窗 + 感官底座注册
import { useState, useEffect } from 'react';
import { EDUCATION, EDUCATION_YEARS, EDUCATION_PATHS, CATEGORIES } from '../../utils/constants';
import { CAREER_STAGES } from '../../utils/career_stages';
import { educationGraduate } from '../../api';
import { useGameStore } from '../../stores/gameStore';
import { useSensoryTrack } from '../../sensory/perception/ComponentTracker';
import './GraduationModal.css';

interface Props {
  visible: boolean;
  education: string;
  studentCategory: string;
  careerLevel: string;
  studentYears: number;         // careerLine（localStorage 客户端状态）
  tagYears?: number;            // (v4) 后端权威 tag_age_years（与触发条件保持一致）
  initialAction?: string | null;
  onClose: () => void;
}

export default function GraduationModal({ visible, education, studentCategory, careerLevel, studentYears, tagYears, initialAction, onClose }: Props) {
  useSensoryTrack(visible ? 'GraduationModal' : ''); // 感官底座：毕业弹窗触发 confetti（空字符串不触发匹配）
  const gameId = useGameStore(s => s.gameId);
  const updateGameState = useGameStore(s => s.updateGameState);
  const [choice, setChoice] = useState<'study' | 'work' | null>(null);
  const [newCategory, setNewCategory] = useState(studentCategory);
  const [selCareerId, setSelCareerId] = useState('');
  const [workCategory, setWorkCategory] = useState(studentCategory); // v3: 就业门类可切换
  const [loading, setLoading] = useState(false);

  // (v4) 根据 initialAction 预选 choice
  useEffect(() => {
    if (!visible || !initialAction) return;
    const studyActions = ['bachelor_master', 'bachelor_master_doctor', 'associate_bachelor'];
    const workActions = ['graduate_early', 'early_work', 'dropout'];
    if (studyActions.includes(initialAction)) setChoice('study');
    else if (workActions.includes(initialAction)) setChoice('work');
  }, [visible, initialAction]);

  if (!visible) return null;

  const totalYears = EDUCATION_YEARS[education] || 4;
  const nextLevels = EDUCATION_PATHS[education] || [];
  const categoryCareers = studentCategory ? (CATEGORIES[studentCategory]?.careers || []) : [];

  const levelIdx = parseInt(careerLevel?.split(':').pop() || '0', 10);
  const nextStudentTag = `career:student:${levelIdx + 1}`;

  const handleConfirm = async () => {
    if (!gameId) return;
    setLoading(true);
    try {
      // v3: 只有深造才升学历，就业保持当前学历
      const newEdu = choice === 'study' && nextLevels.length > 0 ? nextLevels[0] : education;
      const res = await educationGraduate(gameId, choice || 'work', {
        newCategory: choice === 'study' ? newCategory : undefined,
        careerId: choice === 'work' ? selCareerId : undefined,
        educationLevel: newEdu,
        promoteToTag: choice === 'study' ? nextStudentTag : undefined,
      });
      updateGameState(res.state as Record<string, unknown>);
      // (v4) 毕业后清除双轨数据
      localStorage.removeItem(`career_line_${gameId}`);
      localStorage.removeItem(`life_line_${gameId}`);
      onClose();
    } catch { /* toast handled */ }
    setLoading(false);
  };

  return (
    <div className="grad-modal-mask" onClick={onClose}>
      <div className="grad-modal animate-bounce-in" onClick={e => e.stopPropagation()}>
        <div className="grad-header">
          <span className="grad-icon">🎓</span>
          <span className="grad-title">毕业季</span>
        </div>

        <div className="grad-info">
          <span>{EDUCATION[education] || education} · {studentCategory}</span>
          <span>已读 {Math.max(studentYears, tagYears || 0).toFixed(1)}/{totalYears.toFixed(0)} 年</span>
        </div>

        {!choice ? (
          <div className="grad-choices">
            {nextLevels.length > 0 && (
              <div className="grad-choice-card" onClick={() => setChoice('study')}>
                <span className="grad-choice-icon">📚</span>
                <div className="grad-choice-text">
                  <span className="grad-choice-title">继续深造</span>
                  <span className="grad-choice-desc">
                    攻读{nextLevels.map(l => EDUCATION[l]?.replace('🎓 ', '')).join('/')}学位
                  </span>
                </div>
              </div>
            )}
            <div className="grad-choice-card" onClick={() => setChoice('work')}>
              <span className="grad-choice-icon">💼</span>
              <div className="grad-choice-text">
                <span className="grad-choice-title">进入职场</span>
                <span className="grad-choice-desc">
                  从{studentCategory ? CATEGORIES[studentCategory]?.name || studentCategory : ''}门类选择职业入职
                </span>
              </div>
            </div>
            <button className="btn btn-ghost" style={{marginTop:8}} onClick={onClose}>再想想</button>
          </div>
        ) : choice === 'study' ? (
          <div className="grad-detail">
            <span className="section-label">选择新门类（可选换门类）</span>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginBottom:12}}>
              {Object.entries(CATEGORIES).map(([k,v]) => (
                <div key={k} onClick={() => setNewCategory(k)}
                  style={{padding:8,textAlign:'center',borderRadius:8,cursor:'pointer',fontSize:12,
                    background:newCategory===k?'#1a3a5e':'#16213e',
                    border:newCategory===k?'2px solid #4fc3f7':'2px solid transparent'}}>
                  <span>{v.icon}</span><span style={{display:'block',marginTop:2}}>{v.name}</span>
                </div>
              ))}
            </div>
            <span className="text-muted" style={{fontSize:12}}>
              将攻读 {nextLevels.map(l => EDUCATION[l]?.replace('🎓 ','')).join(' → ')} · 约{nextLevels.reduce((s,l) => s + (EDUCATION_YEARS[l]||0), 0)}年
            </span>
            <div style={{display:'flex',gap:8,marginTop:12}}>
              <button className="btn btn-secondary" style={{flex:1}} onClick={() => setChoice(null)}>返回</button>
              <button className="btn btn-primary" style={{flex:1}} disabled={loading} onClick={handleConfirm}>确认升学</button>
            </div>
          </div>
        ) : (
          <div className="grad-detail">
            {/* v3: 门类切换器 — 与深造路径一致，解决空职业列表死胡同 */}
            <span className="section-label">选择门类</span>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginBottom:12}}>
              {Object.entries(CATEGORIES).map(([k,v]) => {
                const hasCareers = (v.careers || []).length > 0;
                const sel = workCategory === k;
                return (
                  <div key={k} onClick={() => { setWorkCategory(k); setSelCareerId(''); }}
                    style={{padding:8,textAlign:'center',borderRadius:8,cursor:'pointer',fontSize:12,
                      background:sel?'#1a3a5e':'#16213e',
                      border:sel?'2px solid #4fc3f7':'2px solid transparent',
                      opacity: hasCareers ? 1 : 0.4}}>
                    <span>{v.icon}</span>
                    <span style={{display:'block',marginTop:2}}>{v.name}</span>
                    {!hasCareers && <span style={{fontSize:9,color:'var(--text-muted)',display:'block'}}>暂无职业</span>}
                  </div>
                );
              })}
            </div>

            {/* v3: 根据选中门类过滤职业列表 */}
            <span className="section-label">选择职业入职（{CATEGORIES[workCategory]?.name || workCategory}）</span>
            <div style={{display:'flex',flexDirection:'column',gap:6,marginBottom:12}}>
              {(() => {
                const careers = CATEGORIES[workCategory]?.careers || [];
                if (careers.length === 0) return (
                  <div className="empty-state" style={{padding:20}}>
                    <span className="empty-icon">📭</span>
                    <span className="empty-text">该门类暂无可选职业</span>
                    <span className="empty-sub">请在上方切换到其他门类，或返回选择深造</span>
                  </div>
                );
                return careers.map(cid => {
                  const cd = CAREER_STAGES[cid];
                  if (!cd) return null;
                  const sel = selCareerId === cid;
                  return (
                    <div key={cid} onClick={() => setSelCareerId(cid)}
                      className="interactive"
                      style={{padding:10,borderRadius:8,cursor:'pointer',
                        background:sel?'#1a3a5e':'#16213e',
                        border:sel?'2px solid #4fc3f7':'2px solid #2a2a4a'}}>
                      <span style={{fontWeight:600}}>{cd.name}</span>
                      {cd.stages[0] && <span style={{fontSize:11,color:'#f0f0f0',marginLeft:8}}>入职: {cd.stages[0].title}</span>}
                    </div>
                  );
                });
              })()}
            </div>
            <div style={{display:'flex',gap:8,marginTop:12}}>
              <button className="btn btn-secondary interactive" style={{flex:1}} onClick={() => setChoice(null)}>返回</button>
              <button className="btn btn-primary interactive" style={{flex:1}} disabled={!selCareerId || loading} onClick={handleConfirm}>确认入职</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
