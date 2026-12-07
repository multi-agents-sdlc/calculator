const formatter = new Intl.NumberFormat('pt-PT', {
  maximumFractionDigits: 10,
  useGrouping: false,
});

const dateTimeFormatter = new Intl.DateTimeFormat('pt-PT', {
  dateStyle: 'short',
  timeStyle: 'short',
});

export function formatNumber(value: number): string {
  return Number.isFinite(value) ? formatter.format(value) : '—';
}

export function formatCalculatedAt(isoDate: string): string {
  const date = new Date(isoDate);
  return Number.isNaN(date.getTime()) ? 'data desconhecida' : dateTimeFormatter.format(date);
}
