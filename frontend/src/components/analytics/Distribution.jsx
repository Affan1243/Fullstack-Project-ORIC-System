import { Legend, Pie, PieChart, Tooltip } from 'recharts';
import { readable } from '../../utils/format';
import { colors, tooltipItem, count } from './chartOptions';
import { ChartCard, legendLabel } from './ChartCard';

export function Distribution({ title, units, rows, format = readable }) {
  const data = rows.map((row, index) => ({ ...row, label: format(row.label), fill: colors[index % colors.length] }));
  return (
    <ChartCard title={title} units={units} rows={data}>
      <PieChart>
        <Pie data={data} nameKey="label" dataKey="count" innerRadius="51%" outerRadius="83%" paddingAngle={2} isAnimationActive={false} />
        <Tooltip itemStyle={tooltipItem} formatter={(value) => count.format(value)} />
        <Legend formatter={legendLabel} />
      </PieChart>
    </ChartCard>
  );
}
