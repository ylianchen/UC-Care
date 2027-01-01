/**
 * Formats a Date (or Unix ms timestamp) as local timezone 'YYYY-MM-DD'.
 */
export function formatDateKey(input: Date | number = new Date()): string {
  const date = typeof input === 'number' ? new Date(input) : input;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return formatDateKey(date);
}

export function getRecentDateKeys(days: number, endDateKey: string = formatDateKey()): string[] {
  const result: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    result.push(shiftDateKey(endDateKey, -i));
  }
  return result;
}

/**
 * Predicts whether a timestamp falls in nocturnal hours (22:00 - 05:59 local time).
 */
export function isLikelyNocturnalTime(input: Date | number = new Date()): boolean {
  const date = typeof input === 'number' ? new Date(input) : input;
  const hour = date.getHours();
  return hour >= 22 || hour < 6;
}

export function formatTimeHM(timestamp: number): string {
  const d = new Date(timestamp);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatShortMonthDay(dateKey: string): string {
  const [, m, d] = dateKey.split('-');
  return `${Number(m)}/${Number(d)}`;
}

export function formatDateLabel(
  dateKey: string,
  intlLocale: string,
  todayLabel: string,
  yesterdayLabel: string,
): string {
  const today = formatDateKey();
  const yesterday = shiftDateKey(today, -1);
  const d = parseDateKey(dateKey);
  const base = new Intl.DateTimeFormat(intlLocale, {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  }).format(d);
  if (dateKey === today) return `${todayLabel} · ${base}`;
  if (dateKey === yesterday) return `${yesterdayLabel} · ${base}`;
  return base;
}

/**
 * Adjusts an HH:MM string on a given dateKey into Unix ms timestamp.
 */
export function buildTimestampFromDateAndTime(dateKey: string, timeHM: string): number {
  const date = parseDateKey(dateKey);
  const [hh, mm] = timeHM.split(':').map(Number);
  if (Number.isFinite(hh) && Number.isFinite(mm)) {
    date.setHours(hh, mm, 0, 0);
  }
  return date.getTime();
}
