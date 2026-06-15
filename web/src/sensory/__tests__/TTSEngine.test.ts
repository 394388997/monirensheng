import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Must mock BEFORE importing the module
const mockSpeak = vi.fn();
const mockCancel = vi.fn();

vi.stubGlobal('SpeechSynthesisUtterance', class {
  text = '';
  pitch = 1; rate = 1; volume = 1; voice = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) { this.text = text; }
});

vi.stubGlobal('speechSynthesis', {
  speak: mockSpeak,
  cancel: mockCancel,
  getVoices: vi.fn(() => []),
  pending: false,
  speaking: false,
});

import { speak, stopAll } from '../voice/TTSEngine';

beforeEach(() => {
  mockSpeak.mockClear();
  mockCancel.mockClear();
  stopAll();
});

describe('TTSEngine', () => {
  it('P0 立即打断并朗读', () => {
    speak('测试文本', 0);
    expect(mockCancel).toHaveBeenCalled();
    expect(mockSpeak).toHaveBeenCalled();
  });

  it('P2 被直接丢弃', () => {
    speak('不会被朗读', 2);
    expect(mockSpeak).not.toHaveBeenCalled();
  });

  it('空文本不触发', () => {
    speak('', 0);
    speak('   ', 1);
    expect(mockSpeak).not.toHaveBeenCalled();
  });

  it('stopAll 取消', () => {
    speak('文本', 0);
    stopAll();
    expect(mockCancel).toHaveBeenCalled();
  });

  it('朗读文本内容正确', () => {
    speak('你好世界', 0);
    const utterance = mockSpeak.mock.calls[0][0];
    expect(utterance.text).toBe('你好世界');
  });
});
