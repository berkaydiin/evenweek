import { useState } from 'react';
import { addDays, weekStart } from '../engine/dates';
import { assessmentsFor, overloadThreshold, weeklyLoad } from '../engine/load';
import { dataRange, weeksBetween } from '../engine/metrics';
import type { Dataset } from '../engine/types';
import { TYPE_LABEL, dayLabel, pct, weekLabel } from '../lib/format';
import { heatColor } from '../lib/heat';
import { groupCalendar } from '../lib/ics';
import { download } from '../lib/store';

export default function StudentView({ data }: { data: Dataset }) {
  const [groupId, setGroupId] = useState(data.groups[0]?.id ?? '');
  const group = data.groups.find((g) => g.id === groupId) ?? data.groups[0];
  const range = dataRange(data);
  if (!group || !range) return <p className="muted">Add a course combination and some assessments on the Data tab first.</p>;

  const limit = overloadThreshold(data.settings);
  const weekly = weeklyLoad(group, data.assessments, data.settings);
  const mine = assessmentsFor(group, data.assessments).sort((a, b) => a.date.localeCompare(b.date));
  const weeks = weeksBetween(weekStart(range.start), range.end);
  const courseName = (id: string) => data.courses.find((c) => c.id === id)?.name ?? id;

  return (
    <div className="student">
      <div className="panel form inline">
        <label>
          My courses
          <select value={group.id} onChange={(e) => setGroupId(e.target.value)}>
            {data.groups.map((g) => (
              <option key={g.id} value={g.id}>{g.label}</option>
            ))}
          </select>
        </label>
        <button type="button" className="btn secondary" onClick={() => download(`evenweek-${group.id}.ics`, groupCalendar(data, group), 'text/calendar')}>
          Add these dates to my calendar (.ics)
        </button>
      </div>

      <div className="weeks">
        {weeks.map((w) => {
          const value = weekly.get(w) ?? 0;
          const share = value / limit;
          const heat = heatColor(share);
          const items = mine.filter((a) => a.date >= w && a.date <= addDays(w, 6));
          return (
            <section key={w} className="panel week">
              <div className="week-head">
                <h3>{weekLabel(w)}</h3>
                <span className="pill" style={{ background: heat.bg, color: heat.fg }}>{value > 0 ? `${pct(value, limit)}% of the limit` : 'Free week'}</span>
              </div>
              <div className="meter" aria-hidden>
                <i style={{ width: `${Math.min(100, (share / 1.5) * 100)}%`, background: heat.bg }} />
                <b style={{ left: `${100 / 1.5}%` }} />
              </div>
              <ul className="list">
                {items.map((a) => (
                  <li key={a.id}>
                    <span className="list-top">
                      <span className="agenda-day">{dayLabel(a.date)}</span>
                      <span className={`chip chip-${a.type}`}>{TYPE_LABEL[a.type]}</span>
                    </span>
                    <span>{courseName(a.courseId)}</span>
                    {a.title && <span className="muted small">{a.title}</span>}
                  </li>
                ))}
                {items.length === 0 && <li className="muted">Nothing due</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
