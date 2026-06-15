// (v6) EventCard — IQ dependency + time range + consequence preview
import { useState, useEffect } from 'react';
import type { EventDefinition, ForeseeResult } from '../../api';
import { stepForesee } from '../../api';
import { useGameStore } from '../../stores/gameStore';
import { RISK_LABEL } from '../../utils/constants';
import './EventCard.css';

interface Props { event:EventDefinition; selected?:boolean; disabled?:boolean; compact?:boolean; onSelect?:(e:EventDefinition)=>void }

export default function EventCard({event,selected=false,disabled=false,compact=false,onSelect}:Props) {
  const gameId = useGameStore(s => s.gameId);
  const [preview, setPreview] = useState<ForeseeResult | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false); // v2: EC1

  // Fetch consequence preview on mount (effort=0.5 as baseline, silent)
  useEffect(() => {
    if (!gameId || !event.event_id) return;
    let cancelled = false;
    setPreviewLoading(true);
    setPreviewFailed(false);
    stepForesee(gameId, event.event_id, 0.5)
      .then(r => { if (!cancelled && r) setPreview(r); else if (!cancelled) setPreviewFailed(true); })
      .catch(() => { if (!cancelled) setPreviewFailed(true); })
      .finally(() => { if (!cancelled) setPreviewLoading(false); });
    return () => { cancelled = true; };
  }, [gameId, event.event_id]);

  const risk=event.risk_level||'low';
  const riskColors:Record<string,string>={low:'#66bb6a',medium:'#ffa726',high:'#ef5350'};
  const rc=riskColors[risk]||'#a0a0b0';
  const dep=event.iq_dependency??event.mechanics?.iq_dependency??0;
  const depPct=Math.round(dep*100);
  const depCl=dep>=0.7?'#ffd54f':dep>=0.3?'#4fc3f7':'#888';
  const depLabel=dep>=0.7?'🔑高智':dep>=0.3?'📘中智':'📖低智';
  const tc=event.time_config||{default_years:event.time_cost_years||0.4,min_years:(event.time_cost_years||0.4)*.3,max_years:(event.time_cost_years||0.4)*3};

  // Preview helpers
  const ratePct = preview ? Math.round((preview.success_rate || 0) * 100) : 0;
  const rateColor = ratePct >= 70 ? '#53d397' : ratePct >= 40 ? '#ffa726' : '#e94560';
  const deltaSuccess = preview?.yield_success || {};
  const deltaFail = preview?.yield_fail || {};
  const topSuccess = Object.entries(deltaSuccess).slice(0, 3);
  const topFail = Object.entries(deltaFail).slice(0, 3);

  if(compact) return (
    <div className={`event-card compact ${selected?'selected':''} ${disabled?'disabled':''}`} style={{borderLeftColor:rc}}
      onClick={()=>!disabled&&onSelect?.(event)}
      role="button" tabIndex={disabled ? undefined : 0}
      onKeyDown={(e) => { if (!disabled && (e.key === 'Enter' || e.key === ' ') && onSelect) { e.preventDefault(); onSelect(event); } }}>
      <span>{event.event_name}</span><span style={{color:rc,fontSize:12}}>{RISK_LABEL[risk]}</span>
      {preview && <span className={`evt-compact-rate ${ratePct>=60?'color-green':ratePct>=30?'color-yellow':'color-red'}`}>{ratePct}%</span>}
    </div>
  );

  return (
    <div className={`event-card ${selected?'selected':''} ${disabled?'disabled':''}`} style={{borderLeftColor:rc}}
      onClick={()=>!disabled&&onSelect?.(event)}
      role="button" tabIndex={disabled ? undefined : 0}
      onKeyDown={(e) => { if (!disabled && (e.key === 'Enter' || e.key === ' ') && onSelect) { e.preventDefault(); onSelect(event); } }}>
      <div className="event-header">
        <span className="event-name">{event.event_name}</span>
        <span className="event-risk-tag" style={{background:rc+'22',color:rc}}>{RISK_LABEL[risk]}</span>
      </div>
      {/* (v4) IQ dependency */}
      <div style={{display:'flex',alignItems:'center',gap:6,margin:'4px 0'}}>
        <span style={{fontSize:11,color:depCl}}>{depLabel}</span>
        <div style={{flex:1,height:4,background:'#2a2a4a',borderRadius:2}}><div style={{width:depPct+'%',height:'100%',background:depCl,borderRadius:2}}/></div>
      </div>
      {/* (v6) Consequence preview */}
      {previewLoading && (
        <div className="evt-preview-loading">
          <div className="skeleton" style={{height:8,marginBottom:4}} />
          <div className="skeleton" style={{height:8,width:'60%'}} />
        </div>
      )}
      {/* v2: EC1 预览获取失败提示 */}
      {!previewLoading && !preview && previewFailed && (
        <div className="evt-preview-failed">
          <span style={{fontSize:10,color:'var(--text-muted)'}}>⚠️ 无法获取预览</span>
        </div>
      )}
      {preview && (
        <div className="evt-preview">
          <div className="evt-rate-row">
            <span style={{fontSize:11,color:'var(--text-muted)'}}>预估值 (50%投入)</span>
            <div className="evt-rate-bar"><div className="evt-rate-fill" style={{width:`${ratePct}%`,background:rateColor}}/></div>
            <span style={{fontSize:12,fontWeight:600,color:rateColor}}>{ratePct}%</span>
          </div>
          {topSuccess.length > 0 && (
            <div className="evt-delta-row">
              <span style={{fontSize:11,color:'#66bb6a'}}>成功</span>
              {topSuccess.map(([k,v]) => (
                <span key={k} style={{fontSize:11,color:'#66bb6a'}}>{k}{v>=0?'+':''}{Math.round(v)}</span>
              ))}
            </div>
          )}
          {topFail.length > 0 && (
            <div className="evt-delta-row">
              <span style={{fontSize:11,color:'#ef5350'}}>失败</span>
              {topFail.map(([k,v]) => (
                <span key={k} style={{fontSize:11,color:'#ef5350'}}>{k}{v>=0?'+':''}{Math.round(v)}</span>
              ))}
            </div>
          )}
        </div>
      )}
      {/* (v4) Time range */}
      <div className="event-footer">
        <span style={{fontSize:12,color:'#e0e0e0'}}>⏱ {tc.min_years?.toFixed(1)}~{tc.max_years?.toFixed(1)}年 (建议{tc.default_years?.toFixed(1)}年)</span>
      </div>
    </div>
  );
}
