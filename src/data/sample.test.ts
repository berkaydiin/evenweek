import { describe, expect, it } from 'vitest';
import { summarize } from '../engine/metrics';
import { suggestDates } from '../engine/suggest';
import type { Dataset } from '../engine/types';
import sample from './sample.json';

const data = sample as unknown as Dataset;

describe('sample data', () => {
  it('has a crunch week in mid-January for the demo', () => {
    const s = summarize(data);
    expect(s.students).toBe(120);
    expect(s.overloadedStudentWeeks).toBeGreaterThan(0);
  });

  it('steers a new Math AA exam out of the crunch week', () => {
    const top = suggestDates(data, { courseId: 'mathAA', type: 'exam', windowStart: '2027-01-11', windowEnd: '2027-01-29' });
    for (const c of top) expect(c.date >= '2027-01-18').toBe(true);
    expect(top[0].studentsInOverloadedWeek).toBe(0);
  });
});
