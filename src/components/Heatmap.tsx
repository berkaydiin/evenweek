import { addDays } from '../engine/dates';
import { assessmentsFor, dailyLoad, overloadThreshold, weeklyLoad } from '../engine/load';
import type { Assessment, Dataset, IsoDate } from '../engine/types';
import { TYPE_LABEL, dayLabel, pct, weekLabel } from '../lib/format';
import { HEAT_GRADIENT, heatColor } from '../lib/heat';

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
  const overByWeek = weeks.map((w) =>
    data.groups.reduce((n, g) => n + ((weeklyLoad(g, withPreview, data.settings).get(w) ?? 0) > limit + 1e-9 ? g.size : 0), 0),
  );

  return (
    <>
      <div
        className="heatmap"
        style={{ gridTemplateColumns: `minmax(188px, 1.5fr) repeat(${weeks.length}, minmax(86px, 1fr))`, ['--weeks' as string]: weeks.length }}
        role="table"
        aria-label="Weekly load by course combination"
      >
        <div className="hm-corner" role="columnheader">
          Course combination
        </div>
        {weeks.map((w, i) => (
          <div key={w} className="hm-week" role="columnheader">
            <span>{weekLabel(w)}</span>
            <span className={overByWeek[i] ? 'hm-week-over hot' : 'hm-week-over'}>{overByWeek[i] ? `${overByWeek[i]} over` : 'all clear'}</span>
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
              <div className={takes ? 'hm-label takes' : 'hm-label'} role="rowheader">
                <span className="hm-name">{g.label}</span>
                <span className="hm-size">
                  {g.size} students{takes && <span className="hm-takes"> · takes it</span>}
                </span>
              </div>
              {weeks.map((w) => {
                const value = after.get(w) ?? 0;
                const delta = value - (before.get(w) ?? 0);
                const { bg, fg } = heatColor(value / limit);
                const items = mine.filter((a) => a.date >= w && a.date <= addDays(w, 6));
                const tip = items.length
                  ? items.map((a) => `${dayLabel(a.date)}: ${courseName(a.courseId)} ${TYPE_LABEL[a.type].toLowerCase()}`).join('\n')
                  : 'Nothing due';
                return (
                  <div key={w} role="cell" className={delta > 1e-9 ? 'hm-cell changed' : 'hm-cell'} style={{ background: bg, color: fg }} title={tip}>
                    <span className="hm-pct">{value > 0 ? `${pct(value, limit)}%` : '·'}</span>
                    {delta > 1e-9 && <span className="hm-delta">+{pct(delta, limit)}</span>}
                    <span className="hm-days" aria-hidden>
                      {[0, 1, 2, 3, 4].map((i) => (
                        <i key={i} style={{ height: `${Math.max(8, Math.min(1, (daily.get(addDays(w, i)) ?? 0) / DAY_MAX) * 100)}%`, opacity: daily.get(addDays(w, i)) ? 0.55 : 0.15 }} />
                      ))}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="heat-legend" aria-label="Colour key: share of the weekly limit">
        <span className="heat-bar" style={{ background: HEAT_GRADIENT }} />
        <span className="heat-ticks">
          <span style={{ left: '0%' }}>0%</span>
          <span style={{ left: '25%' }}>50%</span>
          <span style={{ left: '50%' }}>100% limit</span>
          <span style={{ left: '75%' }}>150%</span>
          <span style={{ left: '100%' }}>200%+</span>
        </span>
      </div>
    </>
  );
}
