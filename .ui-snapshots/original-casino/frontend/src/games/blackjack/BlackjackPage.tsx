import { useEffect, useState } from 'react';
import { fetchGameRules } from '../../api/client';
import type { GameRulesPayload } from '../../api/client';
import { PlayingCard } from '../../components/cards/PlayingCard';
import { GameLayout } from '../../components/layout/GameLayout';

interface BlackjackPageProps {
  onBack: () => void;
}

export function BlackjackPage({ onBack }: BlackjackPageProps) {
  const [rules, setRules] = useState<GameRulesPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const payload = await fetchGameRules('blackjack');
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
    <GameLayout title="21 点" subtitle="单人 VS 电脑庄家" onBack={onBack}>
      <div className="flex flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs tracking-[0.25em] text-cream-200/60 uppercase">庄家 Dealer</span>
          <div className="flex gap-3">
            <PlayingCard rank="?" suit="spade" className="opacity-40" />
            <PlayingCard rank="?" suit="heart" className="opacity-40" />
          </div>
        </div>

        <div className="my-2 h-px w-full max-w-md bg-gold-500/20" />

        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-3">
            <PlayingCard rank="A" suit="spade" />
            <PlayingCard rank="K" suit="heart" />
          </div>
          <span className="text-xs tracking-[0.25em] text-cream-200/60 uppercase">玩家 Player</span>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          {['发牌', '要牌 Hit', '停牌 Stand', '重新开始'].map((label, index) => (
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

        <p className="rounded-lg bg-black/25 px-4 py-2 text-xs text-cream-200/80">
          当前为骨架版本：对局逻辑将在第二阶段接入后端。
        </p>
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
          <h2 className="mb-2 text-sm font-semibold text-gold-400">历史战绩</h2>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: '胜', value: 0 },
              { label: '负', value: 0 },
              { label: '平', value: 0 },
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-felt-700/60 py-3">
                <dt className="text-xs text-cream-200/60">{item.label}</dt>
                <dd className="text-lg font-semibold text-cream-100">{item.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-cream-200/50">战绩统计需接入对局记录后生效。</p>
        </div>
      </section>
    </GameLayout>
  );
}
