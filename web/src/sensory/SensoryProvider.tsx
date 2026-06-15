// 感官底座 — 根容器。被动监听文本/状态变化，自动触发动画和语音。
// v3: ref 稳定化回调，避免 gameState 变化导致观察者重启。

import { useEffect, useRef, useCallback, type ReactNode } from 'react';
import { useGameStore } from '../stores/gameStore';
import { SENSORY_RULES } from './sensoryMap';
import { resolveTheme, VOICE_THEMES } from './voice/VoiceThemes';
import { resolveParticleTheme } from './animation/ThemeParticles';
import { playAnimation } from './animation/AnimationEngine';
import { screenShake } from './animation/presets/screenShake';
import { flashWhite } from './animation/presets/flashWhite';
import { screenRedPulse } from './animation/presets/screenRedPulse';
import { screenDesaturate } from './animation/presets/screenDesaturate';
import { particleBurst } from './animation/presets/particleBurst';
import { confetti } from './animation/presets/confetti';
import { goldenPillar } from './animation/presets/goldenPillar';
import { edgeCrack } from './animation/presets/edgeCrack';
import { speak } from './voice/TTSEngine';
import * as Sound from './voice/SoundPrefix';
import { startKeywordObserver, stopKeywordObserver } from './perception/KeywordObserver';
import { startStoreWatcher, stopStoreWatcher } from './perception/StoreWatcher';
import { ComponentTrackerProvider } from './perception/ComponentTracker';
import type { SensoryRule } from './sensoryMap';

const SENSORY_ENABLED_KEY = 'sensory_enabled';
const VOICE_ENABLED_KEY = 'sensory_voice_enabled';
const ANIM_ENABLED_KEY = 'sensory_anim_enabled';

export function isSensoryEnabled(): boolean { return localStorage.getItem(SENSORY_ENABLED_KEY) === '1'; }
export function setSensoryEnabled(v: boolean) { localStorage.setItem(SENSORY_ENABLED_KEY, v ? '1' : '0'); }
export function isVoiceEnabled(): boolean { return localStorage.getItem(VOICE_ENABLED_KEY) === '1'; }
export function setVoiceEnabled(v: boolean) { localStorage.setItem(VOICE_ENABLED_KEY, v ? '1' : '0'); }
export function isAnimEnabled(): boolean { return localStorage.getItem(ANIM_ENABLED_KEY) === '1'; }
export function setAnimEnabled(v: boolean) { localStorage.setItem(ANIM_ENABLED_KEY, v ? '1' : '0'); }

interface Props { children: ReactNode; enabled?: boolean; }

export default function SensoryProvider({ children, enabled }: Props) {
  const gameState = useGameStore((s) => s.gameState);
  // useGameStore 本身挂载了 getState/subscribe（zustand 特性）
  const store = useGameStore as unknown as { getState: () => unknown; subscribe: (fn: (s: unknown) => void) => () => void };
  const active = enabled ?? isSensoryEnabled();
  const voiceOn = isVoiceEnabled();
  const animOn = isAnimEnabled();
  const redlineCleanup = useRef<(() => void) | null>(null);

  const gs = (gameState as Record<string, unknown>) || {};
  const careerTheme = resolveTheme(
    (gs.career_level as string) || '',
    (gs.s_vector as Record<string, number>) || {},
  );
  const voiceTheme = VOICE_THEMES[careerTheme] || VOICE_THEMES.default;
  const particleTheme = resolveParticleTheme(careerTheme);

  // v3: ref 稳定化 — 观察者不因 theme 变化重启
  const voiceThemeRef = useRef(voiceTheme);
  voiceThemeRef.current = voiceTheme;
  const particleThemeRef = useRef(particleTheme);
  particleThemeRef.current = particleTheme;
  const careerThemeRef = useRef(careerTheme);
  careerThemeRef.current = careerTheme;
  const animOnRef = useRef(animOn);
  animOnRef.current = animOn;
  const voiceOnRef = useRef(voiceOn);
  voiceOnRef.current = voiceOn;

  // 稳定的 dispatch 函数（不依赖 theme）
  const dispatch = useCallback((rule: SensoryRule, _text: string) => {
    const _animOn = animOnRef.current;
    const _voiceOn = voiceOnRef.current;
    const _particle = particleThemeRef.current;
    const _voice = voiceThemeRef.current;
    const _career = careerThemeRef.current;

    if (!_animOn && !_voiceOn) return;

    // Animation
    if (_animOn && rule.animation) {
      for (const anim of rule.animation) {
        const themed = anim.themed ? _particle : undefined;
        playAnimation(() => {
          switch (anim.type) {
            case 'screen_shake':   return screenShake(anim.intensity || 2, anim.duration);
            case 'flash_white':    return flashWhite(anim.duration);
            case 'screen_red_pulse': return screenRedPulse(anim.intensity || 2);
            case 'screen_desaturate': return screenDesaturate(0.3, anim.duration);
            case 'particle_burst': return particleBurst(anim.intensity || 3, anim.duration, themed);
            case 'particle_rain':  return particleBurst(anim.intensity || 2, anim.duration, { primaryColor: anim.color || '#888', secondaryColor: anim.color || '#888', particleChar: themed?.particleChar || '✦' });
            case 'confetti':       return confetti(anim.intensity || 3, anim.duration, themed);
            case 'golden_pillar':  return goldenPillar(anim.intensity || 1, anim.duration);
            case 'edge_crack':     return edgeCrack(anim.intensity || 2, anim.duration);
            default:               return { cleanup: () => {}, duration: 0 };
          }
        });
      }
    }

    // Voice — 只有有 voice 配置的规则才说话
    if (_voiceOn && rule.voice) {
      const text = rule.voice.source === 'fixed' ? (rule.voice.fixedText || '')
        : rule.voice.source === 'matched-text' ? _text
        : '';
      if (!text) return;

      const theme = rule.voice.theme === 'career' ? _voice
        : rule.voice.theme === 'crisis' ? VOICE_THEMES.crisis
        : rule.voice.theme === 'death' ? VOICE_THEMES.death
        : VOICE_THEMES.default;

      if (rule.voice.prefix) {
        const p = rule.voice.prefix;
        if (p === 'career') Sound.playCareerPrefix(_career);
        else if (p === 'danger_drum') Sound.playDrum();
        else if (p === 'bell') Sound.playBell();
        else if (p === 'cheer') Sound.playCheer();
      }

      speak(text, rule.priority, theme);
    }
  }, []); // 稳定！永远不重建

  // v3: 组件挂载 → 匹配 componentMount 规则，并在节点树上搜索文本
  const handleComponentMount = useCallback((name: string) => {
    for (const rule of SENSORY_RULES) {
      for (const trigger of rule.triggers) {
        if (trigger.componentMount?.includes(name)) {
          // 尝试从 DOM 抓取相关文本（用于 matched-text 规则的语音）
          const root = document.getElementById('root');
          const visibleText = root?.textContent?.slice(0, 120) || '';
          dispatch(rule, visibleText);

          if (name === 'GameRedlineView' && animOnRef.current) {
            if (redlineCleanup.current) redlineCleanup.current();
            const r = screenRedPulse(3);
            redlineCleanup.current = r.cleanup;
          }
        }
      }
    }
  }, [dispatch]);

  const handleComponentUnmount = useCallback((name: string) => {
    if (name === 'GameRedlineView' && redlineCleanup.current) {
      redlineCleanup.current();
      redlineCleanup.current = null;
    }
  }, []);

  // v3: 职业变化 → 晋升动画
  const handleCareerChange = useCallback((_newLevel: string, _oldLevel: string) => {
    if (animOnRef.current) {
      playAnimation(() => goldenPillar(2, 1200));
      playAnimation(() => particleBurst(3, 1500, particleThemeRef.current));
    }
    if (voiceOnRef.current) {
      Sound.playCareerPrefix(careerThemeRef.current);
      speak(_newLevel, 0, voiceThemeRef.current);
    }
  }, []);

  // KeywordObserver — 稳定 dispatch，不重启
  useEffect(() => {
    if (!active) return;
    startKeywordObserver(dispatch);
    return () => stopKeywordObserver();
  }, [active, dispatch]);

  // StoreWatcher — 稳定回调，不重启
  useEffect(() => {
    if (!active) return;
    startStoreWatcher(store as any, handleCareerChange);
    return () => stopStoreWatcher();
  }, [active, handleCareerChange, store]);

  return (
    <ComponentTrackerProvider onMount={handleComponentMount} onUnmount={handleComponentUnmount}>
      {children}
    </ComponentTrackerProvider>
  );
}
