import { useEffect, useState } from 'react';
import { fetchGameRecords, fetchGameStats } from '../../api/client';
import type { GameId, GameRecordSummary, GameStatsPayload } from '../../api/client';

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
  win: 'text-emerald-300',
  lose: 'text-rose-300',
  draw: 'text-cream-200',
  aborted: 'text-cream-200/60',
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
    <div className="rounded-xl bg-black/20 p-4">
      <h2 className="mb-2 text-sm font-semibold text-gold-400">历史战绩</h2>
      {error ? (
        <p className="text-sm text-rose-300">{error}</p>
      ) : !stats ? (
        <p className="text-sm text-cream-200/60">战绩加载中…</p>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: '胜', value: stats?.wins ?? 0, tone: 'text-emerald-300' },
              { label: '负', value: stats?.losses ?? 0, tone: 'text-rose-300' },
              { label: '平', value: stats?.draws ?? 0, tone: 'text-cream-200' },
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-felt-700/60 py-3">
                <dt className="text-xs text-cream-200/60">{item.label}</dt>
                <dd className={`text-lg font-semibold ${item.tone}`}>{item.value}</dd>
              </div>
            ))}
          </dl>
          {stats && !stats.persisted ? (
            <p className="mt-3 text-xs text-amber-300/80">数据库未连接，战绩暂不落库。</p>
          ) : records.length > 0 ? (
            <ul className="mt-3 space-y-1 border-t border-white/10 pt-2 text-xs">
              {records.map((item) => (
                <li key={item.id} className="flex justify-between gap-2 text-cream-200/70">
                  <span>{new Date(item.playedAt).toLocaleString('zh-CN', { hour12: false })}</span>
                  <span className={RESULT_TONE[item.result]}>{RESULT_LABEL[item.result]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-cream-200/50">暂无对局记录。</p>
          )}
        </>
      )}
    </div>
  );
}
