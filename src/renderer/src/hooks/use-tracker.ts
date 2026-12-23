import type { TrackerSnapshot } from '@shared/types';
import { useEffect, useState } from 'react';

import { bridge } from '../lib/bridge';

export function useTracker(): TrackerSnapshot | null {
  const [snapshot, setSnapshot] = useState<TrackerSnapshot | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = bridge.onSnapshot((next) => {
      if (active) {
        setSnapshot(next);
      }
    });
    void bridge
      .getSnapshot()
      .then((initial) => {
        if (active) {
          setSnapshot((previous) => previous ?? initial);
        }
      })
      .catch((error: unknown) => {
        console.error('[miao] 读取统计快照失败', error);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return snapshot;
}
