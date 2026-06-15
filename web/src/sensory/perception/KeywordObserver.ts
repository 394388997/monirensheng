// 感官底座 — MutationObserver 监听文本挂载 + 冷却过滤
// 只匹配 ≥4 字关键词（避免 "成功"/"失败" 在 delta 摘要中误触发）

import { SENSORY_RULES, type SensoryRule } from '../sensoryMap';

type MatchCallback = (rule: SensoryRule, text: string) => void;

const COOLDOWN_MS = 3000; // 两次触发最小间隔
let observer: MutationObserver | null = null;
let lastMatchTime = 0;

export function startKeywordObserver(onMatch: MatchCallback): void {
  stopKeywordObserver();
  lastMatchTime = 0;

  observer = new MutationObserver((mutations) => {
    const now = Date.now();
    if (now - lastMatchTime < COOLDOWN_MS) return; // 冷却中，跳过

    for (const m of mutations) {
      for (const node of m.addedNodes) {
        const text = extractText(node);
        if (!text || text.length < 4) continue; // 过滤极短文本（delta 数值串等）

        for (const rule of SENSORY_RULES) {
          for (const trigger of rule.triggers) {
            if (!trigger.textContains) continue;
            if (trigger.textContains.some((kw) => text.includes(kw))) {
              lastMatchTime = now;
              onMatch(rule, text);
              return; // 一次只触发一条规则
            }
          }
        }
      }
    }
  });

  observer.observe(document.getElementById('root') || document.body, {
    childList: true,
    subtree: true,
  });
}

export function stopKeywordObserver(): void {
  observer?.disconnect();
  observer = null;
}

function extractText(node: Node): string | null {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent || null;
  if (node.nodeType === Node.ELEMENT_NODE) {
    // 跳过 style/script/input/textarea
    const tag = (node as Element).tagName;
    if (['STYLE', 'SCRIPT', 'INPUT', 'TEXTAREA'].includes(tag)) return null;
    return (node as Element).textContent || null;
  }
  return null;
}
