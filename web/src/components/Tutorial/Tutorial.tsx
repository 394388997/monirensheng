// (v6) First-time tutorial overlay — 4 steps, localStorage dismiss
import { useState } from 'react';
import './Tutorial.css';

interface Step {
  title: string;
  desc: string;
  tip?: string;
}

const STEPS: Record<string, Step[]> = {
  '/init': [
    { title: '🎮 创建你的角色', desc: '调整 6 个初始属性：财富(W)决定起点，智商(IQ)决定学习效率和高考成绩，时间(T)影响自由度。', tip: '试试拖动滑块，右侧雷达图会实时变化' },
    { title: '🎯 选择开局背景', desc: '富裕开局自带房产车辆但父母期望高；赤贫开局物质匮乏但锻造坚韧品格。', tip: '新手推荐"中产"开局，难度均衡' },
  ],
  '/game': [
    { title: '🧭 选择人生重心', desc: '主线「搏杀场」「晋升积累」追求事业巅峰；副线「避风港」经营家庭、「自留地」发展自我、「随波流」随遇而安。', tip: '长期不选避风港会触发家庭危机' },
    { title: '📋 选择具体事件', desc: '每个意图方向会生成几个可选事件。卡片上显示预估成功率和属性变化，帮助你做出最优选择。', tip: '注意事件的IQ依赖和风险等级' },
    { title: '⚡ 预测与调参', desc: '选中事件后会打开预测弹窗，你可以调整投入度和时间长度，实时查看成功率和暴击概率的变化。', tip: '投入度越高成功率越高，但消耗也越大' },
    { title: '📊 查看实时状态', desc: '顶部状态面板显示 5 维属性和资产。点击属性卡片可进行房产、车辆、家庭等操作。', tip: '点击状态栏可展开/折叠详细视图' },
  ],
  '/gaokao': [
    { title: '📝 高考估分', desc: '选择你的省份，调整努力程度。系统会根据你的IQ和家庭背景实时预测录取结果。', tip: '试试拖动努力滑块，预测结果会实时刷新' },
    { title: '📚 选择专业大类', desc: '在确认页面选择专业方向。不同专业对应不同的职业路径，系统会根据你的属性推荐最合适的。', tip: '双击卡片可以查看专业对应的职业详情' },
    { title: '🎓 提交与结果', desc: '确认后系统进行最终结算。考上后直接进入大学生活，开启你的人生新阶段。', tip: '如果失利也不要灰心，可以重新创建角色再试' },
  ],
  '/ending': [
    { title: '🌅 人生回顾', desc: '这里展示了AI为你撰写的人生总结，以及亲朋好友眼中的你。每条消息都可以点击阅读。', tip: '锁定屏幕上的通知逐条点击查看，或直接跳过看完整结局' },
  ],
};

const TUTORIAL_KEY = 'tutorial_completed_v1';

export function isTutorialDone(): boolean {
  return localStorage.getItem(TUTORIAL_KEY) === '1';
}

interface Props {
  page: string;
  onDone: () => void;
}

export default function Tutorial({ page, onDone }: Props) {
  const steps = STEPS[page];
  const [step, setStep] = useState(0);

  if (!steps || steps.length === 0) return null;

  const current = steps[step];
  const isLast = step >= steps.length - 1;

  const handleNext = () => {
    if (isLast) {
      localStorage.setItem(TUTORIAL_KEY, '1');
      onDone();
    } else {
      setStep(s => s + 1);
    }
  };

  const handleSkip = () => {
    localStorage.setItem(TUTORIAL_KEY, '1');
    onDone();
  };

  return (
    <div className="tutorial-overlay" role="dialog" aria-modal="true" aria-label="新手引导">
      <div className="tutorial-card animate-bounce-in">
        {/* Step dots */}
        <div className="tutorial-dots">
          {steps.map((_, i) => (
            <span key={i} className={`tutorial-dot ${i === step ? 'active' : i < step ? 'done' : ''}`} />
          ))}
        </div>
        {/* Content */}
        <h3 className="tutorial-title">{current.title}</h3>
        <p className="tutorial-desc">{current.desc}</p>
        {current.tip && <p className="tutorial-tip">💡 {current.tip}</p>}
        {/* Buttons */}
        <div className="tutorial-buttons">
          <button className="btn btn-ghost" style={{ fontSize: 13, padding: '10px 20px' }} onClick={handleSkip}>
            跳过全部
          </button>
          <button className="btn btn-primary" style={{ fontSize: 13, padding: '10px 24px' }} onClick={handleNext}>
            {isLast ? '🎯 开始游戏' : '下一步 →'}
          </button>
        </div>
      </div>
    </div>
  );
}
