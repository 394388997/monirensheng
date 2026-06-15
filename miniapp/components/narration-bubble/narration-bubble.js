/**
 * narration-bubble — 旁白气泡
 *
 * Props:
 *   narration - { narrator_role, narrator_name, relationship, text, emotion, generated_by }
 *   showRole  - 是否显示角色信息
 */

Component({
  properties: {
    narration: { type: Object, value: null },
    showRole: { type: Boolean, value: true },
  },

  data: {
    emotionEmoji: '💛',
  },

  observers: {
    'narration.emotion'(emotion) {
      const emojiMap = {
        love: '💕',
        pride: '🌟',
        worry: '😟',
        neutral: '💛',
        sad: '💧',
        happy: '😊',
        respect: '🙏',
        disappointment: '😔',
      };
      this.setData({ emotionEmoji: emojiMap[emotion] || '💛' });
    },
  },
});
