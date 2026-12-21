import { useMemo, useState } from 'react';
import { addDays, weekStart } from '../engine/dates';
import { overloadThreshold, weeklyLoad } from '../engine/load';
import { dataRange, weeksBetween } from '../engine/metrics';
import { rankDates, scoreDate, type Candidate } from '../engine/suggest';
import type { Assessment, AssessmentType, Dataset } from '../engine/types';
import { TYPE_LABEL, dayLabel, pct, weekLabel } from '../lib/format';
import { heatColor } from '../lib/heat';
import Heatmap from './Heatmap';
import SummaryBar from './SummaryBar';
import WeekAgenda from './WeekAgenda';

interface Props {
  data: Dataset;
  onSchedule: (a: Assessment) => void;
}

const RANK = ['Best date', 'Second choice', 'Third choice'];

function Meter({ share }: { share: number }) {
  const { bg } = heatColor(share);
  return (
    <span className="meter" aria-hidden>
      <i style={{ width: `${Math.min(100, (share / 1.5) * 100)}%`, background: bg }} />
      <b style={{ left: `${100 / 1.5}%` }} />
    </span>
  );
}

export default function PlanView({ data, onSchedule }: Props) {
  const range = dataRange(data);
  const first = range ? weekStart(range.start) : weekStart(new Date().toISOString().slice(0, 10));
  const last = range ? addDays(weekStart(range.end), 4) : addDays(first, 18);

  const [courseId, setCourseId] = useState(data.courses[0]?.id ?? '');
  const [type, setType] = useState<AssessmentType>('exam');
  const [title, setTitle] = useState('');
  const [windowStart, setWindowStart] = useState(addDays(first, 7));
  const [windowEnd, setWindowEnd] = useState(last);
  const [ranked, setRanked] = useState<Candidate[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [myDate, setMyDate] = useState('');
  const [notice, setNotice] = useState('');

  const draft = { courseId, type, windowStart, windowEnd, title: title.trim() || undefined };
  const limit = overloadThreshold(data.settings);
  const weeks = useMemo(() => {
    const s = windowStart < first ? windowStart : first;
    const e = windowEnd > last ? windowEnd : last;
    return weeksBetween(s, e);
  }, [first, last, windowStart, windowEnd]);

  const preview: Assessment | null = selected ? { id: '__preview__', courseId, type, date: selected, title: draft.title } : null;

  function find() {
    setNotice('');
    if (windowEnd < windowStart) {
      setNotice('The window ends before it starts.');
      setRanked(null);
      return;
    }
    const r = rankDates(data, draft);
    setRanked(r);
    setSelected(r[0]?.date ?? null);
    setShowAll(false);
    if (r.length === 0) setNotice('This class does not meet on any school day in that window.');
  }

  function schedule() {
    if (!selected) return;
    onSchedule({ id: `a${Date.now()}`, courseId, type, date: selected, title: draft.title });
    const name = data.courses.find((c) => c.id === courseId)?.name ?? courseId;
    setNotice(`${name} ${TYPE_LABEL[type].toLowerCase()} scheduled on ${dayLabel(selected)}.`);
    setRanked(null);
    setSelected(null);
  }

  const worst = weeks
    .map((w) => ({ w, n: data.groups.reduce((n, g) => n + ((weeklyLoad(g, data.assessments, data.settings).get(w) ?? 0) > limit + 1e-9 ? g.size : 0), 0) }))
    .sort((a, b) => b.n - a.n)[0];
  const total = data.groups.reduce((n, g) => n + g.size, 0);

  const mine = myDate && ranked ? scoreDate(data, draft, myDate) : null;
  const myRank = mine && ranked ? ranked.findIndex((c) => c.date === myDate) + 1 : 0;
  const top = ranked?.slice(0, 3) ?? [];

  return (
    <>
    <section className="hero">
          <p className="eyebrow">This term at a glance</p>
          <h1>
            {worst && worst.n > 0 ? (
              <>The week of {weekLabel(worst.w)} puts <em>{worst.n} of {total}</em> students over the limit.</>
            ) : (
              <>Every student stays under the weekly limit.</>
            )}
          </h1>
          <SummaryBar data={data} weeks={weeks} preview={preview} />
        </section>
    <div className="plan">
      <div className="plan-main">
        <div className="panel">
          <div className="panel-head">
            <h2>Weekly load by course combination</h2>
            <p className="muted small">
              Each cell is that week's work as a share of the limit ({data.settings.overloadAtExams} exams' worth). Bars inside show the five school days.
              {courseId && ' Rows marked in blue take the selected course.'}
            </p>
          </div>
          <Heatmap data={data} weeks={weeks} preview={preview} courseId={courseId} />
        </div>
        <div className="panel">
          <div className="panel-head">
            <h2>What is due each week</h2>
          </div>
          <WeekAgenda data={data} weeks={weeks} preview={preview} />
        </div>
      </div>

      <aside className="plan-side">
        <form
          className="panel form"
          onSubmit={(e) => {
            e.preventDefault();
            find();
          }}
        >
          <h2>Plan a new assessment</h2>
          <label>
            Course
            <select value={courseId} onChange={(e) => { setCourseId(e.target.value); setRanked(null); setSelected(null); }}>
              {data.courses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <div className="row">
            <label>
              Type
              <select value={type} onChange={(e) => { setType(e.target.value as AssessmentType); setRanked(null); setSelected(null); }}>
                {(Object.keys(TYPE_LABEL) as AssessmentType[]).map((t) => (
                  <option key={t} value={t}>{TYPE_LABEL[t]}</option>
                ))}
              </select>
            </label>
            <label>
              Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Optional" />
            </label>
          </div>
          <div className="row">
            <label>
              Earliest date
              <input type="date" value={windowStart} onChange={(e) => { setWindowStart(e.target.value); setRanked(null); setSelected(null); }} required />
            </label>
            <label>
              Latest date
              <input type="date" value={windowEnd} onChange={(e) => { setWindowEnd(e.target.value); setRanked(null); setSelected(null); }} required />
            </label>
          </div>
          <button className="btn primary" type="submit">Find the best dates</button>
          {notice && <p className="notice" role="status">{notice}</p>}
        </form>

        {ranked && ranked.length > 0 && (
          <div className="results">
            {top.map((c, i) => (
              <button
                type="button"
                key={c.date}
                className={selected === c.date ? 'card candidate selected' : 'card candidate'}
                onClick={() => setSelected(c.date)}
                aria-pressed={selected === c.date}
              >
                <span className="cand-num" aria-hidden>{i + 1}</span>
                <span className="cand-body">
                  <span className="cand-rank">{RANK[i]}</span>
                  <span className="cand-date">{dayLabel(c.date)}</span>
                  <span className="cand-reason">{c.reason}</span>
                  <span className="cand-meter">
                    <span className="cand-meter-label">Busiest student's week <b>{pct(c.worstWeekLoad, limit)}%</b> of the limit</span>
                    <Meter share={c.worstWeekLoad / limit} />
                  </span>
                </span>
              </button>
            ))}
            {selected && (
              <button type="button" className="btn primary wide" onClick={schedule}>
                Schedule it on {dayLabel(selected)}
              </button>
            )}

            <div className="panel compare">
              <label>
                Had a date in mind? Check it
                <input type="date" value={myDate} min={windowStart} max={windowEnd} onChange={(e) => setMyDate(e.target.value)} />
              </label>
              {mine && (
                <p className="small">
                  <b>{dayLabel(mine.date)}</b>
                  {myRank > 0 ? ` ranks ${myRank} of ${ranked.length}. ` : ' is not a class day for this course. '}
                  {mine.reason}{' '}
                  <button type="button" className="link" onClick={() => setSelected(mine.date)}>Show it on the map</button>
                </p>
              )}
            </div>

            <button type="button" className="link" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Hide the full ranking' : `See all ${ranked.length} dates ranked`}
            </button>
            {showAll && (
              <table className="table small">
                <thead>
                  <tr><th>#</th><th>Date</th><th>Busiest week</th><th>Over limit</th><th>Exam rule</th></tr>
                </thead>
                <tbody>
                  {ranked.map((c, i) => (
                    <tr key={c.date} className={selected === c.date ? 'on' : ''} onClick={() => setSelected(c.date)}>
                      <td>{i + 1}</td>
                      <td>{dayLabel(c.date)}</td>
                      <td>{pct(c.worstWeekLoad, limit)}%</td>
                      <td>{c.studentsInOverloadedWeek}</td>
                      <td>{c.studentsOverExamLimit ? `${c.studentsOverExamLimit} over` : 'OK'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </aside>
    </div>
    </>
  );
}
