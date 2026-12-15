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
import type { HourPoint } from '../../utils/transactions';
import { ChartCard } from './ChartCard.component';
import { ChartTooltip } from './ChartTooltip.component';

interface HourlyOrdersChartProps {
  data: HourPoint[];
  isEmpty: boolean;
  className?: string;
}

const COLUMNS: Column<HourPoint>[] = [
  {
    header: 'Hora',
    cell: (row) =>
      `${String(row.hora).padStart(2, '0')}:00 – ${String(row.hora).padStart(2, '0')}:59`,
  },
  { header: 'Pedidos', cell: (row) => row.pedidos, align: 'right' },
];

const TICK = { fill: CHART_COLORS.axisText, fontSize: 14 };
const HOUR_TICKS = ['0h', '3h', '6h', '9h', '12h', '15h', '18h', '21h'];

export function HourlyOrdersChart({
  data,
  isEmpty,
  className,
}: HourlyOrdersChartProps) {
  return (
    <ChartCard
      title="Pedidos por hora del día"
      description="Suma de todo el periodo, en tu hora local"
      isEmpty={isEmpty}
      emptyMessage="No hay transacciones en este periodo."
      columns={COLUMNS}
      rows={data}
      getRowKey={(row) => String(row.hora)}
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
            ticks={HOUR_TICKS}
            interval={0}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={40}
            tick={TICK}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: CHART_COLORS.cursor }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0].payload as HourPoint;
              const hour = String(point.hora).padStart(2, '0');
              return (
                <ChartTooltip
                  title={`${hour}:00 – ${hour}:59`}
                  rows={[{ value: String(point.pedidos), label: 'pedidos' }]}
                />
              );
            }}
          />
          <Bar
            dataKey="pedidos"
            fill={CHART_COLORS.orders}
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            activeBar={{ fill: CHART_COLORS.ordersHover }}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
