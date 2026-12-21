import { addDays, schoolDays, weekday } from './dates';
import { summarize, type Summary } from './metrics';
import { compareCandidates, scoreDate, type Candidate } from './suggest';
import type { Assessment, Dataset, IsoDate } from './types';

export interface Move {
  assessment: Assessment;
  from: IsoDate;
  to: IsoDate;
  /** School days moved; negative means earlier. */
  shift: number;
}

export interface BacktestResult {
  before: Summary;
  after: Summary;
  calendar: Assessment[];
  moves: Move[];
}

export interface BacktestOptions {
  /** How far a teacher would accept moving an assessment, in school days each way. */
  maxShift: number;
}

const RANK_KEYS: (keyof Candidate)[] = ['studentsOverExamLimit', 'worstWeekLoad', 'overloadCost', 'peakDayLoad'];

function sameScore(a: Candidate, b: Candidate): boolean {
  return RANK_KEYS.every((k) => Math.abs((a[k] as number) - (b[k] as number)) < 1e-9);
}

/** School days within `maxShift` school days of `date` on which the course meets. */
export function shiftWindow(date: IsoDate, maxShift: number, meetingDays: number[]): IsoDate[] {
  const around = schoolDays(addDays(date, -3 * maxShift), addDays(date, 3 * maxShift));
  const i = around.indexOf(date);
  const near = i < 0 ? [date] : around.slice(Math.max(0, i - maxShift), i + maxShift + 1);
  return near.filter((d) => d === date || meetingDays.includes(weekday(d)));
}

/**
 * Replays a past calendar in date order, as if each teacher had used EvenWeek
 * when setting the date. A teacher only sees what was already scheduled.
 * EvenWeek only steps in when the real date would break the exams-per-day rule
 * or overload someone's week; then the best date within reach is taken.
 */
export function backtest(data: Dataset, options: BacktestOptions = { maxShift: 5 }): BacktestResult {
  const ordered = [...data.assessments].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id.localeCompare(b.id)));
  const placed: Assessment[] = [];
  const moves: Move[] = [];

  for (const a of ordered) {
    const course = data.courses.find((c) => c.id === a.courseId);
    const window = shiftWindow(a.date, options.maxShift, course?.meetingDays ?? [1, 2, 3, 4, 5]);
    const soFar: Dataset = { ...data, assessments: placed };
    const draft = { courseId: a.courseId, type: a.type, windowStart: a.date, windowEnd: a.date };
    const scored = window.map((d) => scoreDate(soFar, draft, d)).sort(compareCandidates);
    const original = scored.find((c) => c.date === a.date)!;
    const warned = original.studentsOverExamLimit > 0 || original.studentsInOverloadedWeek > 0;
    const best = !warned || sameScore(scored[0], original) ? original : scored[0];

    placed.push({ ...a, date: best.date });
    if (best.date !== a.date) {
      const days = schoolDays(best.date < a.date ? best.date : a.date, best.date < a.date ? a.date : best.date).length - 1;
      moves.push({ assessment: a, from: a.date, to: best.date, shift: best.date < a.date ? -days : days });
    }
  }

  const dates = [...data.assessments.map((a) => a.date), ...placed.map((a) => a.date)].sort();
  const start = dates[0];
  const end = dates[dates.length - 1];
  return {
    before: summarize(data, start, end),
    after: summarize({ ...data, assessments: placed }, start, end),
    calendar: placed,
    moves,
  };
}
