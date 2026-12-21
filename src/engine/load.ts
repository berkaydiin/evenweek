import { addDays, weekStart } from './dates';
import type { Assessment, Dataset, Group, IsoDate, Settings } from './types';

/** Load per day, keyed by ISO date. Days with no load are absent. */
export type DailyLoad = Map<IsoDate, number>;
/** Load per week, keyed by the Monday of the week. */
export type WeeklyLoad = Map<IsoDate, number>;

/** Total load one assessment adds once its preparation is spread out. */
export function assessmentLoad(type: Assessment['type'], settings: Settings): number {
  const spread = settings.kernel.reduce((sum, k) => sum + k, 0);
  return settings.weights[type] * spread;
}

/** Weekly load above which a week counts as overloaded. */
export function overloadThreshold(settings: Settings): number {
  return settings.overloadAtExams * assessmentLoad('exam', settings);
}

/** Assessments that a group's students actually sit. */
export function assessmentsFor(group: Group, assessments: Assessment[]): Assessment[] {
  const courses = new Set(group.courseIds);
  return assessments.filter((a) => courses.has(a.courseId));
}

/**
 * Daily load for one group: each assessment puts weight × kernel[k]
 * on the day k days before it.
 */
export function dailyLoad(group: Group, assessments: Assessment[], settings: Settings): DailyLoad {
  const load: DailyLoad = new Map();
  for (const a of assessmentsFor(group, assessments)) {
    const w = settings.weights[a.type];
    settings.kernel.forEach((k, daysBefore) => {
      const day = addDays(a.date, -daysBefore);
      load.set(day, (load.get(day) ?? 0) + w * k);
    });
  }
  return load;
}

/**
 * Weekly load for one group. An assessment's whole load counts in the week it
 * is due, even when some preparation falls on the weekend before. Otherwise a
 * Monday exam would look lighter than a Friday one.
 */
export function weeklyLoad(group: Group, assessments: Assessment[], settings: Settings): WeeklyLoad {
  const weeks: WeeklyLoad = new Map();
  for (const a of assessmentsFor(group, assessments)) {
    const week = weekStart(a.date);
    weeks.set(week, (weeks.get(week) ?? 0) + assessmentLoad(a.type, settings));
  }
  return weeks;
}

/** Number of exams a group sits on one day. */
export function examsOnDay(group: Group, assessments: Assessment[], date: IsoDate): number {
  return assessmentsFor(group, assessments).filter((a) => a.type === 'exam' && a.date === date).length;
}

export interface GroupLoad {
  group: Group;
  daily: DailyLoad;
  weekly: WeeklyLoad;
}

/** Daily and weekly load for every group in the dataset. */
export function allGroupLoads(data: Dataset): GroupLoad[] {
  return data.groups.map((group) => {
    const daily = dailyLoad(group, data.assessments, data.settings);
    return { group, daily, weekly: weeklyLoad(group, data.assessments, data.settings) };
  });
}
