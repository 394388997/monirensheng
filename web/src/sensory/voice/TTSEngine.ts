// 感官底座 — TTS 引擎。封装 Web Speech API + P0/P1/P2 优先级队列。

import type { VoiceTheme } from './VoiceThemes';

interface VoiceRequest {
  text: string;
  priority: 0 | 1 | 2;
  theme?: VoiceTheme;
}

const MAX_QUEUE = 3;
const GLOBAL_COOLDOWN = 3000; // 两次朗读最小间隔
const queue: VoiceRequest[] = [];
let speaking = false;
let lastSpeakTime = 0;

export function speak(text: string, priority: 0 | 1 | 2, theme?: VoiceTheme): void {
  if (!text || text.length === 0) return;

  // P2 直接丢弃 — 太频繁
  if (priority === 2) return;

  // 全局冷却：非 P0 在 3 秒内不重复朗读
  const now = Date.now();
  if (priority !== 0 && now - lastSpeakTime < GLOBAL_COOLDOWN) return;

  const req: VoiceRequest = { text, priority, theme };

  // P0: 打断当前朗读
  if (priority === 0) {
    window.speechSynthesis.cancel();
    speaking = false;
    queue.length = 0;
    lastSpeakTime = now;
    utter(req);
    return;
  }

  // P1: 排队
  if (queue.length >= MAX_QUEUE) return;
  queue.push(req);
  processQueue();
}

function processQueue(): void {
  if (speaking || queue.length === 0) return;
  const next = queue.shift()!;
  utter(next);
}

function utter(req: VoiceRequest): void {
  const utterance = new SpeechSynthesisUtterance(req.text);

  if (req.theme) {
    utterance.pitch = req.theme.pitch;
    utterance.rate = req.theme.rate;
    if (req.theme.volume !== undefined) utterance.volume = req.theme.volume;
  }

  // Use a Chinese voice if available
  const voices = window.speechSynthesis.getVoices();
  const zhVoice = voices.find(v => v.lang.startsWith('zh'));
  if (zhVoice) utterance.voice = zhVoice;

  speaking = true;
  utterance.onend = () => {
    speaking = false;
    processQueue();
  };
  utterance.onerror = () => {
    speaking = false;
    processQueue();
  };

  window.speechSynthesis.speak(utterance);
}

export function stopAll(): void {
  window.speechSynthesis.cancel();
  queue.length = 0;
  speaking = false;
}

export function isSpeaking(): boolean {
  return speaking;
}
