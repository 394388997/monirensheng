// (v5) StatPanel — compact stats + clickable property tiles
import { useState } from 'react';
import { DIMENSIONS, EDUCATION, CATEGORIES } from '../../utils/constants';
import { CAREER_STAGES } from '../../utils/career_stages';
import type { PropertyChain } from '../../utils/property_chains';
import { FAMILY_CHAIN, HOUSING_CHAIN, VEHICLE_CHAIN } from '../../utils/property_chains';
import PropertyActionModal from '../PropertyActionModal/PropertyActionModal';
import './StatPanel.css';

function careerName(tag: string): string {
  if (!tag?.startsWith('career:')) return tag || '待业';
  for (const [, data] of Object.entries(CAREER_STAGES)) {
    for (const s of data.stages) { if (s.tag === tag) return `${data.name}·${s.title}`; }
  }
  const parts = tag.replace('career:', '').split(':');
  if (parts.length >= 2 && !isNaN(parseInt(parts[parts.length-1]))) {
    const cid = parts.slice(0,-1).join(':'); const lv = parseInt(parts[parts.length-1]);
    const cd = CAREER_STAGES[cid];
    if (cd?.stages[lv]) return `${cd.name}·${cd.stages[lv].title}`;
  }
  return tag;
}

const housingLabels: Record<string,string> = { renting:'租房', has_apartment:'公寓', has_house:'有房', has_villa:'别墅' };
const vehicleLabels: Record<string,string> = { no_car:'无车', has_car:'有车', has_luxury_car:'豪车' };
const parentsLabels: Record<string,string> = { parents_alive:'父母健在', parents_aging:'父母年迈', parents_ill:'父母抱恙', parents_critical:'父母病重' };

function findFamilyState(tags: string[]): string {
  for (const s of FAMILY_CHAIN.states.reverse()) { if (s.tag && tags.includes(s.tag)) return s.icon+' '+s.label; }
  return '🧑 单身';
}
function hasParents(tags: string[]): boolean {
  return tags.includes('has_parents');
}

// (v5) compact dims: short key + value only, no icon
const COMPACT_DIMS = [
  { key:'W', color:'#ffd54f' },
  { key:'S_val', color:'#4fc3f7' },
  { key:'T', color:'#ba68c8' },
  { key:'E', color:'#ef5350' },
  { key:'I', color:'#66bb6a' },
];

interface Props {
  name:string; age:number; sVector:Record<string,number>; tags?:string[];
  careerLevel?:string; housingState?:string; vehicleState?:string;
  familyState?:string; parentsState?:string; education?:string; studentCategory?:string;
  compact?:boolean; gameState?:Record<string,unknown>;
}

export default function StatPanel({name,age,sVector:sv={},tags=[],careerLevel='',housingState='',vehicleState='',familyState='',parentsState='',education='',studentCategory='',compact=false,gameState={}}:Props) {
  const [expanded, setExpanded] = useState(true);
  const [propModal, setPropModal] = useState<PropertyChain | null>(null);
  const [propTag, setPropTag] = useState('');

  const openProperty = (chain: PropertyChain, tag: string) => {
    setPropModal(chain); setPropTag(tag);
  };

  // (v5) compact: 纯数值，一行
  if (compact) return (
    <div className="stat-panel compact">
      <span className="compact-name">{name} {age.toFixed(1)}岁</span>
      <span className="compact-sep">|</span>
      {COMPACT_DIMS.map(d=>(
        <span key={d.key} className="compact-stat" style={{color:d.color}}>
          {d.key}{Math.round(sv[d.key]||0)}
        </span>
      ))}
      <span className="compact-sep">|</span>
      <span className="iq-badge-compact">IQ {Math.round(sv.IQ||50)}</span>
    </div>
  );

  return (
    <div className="stat-panel card">
      {/* Header */}
      <div className="sp-header" onClick={() => setExpanded(!expanded)}
        role="button" tabIndex={0} aria-expanded={expanded}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(!expanded); } }}>
        <span className="sp-name">👤 {name} · {age.toFixed(1)}岁</span>
        <span className="sp-iq">📚 IQ {Math.round(sv.IQ||50)}</span>
        <span className="sp-toggle">{expanded ? '▾' : '▸'}</span>
      </div>

      {/* Compact stats bar — 5 dim bars */}
      {expanded && (
        <div className="sp-stats-bar">
          {DIMENSIONS.filter(d=>!d.isStatic).map(d=>{
            const v = sv[d.key]||0;
            return <div key={d.key} className="sp-stat-mini">
              <span className="sp-stat-icon">{d.icon}</span>
              <div className="sp-stat-track"><div className="sp-stat-fill" style={{width:`${Math.max(0,Math.min(100,v))}%`,background:d.color}}/></div>
              <span className="sp-stat-num" style={{color:d.color}}>{Math.round(v)}</span>
            </div>;
          })}
        </div>
      )}

      {/* 去重后仅保留不重复的可点击属性：🚗车辆 + 👴父母（其余在 IdentityPool） */}
      <div className="sp-properties">
        <div className="sp-prop-row">
          <div className="sp-prop-tile sp-prop-clickable" onClick={() => openProperty(VEHICLE_CHAIN, vehicleState)}
            role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openProperty(VEHICLE_CHAIN, vehicleState); } }}>
            <span className="sp-prop-icon" aria-hidden="true">🚗</span>
            <div className="sp-prop-info">
              <span className="sp-prop-label">车辆</span>
              <span className="sp-prop-value">{vehicleLabels[vehicleState] || '无车'}</span>
            </div>
            <span className="sp-prop-arrow">→</span>
          </div>
          <div className="sp-prop-tile sp-prop-clickable" onClick={() => openProperty(FAMILY_CHAIN, parentsState || 'parents_alive')}
            role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openProperty(FAMILY_CHAIN, parentsState || 'parents_alive'); } }}>
            <span className="sp-prop-icon" aria-hidden="true">👴</span>
            <div className="sp-prop-info">
              <span className="sp-prop-label">父母</span>
              <span className="sp-prop-value">{parentsLabels[parentsState] || (hasParents(tags) ? '父母健在' : '无')}</span>
            </div>
            <span className="sp-prop-arrow">→</span>
          </div>
        </div>
      </div>

      {/* Tags */}
      {tags.length > 0 && expanded && (
        <div className="sp-tags">{tags.filter(t=>!t.startsWith('career:')||t===careerLevel).slice(0,6).map((t,i)=><span key={i} className="sp-tag">{t}</span>)}</div>
      )}

      {/* Property Action Modal */}
      <PropertyActionModal
        visible={!!propModal}
        chain={propModal}
        currentTag={propTag}
        tags={tags}
        gameState={gameState}
        onClose={() => setPropModal(null)}
      />
    </div>
  );
}
