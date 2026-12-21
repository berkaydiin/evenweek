import { overloadThreshold } from '../engine/load';
import { summarize } from '../engine/metrics';
import type { Assessment, Dataset, IsoDate } from '../engine/types';
import { pct } from '../lib/format';

interface Props {
  data: Dataset;
  weeks: IsoDate[];
  preview?: Assessment | null;
}

function Figure({ label, value, before, unit = '' }: { label: string; value: number; before?: number; unit?: string }) {
  const diff = before === undefined ? 0 : value - before;
  return (
    <div className="figure">
      <span className="figure-value">
        {value}
        {unit}
        {diff !== 0 && <span className={diff > 0 ? 'figure-diff up' : 'figure-diff down'}>{diff > 0 ? `+${diff}` : diff}{unit}</span>}
      </span>
      <span className="figure-label">{label}</span>
    </div>
  );
}

/** Headline numbers for the weeks on screen, with the change a preview would make. */
export default function SummaryBar({ data, weeks, preview }: Props) {
  if (weeks.length === 0) return null;
  const start = weeks[0];
  const end = weeks[weeks.length - 1];
  const limit = overloadThreshold(data.settings);
  const now = summarize(data, start, end);
  const next = preview ? summarize({ ...data, assessments: [...data.assessments, preview] }, start, end) : null;
  const shown = next ?? now;
  return (
    <div className="summary" aria-live="polite">
      <Figure label="student-weeks over the limit" value={shown.overloadedStudentWeeks} before={next ? now.overloadedStudentWeeks : undefined} />
      <Figure label="student-days with 2+ exams" value={shown.doubleExamStudentDays} before={next ? now.doubleExamStudentDays : undefined} />
      <Figure label="busiest week, share of the limit" value={pct(shown.peakWeekLoad, limit)} before={next ? pct(now.peakWeekLoad, limit) : undefined} unit="%" />
      <div className="figure">
        <span className="figure-value">{now.students}</span>
        <span className="figure-label">students in {data.groups.length} course combinations</span>
      </div>
    </div>
  );
}
