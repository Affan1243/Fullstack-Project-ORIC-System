import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartCard, legendLabel } from './ChartCard';
import { axis, axisLabel, compact, tooltipItem, count, colors } from './chartOptions';

const month = new Intl.DateTimeFormat(undefined, { month: 'short', year: '2-digit', timeZone: 'UTC' });

const monthLabel = (value) => month.format(new Date(`${value}-01T00:00:00Z`));

export function CountChart({ title, units, rows, monthly = false }) {
  const data = monthly ? rows.map((row) => ({ ...row, label: monthLabel(row.label) })) : rows;
  const Plot = monthly ? LineChart : BarChart;
  return (
    <ChartCard title={title} units={units} rows={data}>
      <Plot data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" tick={axis} minTickGap={monthly ? 22 : 12} tickLine={false} height={40}
          label={axisLabel(monthly ? 'Month' : 'Year', 'insideBottom')} />
        <YAxis width={48} tick={axis} allowDecimals={false} tickFormatter={compact.format} tickLine={false}
          label={axisLabel('Count', 'insideLeft', -90)} />
        <Tooltip itemStyle={tooltipItem} formatter={(value) => count.format(value)} />
        <Legend formatter={legendLabel} />
        {monthly
          ? <Line type="monotone" dataKey="count" name="Submissions" stroke={colors[0]} strokeWidth={2} dot={{ r: 2.5 }} isAnimationActive={false} />
          : <Bar dataKey="count" name="Publications" fill={colors[1]} maxBarSize={42} radius={[4, 4, 0, 0]} isAnimationActive={false} />}
      </Plot>
    </ChartCard>
  );
}
