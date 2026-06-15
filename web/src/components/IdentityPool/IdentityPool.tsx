// (v7) IdentityPool — iOS Control Center style identity modules with flip
import { useState, useRef, useCallback } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { EDUCATION, CATEGORIES, EDUCATION_YEARS } from '../../utils/constants';
import { CAREER_STAGES } from '../../utils/career_stages';
import PropertyActionModal from '../PropertyActionModal/PropertyActionModal';
import { FAMILY_CHAIN, HOUSING_CHAIN, VEHICLE_CHAIN } from '../../utils/property_chains';
import './IdentityPool.css';

interface Props {
  careerLevel: string;
  education: string;
  studentCategory: string;
  housingState: string;
  vehicleState: string;
  parentsState: string;
  tags: string[];
  careerLine: number;
  lifeLine: number;
  gameState: Record<string, unknown>;
  onStudentAction?: (action: string) => void;
}

interface Module {
  id: string;
  icon: string;
  label: string;
  sub: string;
  dot: 'green' | 'red' | 'none';
  backText: string;
}

function careerName(tag: string): string {
  if (!tag?.startsWith('career:')) return '待业';
  for (const [, data] of Object.entries(CAREER_STAGES)) {
    for (const s of data.stages) { if (s.tag === tag) return `${data.name}·${s.title}`; }
  }
  return tag.replace('career:', '');
}

function findFamilyLabel(tags: string[]): string {
  for (const s of FAMILY_CHAIN.states.reverse()) {
    if (s.tag && tags.includes(s.tag)) return s.label;
  }
  return '单身';
}

export default function IdentityPool({
  careerLevel, education, studentCategory,
  housingState, vehicleState, parentsState,
  tags, careerLine, lifeLine, gameState,
  onStudentAction,
}: Props) {
  const gameId = useGameStore(s => s.gameId);
  const [flipped, setFlipped] = useState<Set<string>>(new Set());
  const [propModal, setPropModal] = useState<{ chain: typeof HOUSING_CHAIN; tag: string } | null>(null);
  const longPressRef = useRef<Record<string, ReturnType<typeof setTimeout> | null>>({});

  const housingLabels: Record<string, string> = { renting: '租房', has_apartment: '公寓', has_house: '有房', has_villa: '别墅' };
  const vehicleLabels: Record<string, string> = { no_car: '无车', has_car: '有车', has_luxury_car: '豪车' };

  const isStudent = careerLevel?.startsWith('career:student');
  const cn = careerName(careerLevel);
  const totalYears = EDUCATION_YEARS[education] || 4;

  // Build modules
  const modules: Module[] = [
    {
      id: 'career',
      icon: '💼',
      label: cn,
      sub: isStudent ? `${EDUCATION[education] || '大学'} · ${careerLine.toFixed(1)}/${totalYears}年` : `Lv.${CAREER_STAGES[careerLevel?.split(':')[1] || '']?.stages?.length || '?'}`,
      dot: isStudent ? 'red' : 'green',
      backText: isStudent ? `所需年限: ${totalYears}年\n毕业方向: 就业/深造/辍学` : `职业收入 +20/步`,
    },
    {
      id: 'family',
      icon: '👨‍👩‍👧',
      label: findFamilyLabel(tags),
      sub: parentsState ? '父母健在' : '',
      dot: tags.some(t => t.includes('married') || t.includes('child')) ? 'red' : 'none',
      backText: '消耗: -10时间/步\n收益: +5情绪/步',
    },
    {
      id: 'housing',
      icon: '🏠',
      label: housingLabels[housingState] || '租房',
      sub: vehicleLabels[vehicleState] || '',
      dot: housingState === 'renting' ? 'red' : 'green',
      backText: housingState === 'has_villa' ? '资产增值 +5/步' : housingState === 'renting' ? '消耗: -5财富/步\n可购房升级' : '资产稳定',
    },
  ];

  const startLongPress = useCallback((id: string) => {
    longPressRef.current[id] = setTimeout(() => {
      setFlipped(prev => { const n = new Set(prev); n.add(id); return n; });
    }, 600);
  }, []);

  const endLongPress = useCallback((id: string) => {
    if (longPressRef.current[id]) { clearTimeout(longPressRef.current[id]); longPressRef.current[id] = null; }
    // On tap (not long press), flip back if already flipped
    setFlipped(prev => {
      if (prev.has(id)) { const n = new Set(prev); n.delete(id); return n; }
      return prev;
    });
  }, []);

  const handleModuleClick = (mod: Module) => {
    if (flipped.has(mod.id)) return; // don't navigate when showing back
    if (mod.id === 'housing') setPropModal({ chain: HOUSING_CHAIN, tag: housingState });
    else if (mod.id === 'family') setPropModal({ chain: FAMILY_CHAIN, tag: parentsState || 'parents_alive' });
  };

  return (
    <>
      <div className="identity-pool">
        {modules.map(mod => (
          <div key={mod.id}
            className={`identity-module ${flipped.has(mod.id) ? 'flipped' : ''}`}
            onClick={() => handleModuleClick(mod)}
            onMouseDown={() => startLongPress(mod.id)}
            onMouseUp={() => endLongPress(mod.id)}
            onMouseLeave={() => { if (longPressRef.current[mod.id]) { clearTimeout(longPressRef.current[mod.id]); } }}
            onTouchStart={() => startLongPress(mod.id)}
            onTouchEnd={() => endLongPress(mod.id)}
            role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleModuleClick(mod); } }}
            title={mod.id === 'career' ? '长按查看详情' : '点击升级 / 长按查看详情'}
          >
            <div className="identity-front">
              <span className="identity-icon">{mod.icon}</span>
              <span className="identity-label">{mod.label}</span>
              {mod.sub && <span className="identity-sub">{mod.sub}</span>}
              {mod.dot !== 'none' && (
                <span className={`identity-dot ${mod.dot}`} />
              )}
              <span className="identity-hint">
                {mod.id === 'career' ? '长按详情' : '点击升级'}
              </span>
            </div>
            <div className="identity-back">
              <span className="identity-back-text">{mod.backText}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Property modal */}
      {propModal && (
        <PropertyActionModal
          visible={!!propModal}
          chain={propModal.chain}
          currentTag={propModal.tag}
          tags={tags}
          gameState={gameState}
          onClose={() => setPropModal(null)}
        />
      )}
    </>
  );
}
