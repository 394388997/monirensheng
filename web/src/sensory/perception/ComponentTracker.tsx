// 感官底座 — 组件挂载/卸载追踪器。通过 React context 暴露 register/unregister。

import { createContext, useContext, useEffect, type ReactNode } from 'react';

type MountCallback = (componentName: string) => void;
type UnmountCallback = (componentName: string) => void;

interface TrackerAPI {
  register: (name: string) => void;
  unregister: (name: string) => void;
}

const TrackerContext = createContext<TrackerAPI | null>(null);

export function ComponentTrackerProvider({
  onMount,
  onUnmount,
  children,
}: {
  onMount: MountCallback;
  onUnmount: UnmountCallback;
  children: ReactNode;
}) {
  const api: TrackerAPI = {
    register: (name) => onMount(name),
    unregister: (name) => onUnmount(name),
  };

  return (
    <TrackerContext.Provider value={api}>
      {children}
    </TrackerContext.Provider>
  );
}

/**
 * 组件调用此 hook 注册自身，底座可感知其挂载/卸载。
 * 用法：useSensoryTrack('GameRedlineView')
 */
export function useSensoryTrack(componentName: string): void {
  const tracker = useContext(TrackerContext);
  useEffect(() => {
    if (!tracker) return;
    tracker.register(componentName);
    return () => tracker.unregister(componentName);
  }, [tracker, componentName]);
}
