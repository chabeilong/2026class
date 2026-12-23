import type { Settings } from '@shared/types';
import { useEffect, useState } from 'react';

import { bridge } from '../lib/bridge';

export function useSettings(): Settings | null {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = bridge.onSettingsUpdated((next) => {
      if (active) {
        setSettings(next);
      }
    });
    void bridge
      .getSettings()
      .then((initial) => {
        if (active) {
          setSettings((previous) => previous ?? initial);
        }
      })
      .catch((error: unknown) => {
        console.error('[miao] 读取设置失败', error);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return settings;
}
