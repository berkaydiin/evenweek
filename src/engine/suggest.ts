import { addDays, schoolDays, weekStart, weekday } from './dates';
import { dailyLoad, examsOnDay, overloadThreshold, weeklyLoad } from './load';
import type { Assessment, AssessmentType, Dataset, IsoDate } from './types';

/** A new assessment a teacher wants to schedule somewhere inside a window. */
export interface Draft {
  courseId: string;
  type: AssessmentType;
  windowStart: IsoDate;
  windowEnd: IsoDate;
  title?: string;
}

export interface Candidate {
  date: IsoDate;
  /** Students who would sit more exams that day than the school allows (hard rule). */
  studentsOverExamLimit: number;
  /** Highest weekly load any affected student would carry in that week. */
  worstWeekLoad: number;
  /** Sum over students of (weekly load above the limit)², so big overloads cost more. */
  overloadCost: number;
  /** Highest single-day load any affected student would carry around this date. */
  peakDayLoad: number;
  /** Students whose week would end up overloaded. */
  studentsInOverloadedWeek: number;
  /** Students who already have an exam the school day before or after. */
  studentsWithAdjacentExam: number;
  /** Students who take the course. */
  studentsAffected: number;
  /** One line a teacher can read. */
  reason: string;
}

const EPS = 1e-9;

/**
 * Scores one date for the draft: the week it falls in, and the day itself
 * plus the preparation days before it.
 */
export function scoreDate(data: Dataset, draft: Draft, date: IsoDate): Candidate {
  const { settings } = data;
  const threshold = overloadThreshold(settings);
  const tentative: Assessment = { id: '__draft__', courseId: draft.courseId, type: draft.type, date };
  const all = [...data.assessments, tentative];

  const touchedDays = settings.kernel.map((_, k) => addDays(date, -k));
  const week = weekStart(date);
  const groups = data.groups.filter((g) => g.courseIds.includes(draft.courseId));

  let studentsOverExamLimit = 0;
  let worstWeekLoad = 0;
  let overloadCost = 0;
  let peakDayLoad = 0;
  let studentsInOverloadedWeek = 0;
  let studentsAffected = 0;
  let studentsWithAdjacentExam = 0;
  const prev = addDays(date, weekday(date) === 1 ? -3 : -1);
  const next = addDays(date, weekday(date) === 5 ? 3 : 1);

  for (const group of groups) {
    studentsAffected += group.size;
    const daily = dailyLoad(group, all, settings);
    const w = weeklyLoad(group, all, settings).get(week) ?? 0;
    worstWeekLoad = Math.max(worstWeekLoad, w);
    const excess = Math.max(0, w - threshold);
    overloadCost += group.size * excess * excess;
    if (excess > EPS) studentsInOverloadedWeek += group.size;

    for (const day of touchedDays) peakDayLoad = Math.max(peakDayLoad, daily.get(day) ?? 0);

    if (examsOnDay(group, data.assessments, prev) + examsOnDay(group, data.assessments, next) > 0) {
      studentsWithAdjacentExam += group.size;
    }

    if (draft.type === 'exam' && examsOnDay(group, all, date) > settings.maxExamsPerDay) {
      studentsOverExamLimit += group.size;
    }
  }

  const candidate: Candidate = {
    date,
    studentsOverExamLimit,
    worstWeekLoad,
    overloadCost,
    peakDayLoad,
    studentsInOverloadedWeek,
    studentsWithAdjacentExam,
    studentsAffected,
    reason: '',
  };
  candidate.reason = explain(candidate, threshold, data.settings.overloadAtExams, data.settings.maxExamsPerDay);
  return candidate;
}

function explain(c: Candidate, threshold: number, overloadAtExams: number, maxExams: number): string {
  if (c.studentsOverExamLimit > 0) {
    return `${c.studentsOverExamLimit} students would sit more than ${maxExams} exams that day.`;
  }
  if (c.studentsInOverloadedWeek > 0) {
    return `${c.studentsInOverloadedWeek} of ${c.studentsAffected} students would carry more than ${overloadAtExams} exams' worth of work that week.`;
  }
  const pct = Math.round((c.worstWeekLoad / threshold) * 100);
  const nearby =
    c.studentsWithAdjacentExam > 0
      ? `${c.studentsWithAdjacentExam} students have another exam the day before or after.`
      : 'Nobody has another exam the day before or after.';
  return `No student goes over the weekly limit (busiest week ${pct}% of it). ${nearby}`;
}

/**
 * Ranks candidates. The order is strict: the hard rule first, then the
 * worst-off student, then the total overload, then the busiest single day.
 */
export function compareCandidates(a: Candidate, b: Candidate): number {
  const keys: (keyof Candidate)[] = ['studentsOverExamLimit', 'worstWeekLoad', 'overloadCost', 'peakDayLoad'];
  for (const key of keys) {
    const diff = (a[key] as number) - (b[key] as number);
    if (Math.abs(diff) > EPS) return diff;
  }
  return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
}

/** Every school day in the window on which the course meets, best first. */
export function rankDates(data: Dataset, draft: Draft): Candidate[] {
  const course = data.courses.find((c) => c.id === draft.courseId);
  if (!course) throw new Error(`Unknown course: ${draft.courseId}`);
  return schoolDays(draft.windowStart, draft.windowEnd)
    .filter((d) => course.meetingDays.includes(weekday(d)))
    .map((d) => scoreDate(data, draft, d))
    .sort(compareCandidates);
}

/** The best `topN` dates for the draft. */
export function suggestDates(data: Dataset, draft: Draft, topN = 3): Candidate[] {
  return rankDates(data, draft).slice(0, topN);
}
