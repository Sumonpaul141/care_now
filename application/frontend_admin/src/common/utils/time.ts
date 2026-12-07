/** Format a timestamp with `Intl` so it follows the active locale. */
export function formatDate(value: string | Date, locale: string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
  }).format(date);
}

/**
 * Human-friendly relative time (`3 hours ago`) using `Intl.RelativeTimeFormat`.
 * Falls back to the absolute date for anything older than a year.
 */
export function formatRelativeTime(
  value: string | Date,
  locale: string,
  now: Date = new Date(),
): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const diffMs = date.getTime() - now.getTime();
  const diffSeconds = Math.round(diffMs / 1000);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  const units: { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
    { unit: 'year', seconds: 31_536_000 },
    { unit: 'month', seconds: 2_592_000 },
    { unit: 'week', seconds: 604_800 },
    { unit: 'day', seconds: 86_400 },
    { unit: 'hour', seconds: 3_600 },
    { unit: 'minute', seconds: 60 },
    { unit: 'second', seconds: 1 },
  ];

  const absolute = Math.abs(diffSeconds);
  const match =
    units.find((entry) => absolute >= entry.seconds) ?? units[units.length - 1];
  const amount = Math.round(diffSeconds / match.seconds);
  return formatter.format(amount, match.unit);
}

export function isOlderThanHours(
  value: string | Date | null,
  hours: number,
  now: Date = new Date(),
): boolean {
  if (!value) return false;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  return now.getTime() - date.getTime() > hours * 60 * 60 * 1000;
}
