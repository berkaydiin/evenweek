import { addDays } from '../engine/dates';
import { assessmentsFor, dailyLoad, overloadThreshold, weeklyLoad } from '../engine/load';
import type { Assessment, Dataset, IsoDate } from '../engine/types';
import { TYPE_LABEL, dayLabel, loadBand, pct, weekLabel } from '../lib/format';

interface Props {
  data: Dataset;
  weeks: IsoDate[];
  /** A not-yet-scheduled assessment to show on top of the calendar. */
  preview?: Assessment | null;
  /** Rows of students who take this course get a marker. */
  courseId?: string;
}

const DAY_MAX = 6;

/** One row per course combination, one column per school week. */
export default function Heatmap({ data, weeks, preview, courseId }: Props) {
  const limit = overloadThreshold(data.settings);
  const withPreview = preview ? [...data.assessments, preview] : data.assessments;
  const courseName = (id: string) => data.courses.find((c) => c.id === id)?.name ?? id;

  return (
    <div className="heatmap" style={{ gridTemplateColumns: `minmax(180px, 1.4fr) repeat(${weeks.length}, minmax(84px, 1fr))`, ['--weeks' as string]: weeks.length }} role="table" aria-label="Weekly load by course combination">
      <div className="hm-corner" role="columnheader">
        Course combination
      </div>
      {weeks.map((w) => (
        <div key={w} className="hm-week" role="columnheader">
          {weekLabel(w)}
        </div>
      ))}

      {data.groups.map((g) => {
        const before = weeklyLoad(g, data.assessments, data.settings);
        const after = weeklyLoad(g, withPreview, data.settings);
        const daily = dailyLoad(g, withPreview, data.settings);
        const takes = courseId ? g.courseIds.includes(courseId) : false;
        const mine = assessmentsFor(g, withPreview);
        return (
          <div className="hm-row" role="row" key={g.id}>
            <div className="hm-label" role="rowheader">
              <span className={takes ? 'hm-dot on' : 'hm-dot'} aria-hidden />
              <span>
                <span className="hm-name">{g.label}</span>
                <span className="hm-size">{g.size} students</span>
              </span>
            </div>
            {weeks.map((w) => {
              const value = after.get(w) ?? 0;
              const delta = value - (before.get(w) ?? 0);
              const share = value / limit;
              const band = loadBand(share);
              const items = mine.filter((a) => a.date >= w && a.date <= addDays(w, 6));
              const tip = items.length
                ? items.map((a) => `${dayLabel(a.date)}: ${courseName(a.courseId)} ${TYPE_LABEL[a.type].toLowerCase()}`).join('\n')
                : 'Nothing due';
              return (
                <div key={w} role="cell" className={`hm-cell band-${band}${delta > 1e-9 ? ' changed' : ''}`} title={tip}>
                  <span className="hm-pct">{value > 0 ? `${pct(value, limit)}%` : '–'}</span>
                  {delta > 1e-9 && <span className="hm-delta">+{pct(delta, limit)}</span>}
                  <span className="hm-days" aria-hidden>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <i key={i} style={{ height: `${Math.min(1, (daily.get(addDays(w, i)) ?? 0) / DAY_MAX) * 100}%` }} />
                    ))}
                  </span>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
