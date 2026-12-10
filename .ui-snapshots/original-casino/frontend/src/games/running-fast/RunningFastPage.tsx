import { useEffect, useState } from 'react';
import { fetchGameRules } from '../../api/client';
import type { GameRulesPayload } from '../../api/client';
import { PlayingCard } from '../../components/cards/PlayingCard';
import { GameLayout } from '../../components/layout/GameLayout';

interface RunningFastPageProps {
  onBack: () => void;
}

const SEATS = [
  { id: 'left', name: '电脑玩家 A' },
  { id: 'top', name: '电脑玩家 B' },
];

export function RunningFastPage({ onBack }: RunningFastPageProps) {
  const [rules, setRules] = useState<GameRulesPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const payload = await fetchGameRules('running-fast');
        if (!cancelled) {
          setRules(payload);
          setError(null);
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : '规则加载失败');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <GameLayout title="跑得快" subtitle="1 名真人玩家 VS 2 名电脑玩家" onBack={onBack}>
      <div className="grid grid-cols-3 gap-3">
        {SEATS.map((seat) => (
          <div
            key={seat.id}
            className="rounded-xl border border-gold-500/20 bg-black/20 p-3 text-center"
          >
            <p className="text-sm text-cream-100">{seat.name}</p>
            <p className="mt-1 text-xs text-cream-200/60">剩余手牌：17</p>
          </div>
        ))}
        <div className="col-span-1 rounded-xl border border-gold-500/20 bg-black/20 p-3 text-center">
          <p className="text-sm text-gold-400">我</p>
          <p className="mt-1 text-xs text-cream-200/60">剩余手牌：17</p>
        </div>
      </div>

      <div className="my-6 flex min-h-28 items-center justify-center rounded-2xl border border-dashed border-gold-500/25 bg-black/15">
        <p className="text-sm text-cream-200/50">出牌区域 · 等待第二阶段实现</p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'].slice(0, 8).map((rank, i) => (
          <PlayingCard
            key={rank}
            rank={rank}
            suit={i % 3 === 0 ? 'spade' : i % 3 === 1 ? 'heart' : 'club'}
            compact
            className="transition hover:-translate-y-1"
          />
        ))}
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {['出牌', '不要（Pass）', '提示'].map((label, index) => (
          <button
            key={label}
            type="button"
            disabled
            className={`rounded-lg px-5 py-2 text-sm font-semibold ${
              index === 0
                ? 'bg-gold-500/90 text-felt-900'
                : 'border border-gold-500/30 text-cream-200/70'
            } cursor-not-allowed opacity-70`}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-black/20 p-4">
          <h2 className="mb-2 text-sm font-semibold text-gold-400">规则</h2>
          {error ? (
            <p className="text-sm text-rose-300">{error}</p>
          ) : rules ? (
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-cream-200">
              {rules.rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-cream-200/60">规则加载中…</p>
          )}
        </div>

        <div className="rounded-xl bg-black/20 p-4">
          <h2 className="mb-2 text-sm font-semibold text-gold-400">阶段说明</h2>
          <p className="text-sm leading-relaxed text-cream-200">
            跑得快属第三阶段交付。当前仅完成模块占位、规则展示与后端接口打通，
            牌型判定、回合推进与电脑玩家策略将在规则文档确认后实现。
          </p>
        </div>
      </section>
    </GameLayout>
  );
}
