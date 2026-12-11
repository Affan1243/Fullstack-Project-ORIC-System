export function formatDate(value) {
  if (!value) return '—';
  const dateOnly = value.length === 10;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: dateOnly ? 'UTC' : undefined }).format(new Date(value));
}

export const readable = (value) => value.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase());
