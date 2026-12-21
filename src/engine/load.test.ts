import { describe, expect, it } from 'vitest';
import { schoolDays, weekStart, weekday } from './dates';
import {
  assessmentLoad,
  dailyLoad,
  examsOnDay,
  overloadThreshold,
  weeklyLoad,
} from './load';
import { DEFAULT_SETTINGS, type Assessment, type Group } from './types';

const s = DEFAULT_SETTINGS;
const group: Group = { id: 'g1', label: 'Math + Physics', size: 20, courseIds: ['math', 'phys'] };

describe('dates', () => {
  it('knows the weekday and the Monday of a week', () => {
    expect(weekday('2027-01-06')).toBe(3); // Wednesday
    expect(weekStart('2027-01-10')).toBe('2027-01-04'); // Sunday belongs to the week before
  });

  it('lists only Monday to Friday', () => {
    expect(schoolDays('2027-01-08', '2027-01-12')).toEqual(['2027-01-08', '2027-01-11', '2027-01-12']);
  });
});

describe('load', () => {
  it('spreads one exam over the two days before it', () => {
    const a: Assessment[] = [{ id: 'a', courseId: 'math', type: 'exam', date: '2027-01-06' }];
    const daily = dailyLoad(group, a, s);
    expect(daily.get('2027-01-06')).toBeCloseTo(3);
    expect(daily.get('2027-01-05')).toBeCloseTo(1.8);
    expect(daily.get('2027-01-04')).toBeCloseTo(0.9);
    expect(weeklyLoad(group, a, s).get('2027-01-04')).toBeCloseTo(assessmentLoad('exam', s));
  });

  it('ignores courses the group does not take', () => {
    const a: Assessment[] = [{ id: 'a', courseId: 'history', type: 'exam', date: '2027-01-06' }];
    expect(dailyLoad(group, a, s).size).toBe(0);
  });

  it('puts weekend preparation on the days but counts a Monday exam in its own week', () => {
    const a: Assessment[] = [{ id: 'a', courseId: 'phys', type: 'exam', date: '2027-01-11' }];
    expect(dailyLoad(group, a, s).get('2027-01-10')).toBeCloseTo(1.8);
    const weekly = weeklyLoad(group, a, s);
    expect(weekly.get('2027-01-11')).toBeCloseTo(5.7);
    expect(weekly.has('2027-01-04')).toBe(false);
  });

  it('counts exams on a day and ignores other assessment types', () => {
    const a: Assessment[] = [
      { id: 'a', courseId: 'math', type: 'exam', date: '2027-01-06' },
      { id: 'b', courseId: 'phys', type: 'quiz', date: '2027-01-06' },
    ];
    expect(examsOnDay(group, a, '2027-01-06')).toBe(1);
  });

  it('sets the overload threshold at two exams by default', () => {
    expect(overloadThreshold(s)).toBeCloseTo(2 * 3 * 1.9);
  });
});
