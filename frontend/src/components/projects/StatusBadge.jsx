import { Badge } from '../ui';

export function StatusBadge({ options, value }) {
  const [label, tone] = options[value];
  return <Badge tone={tone}>{label}</Badge>;
}
