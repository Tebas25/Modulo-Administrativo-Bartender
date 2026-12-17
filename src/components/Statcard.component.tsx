import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { formatPercent } from '../utils/format';
import { cn } from '../utils/cn';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;

  delta?: number | null;
}

function Delta({ value }: { value: number | null }) {
  if (value === null) {
    return (
      <p className="mt-3 text-sm text-slate-500">
        Sin datos del periodo anterior
      </p>
    );
  }

  const rounded = Math.round(value * 10) / 10;
  const Icon = rounded > 0 ? TrendingUp : rounded < 0 ? TrendingDown : Minus;
  const tone =
    rounded > 0
      ? 'text-emerald-700'
      : rounded < 0
        ? 'text-red-700'
        : 'text-slate-600';
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';

  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 text-sm">
      <span
        className={cn('inline-flex items-center gap-1.5 font-semibold', tone)}
      >
        <Icon className="size-4" aria-hidden="true" />
        {sign}
        {formatPercent(rounded)}
      </span>
      <span className="text-slate-500">vs periodo anterior</span>
    </p>
  );
}

export function StatCard({ label, value, hint, delta }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-base font-medium text-slate-600">{label}</p>
      <p className="mt-2 truncate text-4xl font-bold text-black" title={value}>
        {value}
      </p>
      {hint && <p className="mt-1 text-base text-slate-600">{hint}</p>}
      {delta !== undefined && <Delta value={delta} />}
    </div>
  );
}
