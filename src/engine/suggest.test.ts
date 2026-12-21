import { describe, expect, it } from 'vitest';
import { rankDates, scoreDate, suggestDates } from './suggest';
import { DEFAULT_SETTINGS, type Dataset } from './types';

const everyDay = [1, 2, 3, 4, 5];

function dataset(assessments: Dataset['assessments'], mathDays = everyDay): Dataset {
  return {
    courses: [
      { id: 'math', name: 'Math', meetingDays: mathDays },
      { id: 'phys', name: 'Physics', meetingDays: everyDay },
      { id: 'chem', name: 'Chemistry', meetingDays: everyDay },
    ],
    groups: [
      { id: 'a', label: 'Math + Physics + Chemistry', size: 20, courseIds: ['math', 'phys', 'chem'] },
      { id: 'b', label: 'Math only', size: 10, courseIds: ['math'] },
    ],
    assessments,
    settings: DEFAULT_SETTINGS,
  };
}

describe('suggestDates', () => {
  it('moves a new exam away from a week that is already full', () => {
    const data = dataset([
      { id: '1', courseId: 'phys', type: 'exam', date: '2027-01-06' },
      { id: '2', courseId: 'chem', type: 'project', date: '2027-01-07' },
    ]);
    const [best] = suggestDates(data, { courseId: 'math', type: 'exam', windowStart: '2027-01-04', windowEnd: '2027-01-15' });
    expect(best.date >= '2027-01-11').toBe(true);
    expect(best.studentsInOverloadedWeek).toBe(0);
  });

  it('flags a day that breaks the exams-per-day rule and ranks it last', () => {
    const data = dataset([
      { id: '1', courseId: 'phys', type: 'exam', date: '2027-01-12' },
      { id: '2', courseId: 'chem', type: 'exam', date: '2027-01-12' },
    ]);
    const draft = { courseId: 'math', type: 'exam' as const, windowStart: '2027-01-11', windowEnd: '2027-01-15' };
    const tuesday = scoreDate(data, draft, '2027-01-12');
    expect(tuesday.studentsOverExamLimit).toBe(20);
    expect(tuesday.reason).toMatch(/20 students would sit more than 2 exams/);
    expect(rankDates(data, draft).at(-1)?.date).toBe('2027-01-12');
  });

  it('avoids back-to-back exam days inside the same week', () => {
    const data = dataset([{ id: '1', courseId: 'phys', type: 'exam', date: '2027-01-13' }]);
    const [best, second] = suggestDates(data, { courseId: 'math', type: 'exam', windowStart: '2027-01-14', windowEnd: '2027-01-15' });
    expect(best.date).toBe('2027-01-15');
    expect(second.studentsWithAdjacentExam).toBe(20);
    expect(second.reason).toMatch(/20 students have another exam the day before or after/);
  });

  it('only offers days when the class meets', () => {
    const data = dataset([], [1, 3]);
    const dates = rankDates(data, { courseId: 'math', type: 'quiz', windowStart: '2027-01-11', windowEnd: '2027-01-15' }).map((c) => c.date);
    expect(dates.sort()).toEqual(['2027-01-11', '2027-01-13']);
  });

  it('returns at most three suggestions with a readable reason', () => {
    const data = dataset([]);
    const top = suggestDates(data, { courseId: 'math', type: 'exam', windowStart: '2027-01-11', windowEnd: '2027-01-22' });
    expect(top).toHaveLength(3);
    expect(top[0].studentsAffected).toBe(30);
    expect(top[0].reason).toMatch(/No student goes over the weekly limit/);
    expect(top[0].reason).toMatch(/Nobody has another exam the day before or after/);
  });
});
