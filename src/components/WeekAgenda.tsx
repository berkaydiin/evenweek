import { addDays } from '../engine/dates';
import type { Assessment, Dataset, IsoDate } from '../engine/types';
import { TYPE_LABEL, dayLabel, weekLabel } from '../lib/format';

interface Props {
  data: Dataset;
  weeks: IsoDate[];
  preview?: Assessment | null;
}

/** Everything due, week by week. */
export default function WeekAgenda({ data, weeks, preview }: Props) {
  const all = preview ? [...data.assessments, preview] : data.assessments;
  const courseName = (id: string) => data.courses.find((c) => c.id === id)?.name ?? id;

  return (
    <div className="agenda" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
      {weeks.map((w) => {
        const items = all.filter((a) => a.date >= w && a.date <= addDays(w, 6)).sort((a, b) => a.date.localeCompare(b.date));
        return (
          <section key={w} className="agenda-week" aria-label={`Week of ${weekLabel(w)}`}>
            <h4>{weekLabel(w)}</h4>
            {items.length === 0 && <p className="muted small">Nothing due</p>}
            <ul>
              {items.map((a) => (
                <li key={a.id} className={a === preview ? 'agenda-item preview' : 'agenda-item'}>
                  <span className="agenda-day">{dayLabel(a.date).slice(0, 3)}</span>
                  <span>
                    <span className="agenda-course">{courseName(a.courseId)}</span>
                    <span className={`chip chip-${a.type}`}>{TYPE_LABEL[a.type]}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
