import { useMemo } from 'react';
import { backtest } from '../engine/backtest';
import { overloadThreshold, weeklyLoad } from '../engine/load';
import type { Assessment, Dataset, IsoDate } from '../engine/types';
import { TYPE_LABEL, dayLabel, pct, weekLabel } from '../lib/format';

function overloadedByWeek(data: Dataset, assessments: Assessment[], weeks: IsoDate[]): number[] {
  const limit = overloadThreshold(data.settings);
  return weeks.map((w) =>
    data.groups.reduce((n, g) => n + ((weeklyLoad(g, assessments, data.settings).get(w) ?? 0) > limit + 1e-9 ? g.size : 0), 0),
  );
}

function Compare({ label, before, after, unit = '' }: { label: string; before: number; after: number; unit?: string }) {
  const change = before > 0 ? Math.round(((after - before) / before) * 100) : 0;
  return (
    <div className="figure big">
      <span className="figure-value">
        <span className="was">{before}{unit}</span> → {after}{unit}
      </span>
      <span className="figure-label">
        {label}
        {change !== 0 && <b className={change < 0 ? 'good' : 'bad'}> {change > 0 ? '+' : ''}{change}%</b>}
      </span>
    </div>
  );
}

function WeekChart({ weeks, before, after }: { weeks: IsoDate[]; before: number[]; after: number[] }) {
  const max = Math.max(1, ...before, ...after);
  const W = 1100;
  const H = 300;
  const pad = { l: 40, r: 8, t: 28, b: 40 };
  const slot = (W - pad.l - pad.r) / weeks.length;
  const bar = Math.min(40, slot / 4);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const ticks = [0, Math.round(max / 2), max];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Students over the weekly limit, before and after EvenWeek">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="grid" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="tick">{t}</text>
        </g>
      ))}
      {weeks.map((w, i) => {
        const cx = pad.l + slot * i + slot / 2;
        return (
          <g key={w}>
            <rect x={cx - bar - 2} y={y(before[i])} width={bar} height={y(0) - y(before[i])} className="bar-before" rx={3} />
            <rect x={cx + 2} y={y(after[i])} width={bar} height={y(0) - y(after[i])} className="bar-after" rx={3} />
            {before[i] > 0 && <text x={cx - bar / 2 - 2} y={y(before[i]) - 8} textAnchor="middle" className="tick strong">{before[i]}</text>}
            {after[i] > 0 && <text x={cx + bar / 2 + 2} y={y(after[i]) - 8} textAnchor="middle" className="tick strong">{after[i]}</text>}
            <text x={cx} y={H - pad.b + 24} textAnchor="middle" className="tick">{weekLabel(w)}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function BacktestView({ data }: { data: Dataset }) {
  const result = useMemo(() => backtest(data), [data]);
  const limit = overloadThreshold(data.settings);
  const weeks = result.before.weeks;
  const courseName = (id: string) => data.courses.find((c) => c.id === id)?.name ?? id;

  if (data.assessments.length === 0) return <p className="muted">Add assessments on the Data tab to run a backtest.</p>;

  return (
    <div className="backtest">
      <div className="panel">
        <div className="panel-head">
          <h2>What if every teacher had used EvenWeek?</h2>
          <p className="muted">
            The calendar is replayed in date order. Each teacher sees only what was already scheduled. EvenWeek steps in only when the real date breaks the
            {` ${data.settings.maxExamsPerDay}`}-exams-a-day rule or pushes someone's week over the limit, and it never moves an assessment more than five school days.
          </p>
        </div>
        <div className="summary">
          <Compare label="student-weeks over the limit" before={result.before.overloadedStudentWeeks} after={result.after.overloadedStudentWeeks} />
          <Compare label="student-days with 2+ exams" before={result.before.doubleExamStudentDays} after={result.after.doubleExamStudentDays} />
          <Compare label="busiest week, share of the limit" before={pct(result.before.peakWeekLoad, limit)} after={pct(result.after.peakWeekLoad, limit)} unit="%" />
          <div className="figure big">
            <span className="figure-value">{result.moves.length} of {data.assessments.length}</span>
            <span className="figure-label">assessments moved</span>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Students over the limit, week by week</h2>
          <p className="legend">
            <span><i className="bar-before" /> real calendar</span>
            <span><i className="bar-after" /> with EvenWeek</span>
          </p>
        </div>
        <WeekChart weeks={weeks} before={overloadedByWeek(data, data.assessments, weeks)} after={overloadedByWeek(data, result.calendar, weeks)} />
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>The moves</h2>
        </div>
        {result.moves.length === 0 ? (
          <p className="muted">Nothing needed to move. This calendar already keeps everyone under the limit.</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Assessment</th><th>Real date</th><th>EvenWeek date</th><th>Change</th></tr>
            </thead>
            <tbody>
              {result.moves.map((m) => (
                <tr key={m.assessment.id}>
                  <td>
                    {courseName(m.assessment.courseId)} <span className={`chip chip-${m.assessment.type}`}>{TYPE_LABEL[m.assessment.type]}</span>
                    {m.assessment.title && <span className="muted small block">{m.assessment.title}</span>}
                  </td>
                  <td>{dayLabel(m.from)}</td>
                  <td>{dayLabel(m.to)}</td>
                  <td>{Math.abs(m.shift)} school {Math.abs(m.shift) === 1 ? 'day' : 'days'} {m.shift > 0 ? 'later' : 'earlier'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="muted small">
          Limits of this test: the five-day window is an assumption, the model does not know a teacher's unit plan, and choosing dates one by one does not
          promise the best possible calendar.
        </p>
      </div>
    </div>
  );
}
