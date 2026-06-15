import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEventLog, type EventLogItem } from '../../api';
import { useGameStore } from '../../stores/gameStore';
import { DIM_ICONS } from '../../utils/constants';
import './Replay.css';

interface DisplayLog extends EventLogItem {
  ageText: string;
  effortText: string;
  snapshotText: string;
}

function formatSnapshot(sBefore?: Record<string, number>): string {
  if (!sBefore) return '';
  const dims = ['W', 'S_val', 'T', 'E', 'I'];
  return dims.map((k) => `${DIM_ICONS[k] || ''}${(sBefore[k] || 0).toFixed(0)}`).join(' ');
}

function formatLog(log: EventLogItem): DisplayLog {
  return {
    ...log,
    ageText: log.age ? log.age.toFixed(1) : '--',
    effortText: ((log.effort || 0) * 100).toFixed(0) + '%',
    snapshotText: formatSnapshot(log.s_before),
  };
}

export default function Replay() {
  const navigate = useNavigate();
  const gameId = useGameStore((s) => s.gameId);
  const [logs, setLogs] = useState<DisplayLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const [expandedIndex, setExpandedIndex] = useState(-1);

  const fetchLogs = useCallback(async (isLoadMore = false) => {
    if (!gameId) { setLoading(false); return; }
    if (isLoadMore) setLoadingMore(true);
    else setLoading(true);

    try {
      const result = await getEventLog(gameId, 5, isLoadMore ? offset : 0);
      const newLogs = (result.logs || []).map(formatLog);
      setLogs((prev) => isLoadMore ? [...prev, ...newLogs] : newLogs);
      setTotal(result.total || 0);
      const newOffset = isLoadMore ? offset + newLogs.length : newLogs.length;
      setOffset(newOffset);
      setHasMore(newOffset < (result.total || 0));
    } catch { /* silent */ }
    setLoading(false);
    setLoadingMore(false);
  }, [gameId, offset]);

  useEffect(() => { fetchLogs(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // v2: RP4 统计摘要
  const successCount = logs.filter((l) => l.success).length;
  const failCount = logs.filter((l) => !l.success).length;
  const totalCount = logs.length || total;

  if (loading) {
    return (
      <div className="page replay-page">
        <div className="replay-header">
          <span className="replay-title">人生回忆</span>
        </div>
        {[60, 80, 60].map((w, i) => (
          <div key={i} className="skeleton" style={{ width: `${w}%` }} />
        ))}
      </div>
    );
  }

  // v2: RP2 空状态增加导航按钮
  if (logs.length === 0) {
    return (
      <div className="page replay-page">
        <div className="empty-state">
          <span className="empty-icon">📜</span>
          <span className="empty-text">还没有人生记录</span>
          <span className="empty-sub">开始你的人生旅程吧</span>
          <button className="btn btn-primary interactive" style={{ marginTop: 16 }} onClick={() => navigate('/')}>
            开始新游戏
          </button>
        </div>
      </div>
    );
  }

  // v2: RP1 统一展开行为 — 全部可展开
  const recentLogs = logs.slice(0, 5);
  const olderLogs = logs.slice(5);

  return (
    <div className="page page-enter replay-page">
      {/* v2: RP3 返回按钮 */}
      <button className="back-link interactive" onClick={() => navigate(-1)}
        style={{ fontSize: 13, color: '#ffffff', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0', marginBottom: 8 }}>
        ← 返回
      </button>

      <div className="replay-header">
        <span className="replay-title">人生回忆</span>
        <span className="replay-count">共 {totalCount} 条记录</span>
      </div>

      {/* v2: RP4 统计摘要 */}
      {totalCount > 0 && (
        <div className="replay-stats">
          {totalCount} 条记录 · {successCount} 次成功 · {failCount} 次失败
          {totalCount > 0 && <> · 成功率 {((successCount / totalCount) * 100).toFixed(0)}%</>}
        </div>
      )}

      {recentLogs.length > 0 && (
        <div className="timeline-section">
          <span className="section-label">── 最近 ──</span>
          {recentLogs.map((item, i) => (
            <div
              key={item.event_id + '_' + i}
              className={`timeline-item interactive ${item.success ? 'item-success' : 'item-fail'}`}
              onClick={() => setExpandedIndex(expandedIndex === i ? -1 : i)}
              role="button" tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedIndex(expandedIndex === i ? -1 : i); } }}
            >
              <div className="item-header">
                <span className="item-age">📅 {item.ageText}岁</span>
                <span className="item-effort">投入 {item.effortText}</span>
                <span className={`item-status ${item.success ? 'color-green' : 'color-red'}`}>
                  [{item.success ? '成功' : '失败'}]
                </span>
              </div>
              <span className="item-name">{item.event_name || item.event_id}</span>
              <span className="item-delta">{item.delta_summary}</span>

              {expandedIndex === i && item.s_before && (
                <div className="item-snapshot animate-slide-up">
                  <span className="snapshot-label">当时状态：</span>
                  <span className="snapshot-values">{item.snapshotText}</span>
                  {item.tags_at_time?.length > 0 && (
                    <span className="snapshot-tags">标签：{item.tags_at_time.join(' · ')}</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* v2: RP1 "更早"也全部可展开 */}
      {olderLogs.length > 0 && (
        <div className="timeline-section">
          <span className="section-label">── 更早 ──</span>
          {olderLogs.map((item, i) => {
            const idx = i + 5; // offset from recent
            return (
              <div
                key={item.event_id + '_old_' + i}
                className={`timeline-item older-item interactive ${item.success ? 'item-success' : 'item-fail'}`}
                onClick={() => setExpandedIndex(expandedIndex === idx ? -1 : idx)}
                role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedIndex(expandedIndex === idx ? -1 : idx); } }}
              >
                <div className="item-header">
                  <span className="item-age">📅 {item.ageText}岁</span>
                  <span className="item-effort">投入 {item.effortText}</span>
                  <span className={`item-status ${item.success ? 'color-green' : 'color-red'}`}>
                    [{item.success ? '成功' : '失败'}]
                  </span>
                </div>
                <span className="item-name">{item.event_name || item.event_id}</span>
                <span className="item-delta text-sm">{item.delta_summary}</span>

                {expandedIndex === idx && item.s_before && (
                  <div className="item-snapshot animate-slide-up">
                    <span className="snapshot-label">当时状态：</span>
                    <span className="snapshot-values">{item.snapshotText}</span>
                    {item.tags_at_time?.length > 0 && (
                      <span className="snapshot-tags">标签：{item.tags_at_time.join(' · ')}</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {hasMore && (
        <div className="load-more">
          <button className="btn btn-ghost interactive" disabled={loadingMore} onClick={() => fetchLogs(true)}>
            {loadingMore ? '加载中...' : '加载更多'}
          </button>
        </div>
      )}

      {!hasMore && (
        <div className="no-more text-center text-muted text-sm">── 已加载全部记录 ──</div>
      )}
    </div>
  );
}
