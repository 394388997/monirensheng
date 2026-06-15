// 感官底座 — 震屏动画

export function screenShake(intensity: number = 3, duration: number = 400) {
  const root = document.getElementById('root');
  if (!root) return { cleanup: () => {}, duration };

  const origTransform = root.style.transform;
  const keyframes = [
    { transform: `translateX(0)` },
    { transform: `translateX(-${intensity}px)` },
    { transform: `translateX(${intensity}px)` },
    { transform: `translateX(-${intensity * 0.7}px)` },
    { transform: `translateX(${intensity * 0.7}px)` },
    { transform: `translateX(0)` },
  ];

  const anim = root.animate(keyframes, { duration, easing: 'ease-out', iterations: 1 });

  return {
    cleanup: () => {
      anim.cancel();
      root.style.transform = origTransform;
    },
    duration,
  };
}
