export const colors = Array.from({ length: 6 }, (_, index) => `var(--chart-${index + 1})`);

export const axis = { fill: 'var(--muted)', fontSize: 11 };

export const axisLabel = (value, position, angle = 0) => ({ ...axis, value, position, angle });

export const tooltipItem = { color: 'var(--ink)' };

export const count = new Intl.NumberFormat();

export const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });
