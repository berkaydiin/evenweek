import { addDays, toDayNumber, weekStart } from './dates';
import { allGroupLoads, examsOnDay, overloadThreshold } from './load';
import type { Dataset, IsoDate } from './types';

export interface Summary {
  students: number;
  /** Mondays of the weeks the summary covers. */
  weeks: IsoDate[];
  /** Σ over students of the number of weeks they spend over the limit. Lower is better. */
  overloadedStudentWeeks: number;
  /** Σ over students of the number of days they sit two or more exams. */
  doubleExamStudentDays: number;
  peakWeekLoad: number;
  /** Mean and standard deviation of weekly load, one value per student per week. */
  meanWeekLoad: number;
  spreadWeekLoad: number;
}

/** Mondays from the week of `start` to the week of `end`. */
export function weeksBetween(start: IsoDate, end: IsoDate): IsoDate[] {
  const weeks: IsoDate[] = [];
  for (let w = weekStart(start); toDayNumber(w) <= toDayNumber(end); w = addDays(w, 7)) weeks.push(w);
  return weeks;
}

/** The first and last assessment dates in the dataset. */
export function dataRange(data: Dataset): { start: IsoDate; end: IsoDate } | null {
  if (data.assessments.length === 0) return null;
  const dates = data.assessments.map((a) => a.date).sort();
  return { start: dates[0], end: dates[dates.length - 1] };
}

/** Headline numbers used to compare two calendars (for example, before and after EvenWeek). */
export function summarize(data: Dataset, start?: IsoDate, end?: IsoDate): Summary {
  const range = dataRange(data);
  const from = start ?? range?.start;
  const to = end ?? range?.end;
  const weeks = from && to ? weeksBetween(from, to) : [];
  const threshold = overloadThreshold(data.settings);
  const loads = allGroupLoads(data);

  let students = 0;
  let overloadedStudentWeeks = 0;
  let doubleExamStudentDays = 0;
  let peakWeekLoad = 0;
  let sum = 0;
  let sumSq = 0;
  let n = 0;

  for (const { group, weekly } of loads) {
    students += group.size;
    for (const week of weeks) {
      const w = weekly.get(week) ?? 0;
      peakWeekLoad = Math.max(peakWeekLoad, w);
      if (w > threshold + 1e-9) overloadedStudentWeeks += group.size;
      sum += w * group.size;
      sumSq += w * w * group.size;
      n += group.size;
    }
    const examDays = new Set(
      data.assessments
        .filter((a) => a.type === 'exam' && group.courseIds.includes(a.courseId))
        .filter((a) => !from || !to || (a.date >= from && a.date <= to))
        .map((a) => a.date),
    );
    for (const day of examDays) {
      if (examsOnDay(group, data.assessments, day) >= 2) doubleExamStudentDays += group.size;
    }
  }

  const meanWeekLoad = n ? sum / n : 0;
  const spreadWeekLoad = n ? Math.sqrt(Math.max(0, sumSq / n - meanWeekLoad * meanWeekLoad)) : 0;
  return { students, weeks, overloadedStudentWeeks, doubleExamStudentDays, peakWeekLoad, meanWeekLoad, spreadWeekLoad };
}
