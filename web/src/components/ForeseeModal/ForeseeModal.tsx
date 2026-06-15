// (v4) ForeseeModal — effort slider + time slider + crit preview
import { useState, useEffect, useRef, useCallback } from 'react';
import type { EventDefinition, ForeseeResult } from '../../api';
import { DIM_KEYS, DIM_ICONS, DIM_LABELS, EDUCATION } from '../../utils/constants';
import './ForeseeModal.css';

interface Props {
  visible: boolean; event: EventDefinition|null; gameId: string;
  onConfirm: (event:EventDefinition,effort:number,timeYears:number)=>void; onCancel: ()=>void;
}

export default function ForeseeModal({visible,event,gameId,onConfirm,onCancel}:Props) {
  const [effort,setEffort]=useState(0.5);
  const [timeYrs,setTimeYrs]=useState(0.4);
  const [foreseeData,setForesee]=useState<ForeseeResult|null>(null);
  const [loading,setLoading]=useState(false);
  const debounce=useRef<ReturnType<typeof setTimeout>|null>(null);

  const tc = event?.time_config || {default_years:0.4,min_years:0.1,max_years:1.2};
  const tDef=tc.default_years,tMin=tc.min_years,tMax=tc.max_years;

  useEffect(()=>{if(visible){setEffort(0.5);setTimeYrs(tDef);setForesee(null)}},[visible,tDef]);

  const fetch=useCallback(async(eff:number,tm:number)=>{
    if(!gameId||!event?.event_id)return; setLoading(true);
    try{const {stepForesee}=await import('../../api');const d=await stepForesee(gameId,event.event_id,eff,tm);setForesee(d)}catch{}
    setLoading(false);
  },[gameId,event]);

  useEffect(()=>{if(visible&&event)fetch(effort,timeYrs)},[visible,event]); // eslint-disable-line

  const onEffort=(e:React.ChangeEvent<HTMLInputElement>)=>{const v=parseFloat(e.target.value);setEffort(v);if(debounce.current)clearTimeout(debounce.current);debounce.current=setTimeout(()=>fetch(v,timeYrs),300)};
  const onTime=(e:React.ChangeEvent<HTMLInputElement>)=>{const v=parseFloat(e.target.value);setTimeYrs(v);if(debounce.current)clearTimeout(debounce.current);debounce.current=setTimeout(()=>fetch(effort,v),300)};

  const rate=foreseeData?.success_rate??0;
  const rateColor=rate>=0.7?'#53d397':rate>=0.4?'#ffa726':'#e94560';
  const cp=foreseeData?.crit_preview;
  const critBolts=cp?.base_rate?Math.min(5,Math.ceil(cp.base_rate*5)):0;
  const tmRatio=timeYrs/tDef;
  const tColor=tmRatio<0.7?'#e94560':tmRatio<1?'#ffa726':tmRatio>1.8?'#53d397':'#4fc3f7';
  const tDesc=tmRatio<0.7?'极限压缩':tmRatio<1?'仓促应对':tmRatio>1.8?'充分投入':tmRatio>1?'从容准备':'按计划';

  if(!visible||!event)return null;

  return (
    <div className="foresee-mask" onClick={onCancel}>
      <div className="foresee-modal animate-slide-up" onClick={e=>e.stopPropagation()} style={{maxHeight:'90vh',overflowY:'auto'}}>
        <div className="modal-header"><span className="modal-title">⚡ {event.event_name}</span><span className="modal-close" onClick={onCancel}>✕</span></div>
        {loading&&[1,2,3,4].map(i=><div key={i} className="skeleton-bar" style={{width:`${60+i*10}%`,height:12,margin:4,borderRadius:4,background:'#2a2a4a'}}/>)}
        {!loading&&foreseeData&&<>
          {/* Rate gauge */}
          <div className="foresee-section"><span className="section-label">📊 成功率</span>
            <div className="rate-bar-wrap"><div className="rate-bar" style={{background:'#2a2a4a',height:16,borderRadius:8,overflow:'hidden',flex:1}}><div style={{width:`${rate*100}%`,height:'100%',background:rateColor,borderRadius:8,transition:'width .3s'}}/></div><span style={{color:rateColor,fontWeight:'bold'}}>{(rate*100).toFixed(0)}%</span></div>
          </div>
          {/* (v4) Crit preview */}
          {cp&&<div className="foresee-section">
            <span className="section-label">⚡ 暴击潜力 {(cp.luck_bonus||0) > 0 ? <span style={{color:'#ffd54f',fontSize:11}}>🍀 幸运+{((cp.luck_bonus||0)*100).toFixed(0)}%</span> : ''}</span>
            <div style={{display:'flex',gap:2}}>{'⚡'.repeat(critBolts)}{'⚡'.repeat(5-critBolts).split('').map((_,i)=><span key={i} style={{opacity:.2}}>⚡</span>)}</div>
            <div style={{fontSize:12,color:'#ffffff',marginTop:4}}>
              <span>小暴2x: {((cp.minor_prob||0)*100).toFixed(1)}%</span>{' '}
              <span>中暴4x: {((cp.major_prob||0)*100).toFixed(1)}%</span>{' '}
              <span>完美8x: {((cp.perfect_prob||0)*100).toFixed(1)}%</span>
            </div>
          </div>}
          {/* Cost/Yield */}
          {foreseeData.cost&&Object.keys(foreseeData.cost).some(k=>foreseeData.cost[k])&&<div className="foresee-section"><span className="section-label">📉 必然代价</span><div className="delta-list">{DIM_KEYS.map(k=>{const v=foreseeData.cost[k];if(!v)return null;return <span key={k} className="delta-item delta-negative">{DIM_ICONS[k]} {v.toFixed(1)}</span>})}</div></div>}
          {foreseeData.yield_success&&Object.keys(foreseeData.yield_success).some(k=>foreseeData.yield_success[k])&&<div className="foresee-section"><span className="section-label">✅ 成功预期{cp?' × 暴击可能':''}</span><div className="delta-list">{DIM_KEYS.map(k=>{const v=foreseeData.yield_success[k];if(!v)return null;return <span key={k} className="delta-item delta-positive">{DIM_ICONS[k]} +{v.toFixed(1)}~{(v*8).toFixed(1)}</span>})}</div></div>}
          {/* (v6) 学历加成提示 */}
          {foreseeData.education_bonus&&<div className="foresee-section" style={{background:'rgba(186,104,200,.12)',border:'1px solid rgba(186,104,200,.3)',borderRadius:8,padding:'8px 12px'}}><span className="section-label" style={{color:'#ba68c8'}}>🎓 学历加成</span><span style={{fontSize:13,color:'#e0d0f0'}}>{EDUCATION[foreseeData.education_bonus.level]||foreseeData.education_bonus.level} · 每维度 +{foreseeData.education_bonus.amount}（{foreseeData.education_bonus.dims.map(d=>DIM_LABELS[d]||d).join('、')}）</span></div>}
          {foreseeData.yield_fail&&Object.keys(foreseeData.yield_fail).some(k=>foreseeData.yield_fail[k])&&<div className="foresee-section"><span className="section-label">❌ 失败预期</span><div className="delta-list">{DIM_KEYS.map(k=>{const v=foreseeData.yield_fail[k];if(!v)return null;return <span key={k} className="delta-item delta-negative">{DIM_ICONS[k]} {v.toFixed(1)}</span>})}</div></div>}
          <div className="foresee-section"><span className="section-label">⏱ 预计消耗</span><span>{foreseeData.time_cost_years?.toFixed(1)}年 · 结束后约 {foreseeData.age_after?.toFixed(1)}岁</span></div>
        </>}

        {/* v2: FM1 滑块含义说明 */}
        <div className="foresee-guide">
          <span className="foresee-guide-text">💪 投入度越高，成功率越高，但消耗也越大 · ⏱ 时间越长，准备越充分，但年岁不等人</span>
        </div>

        {/* (v2) Time slider */}
        <div className="effort-slider-wrap">
          <span className="effort-label" style={{color:tColor}}>⏱ 时长 · {timeYrs.toFixed(2)}年</span>
          <input type="range" min={tMin} max={tMax} step={0.05} value={timeYrs} onChange={onTime} style={{width:'100%'}}/>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'#e0e0e0'}}><span>{tMin}</span><span style={{color:'#4fc3f7'}}>{tDef}</span><span>{tMax}</span></div>
          <span style={{fontSize:12,color:tColor}}>"{tDesc}"</span>
        </div>

        {/* Effort slider */}
        <div className="effort-slider-wrap">
          <span className="effort-label">💪 投入度 · {(effort*100).toFixed(0)}%</span>
          <input type="range" min={0.1} max={1.0} step={0.1} value={effort} onChange={onEffort} style={{width:'100%'}}/>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'#e0e0e0'}}><span>敷衍</span><span>正常</span><span>拼命</span></div>
        </div>

        <div className="modal-buttons">
          <button className="btn btn-secondary" onClick={onCancel}>返回重选</button>
          <button className="btn btn-primary" disabled={loading} onClick={()=>onConfirm(event,effort,timeYrs)}>⚡ 确认执行</button>
        </div>
      </div>
    </div>
  );
}
