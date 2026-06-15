// (v4) API client — fetch + Zustand toast/loading

import { useGameStore } from '../stores/gameStore';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';  // 开发环境通过 Vite proxy 转发，生产环境通过 Pages Functions 代理

async function request<T>(path: string, opts: { method?: string; data?: Record<string,unknown>; showLoading?: boolean; errorMsg?: string } = {}): Promise<T> {
  const { method='GET', data={}, showLoading=true, errorMsg='请求失败' } = opts;
  if (showLoading) useGameStore.getState().showLoading();
  try {
    const fetchOpts: RequestInit = { method, headers: { 'Content-Type': 'application/json; charset=utf-8' } };
    if (method === 'POST') fetchOpts.body = JSON.stringify(data);
    const res = await fetch(`${BASE_URL}${path}`, fetchOpts);
    if (res.ok) return await res.json() as T;
    const err = await res.json().catch(()=>({detail:errorMsg}));
    useGameStore.getState().showToast(err.detail||errorMsg, 'error');
    throw new Error(err.detail||errorMsg);
  } catch (e:any) {
    const msg = e instanceof TypeError ? '网络连接失败' : e.message;
    if (showLoading) useGameStore.getState().showToast(msg, 'error');
    throw e;
  } finally { if (showLoading) useGameStore.getState().hideLoading(); }
}

// === Types ===
export interface CreateGameResponse { game_id: string; state: Record<string,unknown>; next_action: string }
export interface EventDefinition { event_id: string; event_name: string; risk_level?: string; time_cost_years?: number; pool?: string; time_config?: {default_years:number;min_years:number;max_years:number}; iq_dependency?: number; mechanics?:{iq_dependency:number}; [key:string]:unknown }
export interface ForeseeResult { success_rate: number; cost: Record<string,number>; yield_success: Record<string,number>; yield_fail: Record<string,number>; age_after: number; time_cost_years: number; crit_preview?: Record<string,number>|null; time_config?: Record<string,number>|null; graduation_info?: Record<string,unknown>|null; education_bonus?: {level:string;amount:number;dims:string[]}|null }
export interface SettlementResult { success: boolean; effort: number; event_name: string; delta_summary: string; crit_tier?: string; crit_multiplier?: number }
export interface Narration { text: string; emotion: string; generated_by: string; narrator_role: string; narrator_name: string; relationship: string }
export interface StepExecuteResponse { state: Record<string,unknown>; settlement: SettlementResult|null; narrations: Narration[]; micro_event: SettlementResult|null; stage_report: Record<string,unknown>|null; game_over: boolean; game_over_reason: string; crit_tier?: string; crit_multiplier?: number; parent_intervened?: boolean; graduation_reached?: boolean; graduation_info?: Record<string,unknown>|null; education_bonus?: {level:string;amount:number;dims:string[]}|null }
export interface SubmitIntentResponse { phase: string; candidates: EventDefinition[]|null; redline_event: EventDefinition|null; family_timer_warning: boolean; graduation_imminent?: boolean; years_remaining?: number|null; education_label?: string|null; years_required?: number|null }
export interface GaokaoForeseeResponse { success_rate:number; cost:Record<string,number>; yield_success:Record<string,number>; yield_fail:Record<string,number>; age_after:number; time_cost_years:number; tier_prediction:Record<string,unknown>|null }
export interface GaokaoExecuteResponse { state:Record<string,unknown>; school_tier:string; school_label:string; major:string; settlement:SettlementResult|null; narrations:Narration[]; game_over:boolean; game_over_reason:string; next_action:string; luck_multiplier?:number; iq_bonus?:number; effort_bonus?:number }
export interface SaveItem { game_id:string; character_name:string; seed:number; created_at:string; updated_at:string; is_finished:number }
export interface EventLogItem { event_id:string; event_name:string; age:number; effort:number; success:boolean; delta_summary:string; s_before?:Record<string,number>; s_after?:Record<string,number>; crit_tier?:string; crit_multiplier?:number }
export interface EndingResponse { character_name:string; final_age:number; life_summary:string; narrations:Narration[]; final_state:Record<string,number>; final_tags:string[]; event_count:number; seed:number }

// === API functions ===
export function createGame(name:string, background:string, sVector?:Record<string,number>, seed?:number):Promise<CreateGameResponse> {
  return request('/game/new',{method:'POST',data:{character_name:name,background,s_vector:sVector,seed:seed??null},errorMsg:'创建失败'});
}
export function getGameState(gameId:string) { return request<{state:Record<string,unknown>}>(`/game/state/${gameId}`).catch(()=>null); }
export function listSaves(limit=10) { return request<{saves:SaveItem[]}>(`/game/saves?limit=${limit}`,{showLoading:false}).catch(()=>({saves:[]})); }

// Gaokao
export function gaokaoForesee(gameId:string,effort:number,luckMultiplier:number=4.0) { return request<GaokaoForeseeResponse>('/game/gaokao/foresee',{method:'POST',data:{game_id:gameId,effort,luck_multiplier:luckMultiplier},showLoading:false}); }
export function gaokaoExecute(gameId:string,effort:number,luckMultiplier:number=4.0) { return request<GaokaoExecuteResponse>('/game/gaokao/execute',{method:'POST',data:{game_id:gameId,effort,luck_multiplier:luckMultiplier},errorMsg:'高考结算失败'}); }
export function gaokaoApply(gameId:string,schoolTier:string,major:string,careerAspirations:string[]=[]) {
  return request('/game/gaokao/apply',{method:'POST',data:{game_id:gameId,school_tier:schoolTier,major,career_aspirations:careerAspirations},errorMsg:'提交志愿失败'});
}
// (v7) 手动填写实际录取学校
export function setManualSchool(gameId:string,schoolName:string,schoolTier:string) {
  return request('/game/gaokao/set-manual-school',{method:'POST',data:{game_id:gameId,manual_school_name:schoolName,manual_school_tier:schoolTier},errorMsg:'保存学校失败'});
}

// Main loop
export function submitIntent(gameId:string,intent:string) { return request<SubmitIntentResponse>('/game/step/intent',{method:'POST',data:{game_id:gameId,intent},errorMsg:'获取事件失败'}); }
export function stepForesee(gameId:string,eventId:string,effort:number,timeYears?:number) {
  const data:Record<string,unknown>={game_id:gameId,event_id:eventId,effort};if(timeYears!=null)data.time_years=timeYears;
  return request<ForeseeResult>('/game/step/foresee',{method:'POST',data,showLoading:false});
}
export function stepExecute(gameId:string,eventId:string,effort:number,clientStepNumber:number,timeYears?:number) {
  const data:Record<string,unknown>={game_id:gameId,event_id:eventId,effort,client_step_number:clientStepNumber};if(timeYears!=null)data.time_years=timeYears;
  return request<StepExecuteResponse>('/game/step/execute',{method:'POST',data,errorMsg:'结算失败'});
}

// Replay
export function getEventLog(gameId:string,limit=20,offset=0) { return request<{logs:EventLogItem[];total:number}>(`/replay/log/${gameId}?limit=${limit}&offset=${offset}`,{showLoading:offset===0}); }
export function getEnding(gameId:string) { return request<EndingResponse>(`/replay/ending/${gameId}`,{errorMsg:'获取结局失败'}); }
export function getNarrations(gameId:string) { return request<Narration[]>(`/replay/narrations/${gameId}`,{showLoading:false}).catch(()=>[]); }

// (v4) 学历系统
export interface EducationOptions { education:string; student_category:string; categories:Record<string,{name:string;careers:string[]}> }
export function educationOptions(gameId:string) { return request<EducationOptions>(`/game/education/options/${gameId}`,{showLoading:false}); }
export function educationEnroll(gameId:string,studentCategory:string,major:string) {
  return request('/game/education/enroll',{method:'POST',data:{game_id:gameId,student_category:studentCategory,major},errorMsg:'入学失败'});
}
export function educationGraduate(gameId:string,choice:'study'|'work',opts?:{newCategory?:string;careerId?:string;educationLevel?:string;promoteToTag?:string}) {
  return request('/game/education/graduate',{method:'POST',data:{game_id:gameId,choice,...opts},errorMsg:'操作失败'});
}
