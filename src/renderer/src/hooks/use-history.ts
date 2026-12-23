import type { HistoryDay } from '@shared/types';
import { useEffect, useState } from 'react';

import { bridge } from '../lib/bridge';

export function useHistory(refreshKey: string): HistoryDay[] {
  const [history, setHistory] = useState<HistoryDay[]>([]);

  useEffect(() => {
    if (refreshKey.length === 0) {
      return;
    }
    let active = true;
    void bridge
      .getHistory()
      .then((items) => {
        if (active) {
          setHistory(items);
        }
      })
      .catch((error: unknown) => {
        console.error('[miao] 读取历史记录失败', error);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  return history;
}
