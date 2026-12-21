import { describe, expect, it } from 'vitest';
import sample from '../data/sample.json';
import { backtest, shiftWindow } from './backtest';
import { schoolDays } from './dates';
import { DEFAULT_SETTINGS, type Dataset } from './types';

const data = sample as unknown as Dataset;

describe('shiftWindow', () => {
  it('stays within the given number of school days and on class days', () => {
    // Wednesday 13 Jan, two school days each way, class meets Mon/Wed/Fri.
    expect(shiftWindow('2027-01-13', 2, [1, 3, 5])).toEqual(['2027-01-11', '2027-01-13', '2027-01-15']);
  });
});

describe('backtest', () => {
  it('reduces overload on the crunchy sample calendar', () => {
    const r = backtest(data);
    expect(r.after.overloadedStudentWeeks).toBeLessThan(r.before.overloadedStudentWeeks);
    expect(r.after.doubleExamStudentDays).toBeLessThanOrEqual(r.before.doubleExamStudentDays);
    expect(r.moves.length).toBeGreaterThan(0);
    expect(r.calendar).toHaveLength(data.assessments.length);
  });

  it('never moves an assessment more than five school days', () => {
    const r = backtest(data);
    for (const m of r.moves) {
      const span = schoolDays(m.from < m.to ? m.from : m.to, m.from < m.to ? m.to : m.from).length - 1;
      expect(span).toBeLessThanOrEqual(5);
      expect(Math.abs(m.shift)).toBe(span);
    }
  });

  it('leaves a calm calendar alone', () => {
    const calm: Dataset = {
      courses: [{ id: 'math', name: 'Math', meetingDays: [1, 2, 3, 4, 5] }],
      groups: [{ id: 'g', label: 'Math', size: 10, courseIds: ['math'] }],
      assessments: [
        { id: '1', courseId: 'math', type: 'exam', date: '2027-01-13' },
        { id: '2', courseId: 'math', type: 'quiz', date: '2027-01-27' },
      ],
      settings: DEFAULT_SETTINGS,
    };
    expect(backtest(calm).moves).toHaveLength(0);
  });
});
