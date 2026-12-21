import { addDays, weekday } from '../engine/dates';
import type { AssessmentType, IsoDate } from '../engine/types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** "Wed 13 Jan" */
export function dayLabel(date: IsoDate): string {
  return `${DAYS[weekday(date) - 1]} ${Number(date.slice(8))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
}

/** "13 Jan" */
export function shortDate(date: IsoDate): string {
  return `${Number(date.slice(8))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
}

/** "11–15 Jan" for the school week that starts on `monday`. */
export function weekLabel(monday: IsoDate): string {
  const friday = addDays(monday, 4);
  const sameMonth = monday.slice(5, 7) === friday.slice(5, 7);
  return sameMonth ? `${Number(monday.slice(8))}–${shortDate(friday)}` : `${shortDate(monday)} – ${shortDate(friday)}`;
}

export const TYPE_LABEL: Record<AssessmentType, string> = {
  exam: 'Exam',
  project: 'Project',
  essay: 'Essay',
  quiz: 'Quiz',
};

export function pct(value: number, limit: number): number {
  return limit > 0 ? Math.round((value / limit) * 100) : 0;
}

/** Colour band for a weekly load, as a share of the limit. */
export function loadBand(share: number): 'none' | 'low' | 'mid' | 'high' | 'over' {
  if (share <= 0) return 'none';
  if (share < 0.5) return 'low';
  if (share < 0.8) return 'mid';
  if (share <= 1 + 1e-9) return 'high';
  return 'over';
}
