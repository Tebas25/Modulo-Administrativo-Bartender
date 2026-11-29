import { useId } from 'react';
import { cn } from '../utils/cn';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

interface ToggleChipsProps<T extends string> {
  label: string;
  options: ChipOption<T>[];
  selected: T[];
  onChange: (next: T[]) => void;
}

export function ToggleChips<T extends string>({
  label,
  options,
  selected,
  onChange,
}: ToggleChipsProps<T>) {
  const labelId = useId();

  const toggle = (value: T) =>
    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value],
    );

  return (
    <div role="group" aria-labelledby={labelId}>
      <span id={labelId} className="mb-2 block text-lg font-bold text-black">
        {label}
      </span>
      <div className="flex flex-wrap gap-3">
        {options.map((option) => {
          const isActive = selected.includes(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => toggle(option.value)}
              className={cn(
                'focus-visible:outline-gold-500 h-12 cursor-pointer rounded-full border-2 px-5 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
                isActive
                  ? 'border-gold-600 bg-gold-600 text-white'
                  : 'hover:border-gold-500 border-slate-300 bg-white text-slate-700',
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
