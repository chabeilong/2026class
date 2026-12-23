import type { HTMLAttributes } from 'react';

import { cn } from '../../lib/utils';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-[24px] border-2 border-ink bg-paper shadow-sticker', className)}
      {...props}
    />
  );
}
