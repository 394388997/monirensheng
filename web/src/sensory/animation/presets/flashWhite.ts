// 感官底座 — 全屏白色闪光

export function flashWhite(duration: number = 300) {
  const overlay = document.createElement('div');
  overlay.style.cssText = `position:fixed;inset:0;background:#fff;z-index:99999;pointer-events:none;opacity:0.6`;
  document.body.appendChild(overlay);

  const anim = overlay.animate(
    [{ opacity: '0.6' }, { opacity: '0' }],
    { duration, easing: 'ease-out', fill: 'forwards' },
  );

  return {
    cleanup: () => {
      anim.cancel();
      overlay.remove();
    },
    duration,
  };
}
