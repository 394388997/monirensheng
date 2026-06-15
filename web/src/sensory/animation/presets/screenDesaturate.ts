// 感官底座 — 画面褪色

export function screenDesaturate(targetSaturation: number = 0.3, duration: number = 500) {
  const root = document.getElementById('root');
  if (!root) return { cleanup: () => {}, duration };

  const origFilter = root.style.filter;
  root.style.transition = `filter ${duration}ms ease-out`;
  root.style.filter = `saturate(${targetSaturation})`;

  return {
    cleanup: () => {
      root.style.transition = `filter 300ms ease-out`;
      root.style.filter = origFilter || 'saturate(1)';
      setTimeout(() => { root.style.transition = ''; }, 300);
    },
    duration,
  };
}
