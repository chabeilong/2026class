import { useEffect, useState } from 'react';
import { fetchGameRecords, fetchGameStats } from '../../api/client';
import type { GameId, GameRecordSummary, GameStatsPayload } from '../../api/client';
import { NeonPanel } from '../ui/NeonPanel';
import { StatusChip } from '../ui/StatusChip';

interface GameStatsPanelProps {
  gameId: GameId;
  refreshKey: number;
}

const RESULT_LABEL: Record<GameRecordSummary['result'], string> = {
  win: '胜',
  lose: '负',
  draw: '平',
  aborted: '中止',
};

const RESULT_TONE: Record<GameRecordSummary['result'], string> = {
  win: 'text-signal-green',
  lose: 'text-signal-red',
  draw: 'text-text-muted',
  aborted: 'text-text-dim',
};

export function GameStatsPanel({ gameId, refreshKey }: GameStatsPanelProps) {
  const [stats, setStats] = useState<GameStatsPayload | null>(null);
  const [records, setRecords] = useState<GameRecordSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const [nextStats, list] = await Promise.all([
          fetchGameStats(gameId),
          fetchGameRecords(20),
        ]);
        if (!cancelled) {
          setStats(nextStats);
          setRecords(list.items.filter((item) => item.gameId === gameId).slice(0, 5));
          setError(null);
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : '战绩加载失败');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [gameId, refreshKey]);

  return (
    <NeonPanel eyebrow="TELEMETRY" title="历史战绩" tone="cyan">
      <div className="px-5 py-4">
        {error ? (
          <div className="rounded-lg border border-signal-red/30 bg-signal-red/10 px-4 py-3 text-sm text-signal-red">
            {error}
          </div>
        ) : !stats ? (
          <div className="flex items-center gap-2 text-sm text-text-dim">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neon-cyan" />
            正在读取战绩数据…
          </div>
        ) : (
          <>
            <dl className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: '胜 / WIN', value: stats.wins, tone: 'text-signal-green' },
                { label: '负 / LOSE', value: stats.losses, tone: 'text-signal-red' },
                { label: '平 / DRAW', value: stats.draws, tone: 'text-neon-cyan' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-white/10 bg-void-900/60 py-3 shadow-inner shadow-black/30"
                >
                  <dt className="text-[10px] tracking-[0.12em] text-text-dim">{item.label}</dt>
                  <dd className={`mt-1 text-2xl font-bold drop-shadow-[0_0_10px_currentColor] ${item.tone}`}>
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-3">
              {!stats.persisted ? (
                <StatusChip tone="amber">数据库未连接，战绩暂不落库</StatusChip>
              ) : records.length > 0 ? (
                <ul className="mt-1 space-y-1 border-t border-white/10 pt-2 text-xs">
                  {records.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded px-2 py-1 text-text-muted odd:bg-white/[0.03]"
                    >
                      <span className="font-mono text-[11px] text-text-dim">
                        {new Date(item.playedAt).toLocaleString('zh-CN', { hour12: false })}
                      </span>
                      <span className={`font-semibold ${RESULT_TONE[item.result]}`}>
                        {RESULT_LABEL[item.result]}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-text-dim">暂无对局记录。</p>
              )}
            </div>
          </>
        )}
      </div>
    </NeonPanel>
  );
}
