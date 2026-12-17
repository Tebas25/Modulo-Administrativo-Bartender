import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Column } from '../DataTable.component';
import { CHART_COLORS } from '../../constants/charts.constants';
import { formatLongDay } from '../../utils/date';
import { formatCurrency, formatCurrencyCompact } from '../../utils/format';
import type { DayPoint } from '../../utils/transactions';
import { ChartCard } from './ChartCard.component.tsx';
import { ChartTooltip } from './ChartTooltip.component';

interface DailyIncomeChartProps {
  data: DayPoint[];
  isEmpty: boolean;
  className?: string;
}

const COLUMNS: Column<DayPoint>[] = [
  { header: 'Día', cell: (row) => formatLongDay(row.dia) },
  { header: 'Pedidos', cell: (row) => row.pedidos, align: 'right' },
  {
    header: 'Ingresos',
    cell: (row) => formatCurrency(row.ingresos),
    align: 'right',
  },
];

const TICK = { fill: CHART_COLORS.axisText, fontSize: 14 };

export function DailyIncomeChart({
  data,
  isEmpty,
  className,
}: DailyIncomeChartProps) {
  return (
    <ChartCard
      title="Ingresos por día"
      description="Ingresos en dólares de cada día del periodo"
      isEmpty={isEmpty}
      emptyMessage="No hay transacciones en este periodo."
      columns={COLUMNS}
      rows={data}
      getRowKey={(row) => row.dia}
      className={className}
    >
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: CHART_COLORS.grid }}
            tick={TICK}
            minTickGap={16}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={64}
            tick={TICK}
            tickFormatter={formatCurrencyCompact}
          />
          <Tooltip
            cursor={{ fill: CHART_COLORS.cursor }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0].payload as DayPoint;
              return (
                <ChartTooltip
                  title={formatLongDay(point.dia)}
                  rows={[
                    {
                      value: formatCurrency(point.ingresos),
                      label: 'ingresos',
                    },
                    { value: String(point.pedidos), label: 'pedidos' },
                  ]}
                />
              );
            }}
          />
          <Bar
            dataKey="ingresos"
            fill={CHART_COLORS.income}
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            activeBar={{ fill: CHART_COLORS.incomeHover }}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
