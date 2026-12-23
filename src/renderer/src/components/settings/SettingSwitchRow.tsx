import { Switch } from '../ui/switch';

interface SettingSwitchRowProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function SettingSwitchRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
}: SettingSwitchRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-ink bg-cream/60 px-4 py-3 transition hover:-translate-y-0.5 hover:bg-cream">
      <div>
        <label htmlFor={id} className="cursor-pointer text-sm font-extrabold text-ink">
          {label}
        </label>
        <p className="mt-0.5 text-xs font-medium text-muted">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} ariaLabel={label} />
    </div>
  );
}
