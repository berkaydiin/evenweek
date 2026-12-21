import { describe, expect, it } from 'vitest';
import { summarize, weeksBetween } from './metrics';
import { DEFAULT_SETTINGS, type Dataset } from './types';

const base: Omit<Dataset, 'assessments'> = {
  courses: [
    { id: 'math', name: 'Math', meetingDays: [1, 2, 3, 4, 5] },
    { id: 'phys', name: 'Physics', meetingDays: [1, 2, 3, 4, 5] },
    { id: 'chem', name: 'Chemistry', meetingDays: [1, 2, 3, 4, 5] },
  ],
  groups: [
    { id: 'a', label: 'All three', size: 20, courseIds: ['math', 'phys', 'chem'] },
    { id: 'b', label: 'Math only', size: 10, courseIds: ['math'] },
  ],
  settings: DEFAULT_SETTINGS,
};

describe('summarize', () => {
  it('lists the Mondays between two dates', () => {
    expect(weeksBetween('2027-01-06', '2027-01-20')).toEqual(['2027-01-04', '2027-01-11', '2027-01-18']);
  });

  it('counts overloaded student-weeks and double-exam days', () => {
    const data: Dataset = {
      ...base,
      assessments: [
        { id: '1', courseId: 'math', type: 'exam', date: '2027-01-13' },
        { id: '2', courseId: 'phys', type: 'exam', date: '2027-01-13' },
        { id: '3', courseId: 'chem', type: 'exam', date: '2027-01-14' },
      ],
    };
    const s = summarize(data);
    expect(s.students).toBe(30);
    // Group a has three exams in one week: over the two-exam limit. Group b has one.
    expect(s.overloadedStudentWeeks).toBe(20);
    expect(s.doubleExamStudentDays).toBe(20);
    expect(s.peakWeekLoad).toBeCloseTo(3 * 5.7);
  });

  it('reports a calm calendar as calm', () => {
    const data: Dataset = {
      ...base,
      assessments: [
        { id: '1', courseId: 'math', type: 'exam', date: '2027-01-13' },
        { id: '2', courseId: 'phys', type: 'exam', date: '2027-01-20' },
      ],
    };
    const s = summarize(data);
    expect(s.overloadedStudentWeeks).toBe(0);
    expect(s.doubleExamStudentDays).toBe(0);
  });
});
