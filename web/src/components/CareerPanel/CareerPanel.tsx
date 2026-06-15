// (v4) 职业阶段面板 — 所有职业统一展示晋升路径
import { CAREER_STAGES } from '../../utils/career_stages';
import { EDUCATION, EDUCATION_YEARS, EDUCATION_PATHS, CATEGORIES } from '../../utils/constants';
import { useGameStore } from '../../stores/gameStore';
import './CareerPanel.css';

interface Props {
  careerLevel: string;
  education: string;
  studentCategory?: string;
  careerPoints?: number;
  studentYears?: number;     // 废弃，用 careerLine
  careerLine?: number;       // (v4) 职业线年数
  lifeLine?: number;         // (v4) 生活线年数
  compact?: boolean;
  onStudentAction?: (action: string) => void;  // (v4) 学生动作回调 → 由父组件打开 GraduationModal
}

// 从 tag 解析 career_id 和当前 level_index
function parseTag(tag: string): { careerId: string; levelIdx: number } | null {
  if (!tag || !tag.startsWith('career:')) return null;
  const parts = tag.replace('career:', '').split(':');
  // 格式: career:programmer:junior → programmer, 对应某个level
  // 或: career:student:0 → student, level_idx=0
  if (parts.length >= 2) {
    // 最后一段可能是 level_tag 或 level_index
    const last = parts[parts.length - 1];
    const levelIdx = parseInt(last);
    if (!isNaN(levelIdx)) {
      return { careerId: parts.slice(0, -1).join(':') || parts[0], levelIdx };
    }
    // 否则需要从 career_stages 查找匹配
    const tagSuffix = parts.slice(1).join(':');
    for (const [cid, data] of Object.entries(CAREER_STAGES)) {
      for (const s of data.stages) {
        if (s.tag === `career:${cid}:${tagSuffix}` || s.tag === tag) {
          return { careerId: cid, levelIdx: s.level };
        }
      }
    }
  }
  return null;
}

export default function CareerPanel({ careerLevel, education, studentCategory, careerPoints, careerLine, lifeLine, compact, onStudentAction }: Props) {
  const gameId = useGameStore(s => s.gameId);

  // 派生值（hooks 之后才能调用，但不依赖 hook 结果）
  const parsed = careerLevel ? parseTag(careerLevel) : null;
  const careerData = parsed ? CAREER_STAGES[parsed.careerId] : null;
  const currentLevel = parsed ? parsed.levelIdx : 0;
  const stages = careerData ? careerData.stages : [];
  const currentStage = stages.find(s => s.level === currentLevel);
  const isStudent = parsed?.careerId === 'student';
  const totalYears = EDUCATION_YEARS[education] || 4;

  // v2: CP1 无职业时显示占位卡而非返回 null
  if (!careerLevel || !parsed || !careerData) return (
    <div className="career-panel card career-panel-empty">
      <div className="cp-empty-content">
        <span className="cp-empty-icon">📋</span>
        <span className="cp-empty-text">暂无职业</span>
        <span className="cp-empty-hint">完成学业后将获得职业</span>
      </div>
    </div>
  );

  // (v4) 学生动作 → 触发父组件 GraduationModal，不直接调 API
  const handleAction = (action: string) => {
    onStudentAction?.(action);
  };

  if (compact) {
    return (
      <div className="career-panel compact">
        <span className="cp-career-name">{careerData.name}</span>
        <span className="cp-current-title" style={{color:'#4fc3f7'}}>
          {currentStage?.title || careerData.stages[0]?.title}
        </span>
        {stages.length > 1 && (
          <span className="cp-stage-count text-muted">
            Lv.{currentLevel + 1}/{stages.length}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="career-panel card">
      {/* 职业名 + 当前阶段 */}
      <div className="cp-header">
        <span className="cp-career-name">
          {isStudent ? '📚' : '💼'} {careerData.name}
        </span>
        <span className="cp-current-title" style={{color:'#4fc3f7'}}>
          {currentStage?.title || careerData.stages[0]?.title}
        </span>
        {stages.length > 1 && (
          <span className="cp-stage-badge">
            Lv.{currentLevel + 1}/{stages.length}
          </span>
        )}
      </div>

      {/* 阶段进度条 */}
      <div className="cp-stages">
        {stages.map((s, i) => {
          const isPast = i < currentLevel;
          const isCurrent = i === currentLevel;
          const isFuture = i > currentLevel;
          return (
            <div key={s.tag} className={`cp-stage ${isPast ? 'past' : ''} ${isCurrent ? 'current' : ''} ${isFuture ? 'future' : ''}`}>
              <div className="cp-stage-dot" />
              {i < stages.length - 1 && <div className={`cp-stage-line ${isPast ? 'past' : ''}`} />}
              <span className="cp-stage-title">{s.title}</span>
              {isFuture && s.reqs && Object.keys(s.reqs).length > 0 && (
                <span className="cp-stage-reqs text-muted">
                  {Object.entries(s.reqs).map(([k,v]) => `${k}≥${v}`).join(', ')}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* 教育信息 */}
      <div className="cp-education">
        <span>{EDUCATION[education] || education}</span>
        {studentCategory && <span> · {(CATEGORIES[studentCategory] || {}).icon} {studentCategory}</span>}
      </div>

      {/* (v4) 职业分进度条 */}
      {!isStudent && careerPoints !== undefined && (
        <div className="cp-progress" style={{marginBottom:8}}>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:11,marginBottom:2}}>
            <span style={{color:'#ffffff'}}>⭐ 职业分</span>
            <span style={{color:'#ffd54f'}}>{Math.round(careerPoints)}/100</span>
          </div>
          <div style={{height:6,background:'#2a2a4a',borderRadius:3,overflow:'hidden'}}>
            <div style={{height:'100%',width:`${Math.min(100,careerPoints)}%`,background:'#ffd54f',borderRadius:3,transition:'width .4s'}} />
          </div>
        </div>
      )}

      {/* (v4) 双轨制进度条 */}
      {isStudent && (
        <>
          <div className="cp-progress" style={{marginBottom:6}}>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:11,marginBottom:2}}>
              <span style={{color:'#ffffff'}}>🎯 职业线 (毕业指标)</span>
              <span style={{color:'#ffa726'}}>{(careerLine||0).toFixed(1)}/{totalYears.toFixed(0)}年</span>
            </div>
            <div style={{height:6,background:'#2a2a4a',borderRadius:3,overflow:'hidden'}}>
              <div style={{height:'100%',width:`${Math.min(100,((careerLine||0)/totalYears)*100)}%`,background:'#ffa726',borderRadius:3,transition:'width .4s'}} />
            </div>
          </div>
          <div className="cp-progress" style={{marginBottom:8}}>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:11,marginBottom:2}}>
              <span style={{color:'#ffffff'}}>🌿 生活线 (校园体验)</span>
              <span style={{color:'#4fc3f7'}}>{(lifeLine||0).toFixed(1)}/{totalYears.toFixed(0)}年</span>
            </div>
            <div style={{height:6,background:'#2a2a4a',borderRadius:3,overflow:'hidden'}}>
              <div style={{height:'100%',width:`${Math.min(100,((lifeLine||0)/totalYears)*100)}%`,background:'#4fc3f7',borderRadius:3,transition:'width .4s'}} />
            </div>
          </div>
        </>
      )}

      {/* (v4) 学生动作 — 常驻按钮行 */}
      {isStudent && (
        <div className="cp-student-actions">
          <button className={`btn btn-sm ${(careerLine||0) >= totalYears * 0.8 ? 'btn-primary' : 'btn-ghost'}`}
            disabled={(careerLine||0) < totalYears * 0.8}
            title={(careerLine||0) < totalYears * 0.8 ? `职业线需${(totalYears*0.8).toFixed(1)}年以上` : '可以正常毕业'}
            onClick={() => handleAction('graduate_early')}>🎓 提前毕业</button>
          {education === 'bachelor' && <button className="btn btn-sm btn-ghost"
            onClick={() => handleAction('bachelor_master')}>📚 本硕连读</button>}
          {education === 'bachelor' && <button className="btn btn-sm btn-ghost"
            onClick={() => handleAction('bachelor_master_doctor')}>📖 本硕博</button>}
          {education === 'associate' && <button className="btn btn-sm btn-ghost"
            onClick={() => handleAction('associate_bachelor')}>⬆️ 专升本</button>}
          <button className={`btn btn-sm ${(careerLine||0) >= totalYears * 0.5 ? 'btn-secondary' : 'btn-ghost'}`}
            disabled={(careerLine||0) < totalYears * 0.5}
            title={(careerLine||0) < totalYears * 0.5 ? `职业线需${(totalYears*0.5).toFixed(1)}年以上` : '学历保留可直接就业'}
            onClick={() => handleAction('early_work')}>💼 提前就业</button>
          <button className="btn btn-sm btn-ghost" style={{color:'#ef5350',borderColor:'#ef5350'}}
            onClick={() => handleAction('dropout')}>🚪 辍学</button>
        </div>
      )}

      {/* 下一阶段晋升条件 (非学生) */}
      {!isStudent && currentLevel < stages.length - 1 && (
        <div className="cp-next-promo">
          <span className="text-muted" style={{fontSize:12}}>下一阶段: {stages[currentLevel + 1].title}</span>
          {stages[currentLevel + 1].reqs && Object.keys(stages[currentLevel + 1].reqs).length > 0 && (
            <span className="text-muted" style={{fontSize:11}}>
              {'  要求: '}
              {Object.entries(stages[currentLevel + 1].reqs)
                .map(([k,v]) => `${k}≥${v}`).join(', ')}
            </span>
          )}
        </div>
      )}

      {/* 兜底: 已是最高级 */}
      {!isStudent && currentLevel >= stages.length - 1 && stages.length === 1 && (
        <div className="cp-next-promo">
          <span className="text-muted" style={{fontSize:12}}>此职业无晋升路径</span>
        </div>
      )}
    </div>
  );
}
