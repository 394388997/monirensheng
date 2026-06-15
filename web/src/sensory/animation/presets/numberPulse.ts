// 感官底座 — 数字缩放脉冲

export function numberPulse(element: HTMLElement, intensity: number = 1, duration: number = 400) {
  const origTransform = element.style.transform;
  const origTransition = element.style.transition;

  element.style.transition = `transform ${duration * 0.3}ms ease-out`;
  element.style.transform = `scale(${1 + intensity * 0.15})`;

  setTimeout(() => {
    element.style.transform = 'scale(1)';
  }, duration * 0.3);

  return {
    cleanup: () => {
      element.style.transform = origTransform;
      element.style.transition = origTransition;
    },
    duration,
  };
}
