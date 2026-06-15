// (v5) Property action modal — event card selection → foresee → settlement
import { useState } from 'react';
import type { PropertyChain } from '../../utils/property_chains';
import { findCurrentState, type PropEvent } from '../../utils/property_chains';
import { stepForesee, stepExecute, type ForeseeResult, type EventDefinition } from '../../api';
import { useGameStore } from '../../stores/gameStore';
import ForeseeModal from '../ForeseeModal/ForeseeModal';
import './PropertyActionModal.css';

interface Props {
  visible: boolean; chain: PropertyChain | null; currentTag: string;
  tags: string[]; gameState: Record<string,unknown>; onClose: () => void;
}

function buildEventDef(e: PropEvent): EventDefinition {
  return {
    event_id: e.eid, event_name: e.name + (e.nextLabel ? ' → '+e.nextLabel : ''), risk_level: e.risk,
    time_cost_years: e.timeYears, iq_dependency: e.iqDep,
    time_config: { default_years: e.timeYears, min_years: Math.max(0.03,e.timeYears*0.3), max_years: Math.min(1.2,e.timeYears*3) },
  };
}

export default function PropertyActionModal({ visible, chain, currentTag, tags, gameState, onClose }: Props) {
  const gameId = useGameStore(s => s.gameId);
  const updateGameState = useGameStore(s => s.updateGameState);
  const [selectedEvent, setSelectedEvent] = useState<PropEvent | null>(null);
  const [showForesee, setShowForesee] = useState(false);
  const [settlement, setSettlement] = useState<{success:boolean;delta:string}|null>(null);
  const [loading, setLoading] = useState('');

  if (!visible || !chain) return null;

  const currentState = findCurrentState(chain, tags);
  const showParentEvents = chain.id === 'family' && tags.includes('has_parents');

  const allEvents: PropEvent[] = [];
  if (currentState?.events) allEvents.push(...currentState.events);
  if (showParentEvents && chain.parentEvents) allEvents.push(...chain.parentEvents);

  const sv = (gameState.s_vector as Record<string,number>) || {};
  const canAfford = (cost?: Record<string,number>) => !cost || Object.entries(cost).every(([k,v]) => (sv[k]||0) >= v);

  const showToast = useGameStore(s => s.showToast);

  const handleSelect = (e: PropEvent) => {
    if (!canAfford(e.cost)) {
      // v2: PA1 不可用操作点击反馈
      const missing = e.cost ? Object.entries(e.cost).filter(([k,v]) => (sv[k]||0) < v).map(([k,v]) => `${k}<${v}`).join(', ') : '';
      showToast(`条件不满足：${missing}`, 'error');
      return;
    }
    setSelectedEvent(e); setShowForesee(true);
  };

  const handleConfirm = async (eventDef: EventDefinition, effort: number, timeYears?: number) => {
    if (!gameId || !selectedEvent) return;
    setShowForesee(false); setLoading(selectedEvent.eid);
    try {
      const sNum = (gameState.step_number as number) || 0;
      const result = await stepExecute(gameId, selectedEvent.eid, effort, sNum, timeYears);
      updateGameState(result.state as Record<string,unknown>);
      setSettlement({ success: result.settlement?.success ?? true, delta: result.settlement?.delta_summary || '' });
    } catch { /* toast handled */ }
    setLoading('');
  };

  const handleClose = () => { setSelectedEvent(null); setSettlement(null); onClose(); };

  return (
    <div className="prop-modal-mask" onClick={handleClose}
      role="dialog" aria-modal="true" aria-label={chain?.label || '操作'}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); handleClose(); } }}>
      <div className="prop-modal animate-bounce-in" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="prop-modal-header">
          <span className="prop-modal-icon" aria-hidden="true">{chain.icon}</span>
          <span className="prop-modal-title">{chain.label}</span>
          <button className="prop-modal-close" onClick={handleClose}>✕</button>
        </div>

        {/* Current state */}
        <div className="prop-current-state">
          <span className="text-muted" style={{fontSize:10}}>当前</span>
          <span style={{fontSize:15,fontWeight:600}}>{currentState?.icon} {currentState?.label || '—'}</span>
          {showParentEvents && <span style={{fontSize:12,color:'#ffffff'}}>👴 父母健在</span>}
        </div>

        {/* Settlement result */}
        {settlement && (
          <div className="prop-settlement" style={{background: settlement.success ? 'rgba(102,187,106,.12)' : 'rgba(239,83,80,.12)', borderRadius:10, padding:12, marginBottom:10, textAlign:'center'}}>
            <span style={{fontSize:18,display:'block'}}>{settlement.success ? '✅' : '❌'}</span>
            <span style={{fontSize:12,color:'#ffffff'}}>{settlement.delta}</span>
            <button className="btn btn-sm btn-primary" style={{marginTop:8}} onClick={handleClose}>完成</button>
          </div>
        )}

        {/* Event cards or empty */}
        {!settlement && (
          <div className="prop-actions">
            <span className="text-muted" style={{fontSize:11,marginBottom:6,display:'block'}}>可选操作</span>
            {allEvents.length === 0 && <span className="text-muted" style={{fontSize:12}}>当前无可执行操作</span>}
            {allEvents.map(e => {
              const afford = canAfford(e.cost);
              return (
                <div key={e.eid}
                  className={`prop-action-card ${!afford ? 'prop-action-disabled' : ''}`}
                  onClick={() => handleSelect(e)}
                  role="button" tabIndex={afford ? 0 : undefined}
                  onKeyDown={(ev) => { if (afford && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); handleSelect(e); } }}
                >
                  <div className="prop-action-main">
                    <span className="prop-action-type">{e.isTransition ? '🔄' : '📋'}</span>
                    <div style={{flex:1}}>
                      <span className="prop-action-label">{e.name}{e.nextLabel ? ` → ${e.nextLabel}` : ''}</span>
                      <span className="prop-action-risk" style={{color: e.risk==='high'?'#ef5350':e.risk==='medium'?'#ffa726':'#66bb6a'}}>
                        {e.risk==='high'?'高风险':e.risk==='medium'?'中风险':'低风险'} · ⏱{e.timeYears}年
                      </span>
                    </div>
                    {!afford && e.cost && (
                      <span style={{fontSize:10,color:'#ef5350'}}>{Object.entries(e.cost).map(([k,v])=>`${k}<${v}`).join(' ')}</span>
                    )}
                    {loading === e.eid && <span className="prop-action-spinner">⟳</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Foresee modal */}
      {selectedEvent && (
        <ForeseeModal
          visible={showForesee}
          event={buildEventDef(selectedEvent)}
          gameId={gameId || ''}
          onConfirm={handleConfirm}
          onCancel={() => setShowForesee(false)}
        />
      )}
    </div>
  );
}
