// 感官底座 — Zustand store 订阅器。监听 careerLevel 变化触发晋升动画。

import type { StoreApi } from 'zustand';

type CareerChangeCallback = (newLevel: string, oldLevel: string) => void;

let unsubscribe: (() => void) | null = null;
let prevCareerLevel: string | null = null;

export function startStoreWatcher(
  store: StoreApi<unknown>,
  onCareerChange: CareerChangeCallback,
): void {
  stopStoreWatcher();

  const getCareerLevel = (state: unknown): string => {
    const gs = (state as Record<string, unknown>)?.gameState as Record<string, unknown> || {};
    return (gs.career_level as string) || '';
  };

  prevCareerLevel = getCareerLevel(store.getState());

  unsubscribe = store.subscribe((state) => {
    const gs = (state as Record<string, unknown>)?.gameState as Record<string, unknown> || {};
    const current = (gs.career_level as string) || '';
    if (current && prevCareerLevel && current !== prevCareerLevel) {
      onCareerChange(current, prevCareerLevel!);
    }
    prevCareerLevel = current;
  });
}

export function stopStoreWatcher(): void {
  unsubscribe?.();
  unsubscribe = null;
  prevCareerLevel = null;
}
