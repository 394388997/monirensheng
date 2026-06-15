// 感官底座 — Canvas 彩带/彩纸飘落

interface ConfettiPiece {
  x: number; y: number;
  vx: number; vy: number;
  rotation: number; rotSpeed: number;
  color: string; w: number; h: number;
  life: number;
}

export function confetti(
  intensity: number = 3,
  duration: number = 3000,
  themed?: { primaryColor: string; secondaryColor: string },
) {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9996';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d')!;
  const count = Math.min(60 + intensity * 30, 200);
  const colors = themed
    ? [themed.primaryColor, themed.secondaryColor, '#FFFFFF']
    : ['#FFD700', '#FF6B6B', '#4FC3F7', '#66BB6A', '#FFA726', '#BA68C8'];
  const pieces: ConfettiPiece[] = [];

  for (let i = 0; i < count; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.5,
      vx: (Math.random() - 0.5) * 4,
      vy: 2 + Math.random() * 5,
      rotation: Math.random() * 360,
      rotSpeed: (Math.random() - 0.5) * 10,
      color: colors[Math.floor(Math.random() * colors.length)],
      w: 6 + Math.random() * 8,
      h: 10 + Math.random() * 16,
      life: 1,
    });
  }

  let frameId: number;
  const start = performance.now();

  const loop = () => {
    const elapsed = performance.now() - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.rotation += p.rotSpeed;
      p.life = Math.max(0, 1 - elapsed / duration);

      if (p.y > canvas.height + 40) {
        p.y = -20;
        p.x = Math.random() * canvas.width;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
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
