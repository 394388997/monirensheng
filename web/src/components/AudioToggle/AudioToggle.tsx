// 全局悬浮喇叭 — 一键开关感官效果，全程存在
import { useState } from 'react';
import {
  isSensoryEnabled, setSensoryEnabled,
  isVoiceEnabled, setVoiceEnabled,
  isAnimEnabled, setAnimEnabled,
} from '../../sensory/SensoryProvider';
import './AudioToggle.css';

export default function AudioToggle() {
  const [on, setOn] = useState(() => isSensoryEnabled());

  const toggle = () => {
    const next = !on;
    setOn(next);
    setSensoryEnabled(next);
    setVoiceEnabled(next);
    setAnimEnabled(next);
  };

  return (
    <button
      className={`audio-toggle ${on ? 'audio-on' : 'audio-off'}`}
      onClick={toggle}
      aria-label={on ? '关闭音效和动画' : '开启音效和动画'}
      title={on ? '🔊 感官效果已开启 · 点击关闭' : '🔇 感官效果已关闭 · 点击开启'}
    >
      <span className="audio-toggle-icon">{on ? '🔊' : '🔇'}</span>
      <span className="audio-toggle-label">{on ? 'ON' : 'OFF'}</span>
    </button>
  );
}
