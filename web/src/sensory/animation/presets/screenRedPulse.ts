// 感官底座 — 屏幕边缘红光呼吸。持续直到手动清除。

let activeOverlay: HTMLDivElement | null = null;

export function screenRedPulse(intensity: number = 3): { cleanup: () => void; duration: number } {
  // Remove previous if any
  if (activeOverlay) activeOverlay.remove();

  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position:fixed;inset:0;pointer-events:none;z-index:9998;
    box-shadow: inset 0 0 ${20 * intensity}px rgba(239,83,80,0.4);
    transition: box-shadow 0.5s;
  `;
  document.body.appendChild(overlay);
  activeOverlay = overlay;

  // Pulse loop
  let running = true;
  const pulse = () => {
    if (!running) return;
    overlay.style.boxShadow = `inset 0 0 ${20 * intensity}px rgba(239,83,80,0.6)`;
    setTimeout(() => {
      overlay.style.boxShadow = `inset 0 0 ${20 * intensity}px rgba(239,83,80,0.2)`;
      if (running) setTimeout(pulse, 600);
    }, 600);
  };
  pulse();

  return {
    cleanup: () => {
      running = false;
      overlay.remove();
      activeOverlay = null;
    },
    duration: Infinity, // persistent
  };
}
