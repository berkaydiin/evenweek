import type { IsoDate } from './types';

// All dates are handled as whole days in UTC so time zones never shift a date.

const MS_PER_DAY = 86_400_000;

export function toDayNumber(date: IsoDate): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / MS_PER_DAY);
}

export function fromDayNumber(day: number): IsoDate {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromDayNumber(toDayNumber(date) + days);
}

/** 1 = Monday ... 7 = Sunday. */
export function weekday(date: IsoDate): number {
  const d = new Date(`${date}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

/** The Monday of the week that contains `date`. */
export function weekStart(date: IsoDate): IsoDate {
  return addDays(date, 1 - weekday(date));
}

/** Every Monday-to-Friday date from `start` to `end`, both included. */
export function schoolDays(start: IsoDate, end: IsoDate): IsoDate[] {
  const days: IsoDate[] = [];
  for (let d = toDayNumber(start); d <= toDayNumber(end); d++) {
    const iso = fromDayNumber(d);
    if (weekday(iso) <= 5) days.push(iso);
  }
  return days;
}
