interface TooltipRow {
  label: string;
  value: string;
}

interface ChartTooltipProps {
  title: string;
  rows: TooltipRow[];
}

export function ChartTooltip({ title, rows }: ChartTooltipProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-lg">
      <p className="text-sm text-slate-600">{title}</p>
      <div className="mt-1 space-y-0.5">
        {rows.map((row) => (
          <p key={row.label} className="flex items-baseline gap-2">
            <span className="text-lg font-semibold text-black">
              {row.value}
            </span>
            <span className="text-sm text-slate-600">{row.label}</span>
          </p>
        ))}
      </div>
    </div>
  );
}
