import { TICK_MS } from '../shared/constants';

export interface TimerLoopOptions {
  onSample: (now: number) => void;
  onBroadcast: (now: number) => void;
  tickMs?: number;
  sampleEveryMs?: number;
  now?: () => number;
}

export function startTimerLoop(options: TimerLoopOptions): () => void {
  const nowFn = options.now ?? Date.now;
  const tickMs = options.tickMs ?? 1000;
  const sampleEveryMs = options.sampleEveryMs ?? TICK_MS;
  let lastSampleAt: number | null = null;

  const handle = setInterval(() => {
    const now = nowFn();
    if (lastSampleAt === null || now - lastSampleAt >= sampleEveryMs) {
      lastSampleAt = now;
      options.onSample(now);
      return;
    }
    options.onBroadcast(now);
  }, tickMs);

  return () => {
    clearInterval(handle);
  };
}
