// 感官底座 — Canvas 粒子爆炸。使用 emoji/字符作为粒子（零 PNG 依赖）。

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  char: string; color: string; size: number;
}

export function particleBurst(
  intensity: number = 3,
  duration: number = 1500,
  themed?: { primaryColor: string; secondaryColor: string; particleChar: string },
) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9996';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d')!;
  const count = Math.min(40 + intensity * 30, 200);
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  const chars = themed?.particleChar || '✦';
  const colors = themed
    ? [themed.primaryColor, themed.secondaryColor]
    : ['#FFD700', '#FF6B6B', '#4FC3F7', '#66BB6A', '#FFA726'];
  const particles: Particle[] = [];

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (2 + Math.random() * 6) * intensity;
    particles.push({
      x: cx + (Math.random() - 0.5) * 100,
      y: cy + (Math.random() - 0.5) * 100,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      life: 1,
      maxLife: 0.5 + Math.random() * 0.5,
      char: chars[Math.floor(Math.random() * chars.length)] || '✦',
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 12 + Math.random() * 18,
    });
  }

  let frameId: number;
  const start = performance.now();

  const loop = () => {
    const elapsed = performance.now() - start;
    const dt = 16 / 1000;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const p of particles) {
      p.vy += 3 * dt; // gravity
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.life -= dt / p.maxLife;

      if (p.life > 0) {
        const alpha = p.life;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `${p.size}px sans-serif`;
        ctx.fillStyle = p.color;
        ctx.fillText(p.char, p.x, p.y);
        ctx.restore();
      }
    }

    if (elapsed < duration) {
      frameId = requestAnimationFrame(loop);
    } else {
      canvas.remove();
    }
  };

  frameId = requestAnimationFrame(loop);

  return {
    cleanup: () => {
      cancelAnimationFrame(frameId);
      canvas.remove();
    },
    duration,
  };
}
