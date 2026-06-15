// 感官底座 — 金色光柱从底部升起

export function goldenPillar(intensity: number = 1, duration: number = 800) {
  const pillar = document.createElement('div');
  const width = 60 + intensity * 20;
  pillar.style.cssText = `
    position:fixed;bottom:0;left:50%;transform:translateX(-50%);
    width:${width}px;height:0;pointer-events:none;z-index:9997;
    background:linear-gradient(to top, rgba(255,213,79,0.6), rgba(255,213,79,0));
    border-radius:${width}px ${width}px 0 0;
    transition:height ${duration}ms ease-out;
  `;
  document.body.appendChild(pillar);

  requestAnimationFrame(() => { pillar.style.height = `${200 + intensity * 80}px`; });

  return {
    cleanup: () => {
      pillar.style.opacity = '0';
      pillar.style.transition = 'height 200ms ease-in, opacity 200ms ease-in';
      pillar.style.height = '0';
      setTimeout(() => pillar.remove(), 200);
    },
    duration,
  };
}
