// 感官底座 — 屏幕边缘裂纹蔓延。使用 CSS clip-path 模拟裂纹。

export function edgeCrack(intensity: number = 2, duration: number = 3000) {
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position:fixed;inset:0;pointer-events:none;z-index:9997;
    background:rgba(0,0,0,0);
    transition: background ${duration}ms ease-in;
  `;
  document.body.appendChild(overlay);

  // Simulate crack with 4 corner shadows converging inward
  const corners = document.createElement('div');
  corners.style.cssText = `
    position:fixed;inset:0;pointer-events:none;z-index:9997;
    background:
      radial-gradient(ellipse at 0% 0%, rgba(0,0,0,0.8) 0%, transparent 60%),
      radial-gradient(ellipse at 100% 0%, rgba(0,0,0,0.8) 0%, transparent 60%),
      radial-gradient(ellipse at 0% 100%, rgba(0,0,0,0.8) 0%, transparent 60%),
      radial-gradient(ellipse at 100% 100%, rgba(0,0,0,0.8) 0%, transparent 60%);
    opacity:0;
    transition: opacity ${duration}ms ease-in;
  `;
  document.body.appendChild(corners);

  requestAnimationFrame(() => {
    corners.style.opacity = String(intensity * 0.4);
    overlay.style.background = 'rgba(0,0,0,0.15)';
  });

  return {
    cleanup: () => {
      corners.style.transition = 'opacity 500ms ease-out';
      corners.style.opacity = '0';
      overlay.style.transition = 'background 500ms ease-out';
      overlay.style.background = 'rgba(0,0,0,0)';
      setTimeout(() => { corners.remove(); overlay.remove(); }, 500);
    },
    duration,
  };
}
