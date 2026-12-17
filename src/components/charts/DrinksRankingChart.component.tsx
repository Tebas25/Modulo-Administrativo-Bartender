import { useState } from 'react';
import {
  Bar,
  BarChart,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Column } from '../DataTable.component';
import { CHART_COLORS } from '../../constants/charts.constants';
import type { DrinkSalesDto } from '../../types/transactions.dto';
import { cn } from '../../utils/cn';
import { formatCurrency } from '../../utils/format';
import { ChartCard } from './ChartCard.component';
import { ChartTooltip } from './ChartTooltip.component';

type Metric = 'pedidos' | 'ingresos';

interface DrinksRankingChartProps {
  data: DrinkSalesDto[];
  className?: string;
}

const TOP = 8;
const ROW_HEIGHT = 36;
const TICK = { fill: CHART_COLORS.axisText, fontSize: 14 };

const COLUMNS: Column<DrinkSalesDto>[] = [
  { header: 'Bebida', cell: (row) => row.bebida },
  { header: 'Pedidos', cell: (row) => row.pedidos, align: 'right' },
  {
    header: 'Ingresos',
    cell: (row) => formatCurrency(row.ingresos),
    align: 'right',
  },
];

const METRICS: { value: Metric; label: string }[] = [
  { value: 'pedidos', label: 'Pedidos' },
  { value: 'ingresos', label: 'Ingresos' },
];

const shorten = (name: string) =>
  name.length > 18 ? `${name.slice(0, 17)}…` : name;

export function DrinksRankingChart({
  data,
  className,
}: DrinksRankingChartProps) {
  const [metric, setMetric] = useState<Metric>('pedidos');

  const sorted = [...data].sort(
    (a, b) => b[metric] - a[metric] || a.bebida.localeCompare(b.bebida),
  );
  const top = sorted.slice(0, TOP);
  const color =
    metric === 'pedidos' ? CHART_COLORS.orders : CHART_COLORS.income;
  const hoverColor =
    metric === 'pedidos' ? CHART_COLORS.ordersHover : CHART_COLORS.incomeHover;
  const formatValue = (value: number) =>
    metric === 'ingresos' ? formatCurrency(value) : String(value);

  const selector = (
    <div role="group" aria-label="Ordenar ranking por" className="flex gap-2">
      {METRICS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={metric === option.value}
          onClick={() => setMetric(option.value)}
          className={cn(
            'focus-visible:outline-gold-500 h-8 cursor-pointer rounded-full border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
            metric === option.value
              ? 'border-bar-800 bg-bar-800 text-white'
              : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );

  return (
    <ChartCard
      title="Ranking de bebidas"
      description={
        data.length > TOP
          ? `Las ${TOP} primeras de ${data.length}; en la tabla están todas`
          : 'Bebidas más vendidas del periodo'
      }
      actions={selector}
      isEmpty={data.length === 0}
      emptyMessage="No hay transacciones en este periodo."
      columns={COLUMNS}
      rows={sorted}
      getRowKey={(row) => row.bebida}
      className={className}
    >
      <ResponsiveContainer width="100%" height={top.length * ROW_HEIGHT + 16}>
        <BarChart
          data={top}
          layout="vertical"
          margin={{ top: 0, right: 64, bottom: 0, left: 0 }}
        >
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="bebida"
            width={140}
            tickLine={false}
            axisLine={false}
            tick={TICK}
            tickFormatter={shorten}
          />
          <Tooltip
            cursor={{ fill: CHART_COLORS.cursor }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0].payload as DrinkSalesDto;
              return (
                <ChartTooltip
                  title={row.bebida}
                  rows={[
                    { value: String(row.pedidos), label: 'pedidos' },
                    { value: formatCurrency(row.ingresos), label: 'ingresos' },
                  ]}
                />
              );
            }}
          />
          <Bar
            dataKey={metric}
            fill={color}
            radius={[0, 4, 4, 0]}
            barSize={18}
            activeBar={{ fill: hoverColor }}
          >
            <LabelList
              dataKey={metric}
              position="right"
              formatter={(value) => formatValue(Number(value))}
              fill={CHART_COLORS.axisText}
              fontSize={14}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
