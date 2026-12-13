import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, Tooltip, XAxis, YAxis } from 'recharts';
import { Select } from '../ui';
import { ChartCard, legendLabel } from './ChartCard';
import { axis, axisLabel, compact, tooltipItem, colors } from './chartOptions';

export function FundingChart({ funding }) {
  const [selected, setSelected] = useState('');
  const currencies = [...new Set(funding.map(({ currency }) => currency))].sort();
  const currency = currencies.includes(selected) ? selected : currencies[0];
  const money = currency && new Intl.NumberFormat(undefined, { style: 'currency', currency });
  const rows = funding.filter((row) => row.currency === currency).map((row) => ({ ...row, label: row.project }));
  return (
    <ChartCard title="Funding by project" units={currency ? `Granted and spent · ${currency}` : 'Grant amount and recorded expenses'}
      rows={rows} summary={(row) => `${money.format(row.granted)} granted, ${money.format(row.spent)} spent`}
      control={currencies.length > 1 && <Select aria-label="Funding currency" value={currency} onChange={(event) => setSelected(event.target.value)}>
        {currencies.map((code) => <option key={code}>{code}</option>)}
      </Select>}>
      <BarChart data={rows} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" tick={axis} minTickGap={14} tickLine={false} height={40} label={axisLabel('Project', 'insideBottom')}
          tickFormatter={(title) => title.length > 16 ? `${title.slice(0, 14)}…` : title} />
        <YAxis tick={axis} width={56} tickFormatter={compact.format} tickLine={false} label={axisLabel(currency, 'insideLeft', -90)} />
        <Tooltip itemStyle={tooltipItem} formatter={(value) => money.format(value)} />
        <Legend formatter={legendLabel} />
        <Bar dataKey="granted" name="Granted" fill={colors[0]} maxBarSize={38} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        <Bar dataKey="spent" name="Spent" fill={colors[1]} maxBarSize={38} radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ChartCard>
  );
}
