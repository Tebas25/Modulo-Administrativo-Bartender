import { useId } from 'react';

interface DateInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  className?: string;
}

export function DateInput({
  label,
  value,
  onChange,
  min,
  max,
  disabled = false,
  className = 'w-full',
}: DateInputProps) {
  const inputId = useId();

  return (
    <div className={className}>
      <label
        htmlFor={inputId}
        className="mb-2 block text-lg font-bold text-black"
      >
        {label}
      </label>
      <input
        id={inputId}
        type="date"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="hover:border-gold-500 focus-visible:border-gold-500 focus-visible:ring-gold-500/25 h-16 w-full rounded-xl border-2 border-slate-300 bg-white px-5 text-xl text-black transition-colors outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60"
      />
    </div>
  );
}
