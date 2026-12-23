import { Slider } from '../ui/slider';

interface SettingSliderRowProps {
  label: string;
  description: string;
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onValueChange: (value: number) => void;
}

export function SettingSliderRow({
  label,
  description,
  valueText,
  value,
  min,
  max,
  step,
  onValueChange,
}: SettingSliderRowProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold text-ink">{label}</p>
          <p className="mt-0.5 text-xs font-medium text-muted">{description}</p>
        </div>
        <span className="shrink-0 rounded-full border-2 border-ink bg-sunny px-2.5 py-0.5 text-xs font-extrabold text-ink shadow-sticker-sm">
          {valueText}
        </span>
      </div>
      <Slider
        label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        onValueChange={onValueChange}
      />
    </div>
  );
}
