// 感官底座 — 动画调度器。管理并行动画 ≤3，排队等待。

type AnimFn = () => { cleanup: () => void; duration: number };

const MAX_PARALLEL = 3;
let active = 0;
const queue: AnimFn[] = [];

function tick() {
  while (active < MAX_PARALLEL && queue.length > 0) {
    const fn = queue.shift()!;
    active++;
    const { cleanup, duration } = fn();
    setTimeout(() => {
      cleanup();
      active--;
      tick();
    }, duration);
  }
}

export function playAnimation(fn: AnimFn): void {
  queue.push(fn);
  tick();
}

export function clearAllAnimations(): void {
  queue.length = 0;
}

export function activeCount(): number {
  return active;
}
