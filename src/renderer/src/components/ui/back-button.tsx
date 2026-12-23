import { ArrowLeft } from 'lucide-react';

import { bridge } from '../../lib/bridge';
import { Button } from './button';

export function BackButton() {
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label="返回"
      title="返回小猫桌面"
      onClick={() => {
        void bridge.goBack();
      }}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      返回
    </Button>
  );
}
