// 感官底座 — 音效生成器。使用 Web Audio API OscillatorNode 合成全部音效，零 mp3 依赖。

let audioCtx: AudioContext | null = null;

function ctx(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume: number = 0.15,
  freqEnd?: number,
) {
  try {
    const c = ctx();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (freqEnd) osc.frequency.linearRampToValueAtTime(freqEnd, c.currentTime + duration);
    gain.gain.setValueAtTime(volume, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime);
    osc.stop(c.currentTime + duration);
  } catch {
    // audio context not ready — silent fallback
  }
}

// ──── 方案 A: 通用 UI 音效 ────

export function playClick() {
  playTone(800, 0.06, 'sine', 0.08);
}

export function playSuccess() {
  playTone(523, 0.1, 'sine', 0.12);
  setTimeout(() => playTone(659, 0.1, 'sine', 0.12), 80);
  setTimeout(() => playTone(784, 0.15, 'sine', 0.12), 160);
}

export function playError() {
  playTone(150, 0.15, 'triangle', 0.15, 80);
}

export function playModalOpen() {
  playTone(400, 0.1, 'sine', 0.06, 600);
}

export function playModalClose() {
  playTone(600, 0.08, 'sine', 0.05, 300);
}

export function playWarning() {
  playTone(440, 0.08, 'triangle', 0.08);
  setTimeout(() => playTone(440, 0.08, 'triangle', 0.08), 120);
}

// ──── 方案 B: 职业专属音效前缀 ────

export function playCareerPrefix(theme: string) {
  switch (theme) {
    case 'hacker':
      // Rapid keyboard-like ticks
      for (let i = 0; i < 5; i++) {
        setTimeout(() => playTone(1200 + Math.random() * 800, 0.03, 'square', 0.05), i * 30);
      }
      break;
    case 'wealthy':
      // Coin-like ding cascade
      playTone(1200, 0.08, 'sine', 0.1);
      setTimeout(() => playTone(1400, 0.08, 'sine', 0.1), 60);
      setTimeout(() => playTone(1600, 0.12, 'sine', 0.1), 120);
      break;
    case 'politician':
      // Stamp sound — low thud
      playTone(80, 0.12, 'triangle', 0.2);
      break;
    case 'artist':
      // Camera shutter
      playTone(800, 0.03, 'square', 0.06);
      setTimeout(() => playTone(1000, 0.03, 'square', 0.06), 40);
      break;
    case 'worker':
      // Hammer hit
      playTone(200, 0.1, 'triangle', 0.2, 60);
      break;
    default:
      break;
  }
}

export function playDrum() {
  playTone(60, 0.25, 'triangle', 0.25, 30);
}

export function playBell() {
  playTone(528, 0.5, 'sine', 0.15);
  setTimeout(() => playTone(264, 0.8, 'sine', 0.1), 300);
}

export function playCheer() {
  // Quick ascending notes
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => playTone(f, 0.1, 'sine', 0.08), i * 80);
  });
}

export function playTick(high: boolean = true) {
  playTone(high ? 1000 : 400, 0.04, 'sine', 0.06);
}
