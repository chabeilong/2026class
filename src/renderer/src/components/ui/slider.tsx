import * as SliderPrimitive from '@radix-ui/react-slider';

import { cn } from '../../lib/utils';

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onValueChange: (value: number) => void;
  label: string;
  className?: string;
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onValueChange,
  label,
  className,
}: SliderProps) {
  return (
    <SliderPrimitive.Root
      className={cn('relative flex w-full touch-none select-none items-center py-2', className)}
      value={[value]}
      min={min}
      max={max}
      step={step}
      onValueChange={(values) => {
        const next = values[0];
        if (typeof next === 'number') {
          onValueChange(next);
        }
      }}
    >
      <SliderPrimitive.Track className="relative h-3 w-full grow overflow-hidden rounded-full border-2 border-ink bg-sand">
        <SliderPrimitive.Range className="absolute h-full bg-orange" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={label}
        className="block h-6 w-6 rounded-full border-2 border-ink bg-paper shadow-sticker-sm transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange"
      />
    </SliderPrimitive.Root>
  );
}
