import { useRef, useState } from 'react';
import type { AssessmentType, Dataset } from '../engine/types';
import { TYPE_LABEL, dayLabel } from '../lib/format';
import { download, parseDataset } from '../lib/store';

interface Props {
  data: Dataset;
  setData: (d: Dataset) => void;
  reset: () => void;
  isSample: boolean;
}

export default function DataView({ data, setData, reset, isSample }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [courseId, setCourseId] = useState(data.courses[0]?.id ?? '');
  const [type, setType] = useState<AssessmentType>('exam');
  const [date, setDate] = useState('');
  const [title, setTitle] = useState('');

  const courseName = (id: string) => data.courses.find((c) => c.id === id)?.name ?? id;
  const sorted = [...data.assessments].sort((a, b) => a.date.localeCompare(b.date));
  const s = data.settings;

  function setSetting<K extends keyof Dataset['settings']>(key: K, value: Dataset['settings'][K]) {
    setData({ ...data, settings: { ...s, [key]: value } });
  }

  async function onImport(f: File | undefined) {
    if (!f) return;
    try {
      setData(parseDataset(await f.text()));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read that file.');
    }
  }

  return (
    <div className="data">
      <div className="panel">
        <div className="panel-head">
          <h2>Your calendar</h2>
          <p className="muted">
            {isSample
              ? 'You are looking at synthetic demo data: a made-up 11th grade of 120 students. Change anything here, or import your school’s calendar as JSON.'
              : 'Your changes are saved in this browser only. Export a copy to keep it.'}
          </p>
        </div>
        <div className="actions">
          <button type="button" className="btn secondary" onClick={() => download('evenweek-calendar.json', JSON.stringify(data, null, 2))}>Export as JSON</button>
          <button type="button" className="btn secondary" onClick={() => file.current?.click()}>Import a JSON file</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
          <button type="button" className="btn secondary" onClick={reset} disabled={isSample}>Go back to the demo data</button>
        </div>
        {error && <p className="notice error" role="alert">{error}</p>}
      </div>

      <div className="panel">
        <div className="panel-head"><h2>Model settings</h2></div>
        <div className="form settings">
          {(Object.keys(TYPE_LABEL) as AssessmentType[]).map((t) => (
            <label key={t}>
              {TYPE_LABEL[t]} weight
              <input type="number" min={0} step={0.5} value={s.weights[t]} onChange={(e) => setSetting('weights', { ...s.weights, [t]: Number(e.target.value) })} />
            </label>
          ))}
          <label>
            Week is overloaded above (exams' worth)
            <input type="number" min={0.5} step={0.5} value={s.overloadAtExams} onChange={(e) => setSetting('overloadAtExams', Number(e.target.value))} />
          </label>
          <label>
            Most exams allowed on one day
            <input type="number" min={1} step={1} value={s.maxExamsPerDay} onChange={(e) => setSetting('maxExamsPerDay', Number(e.target.value))} />
          </label>
          <label>
            Preparation spread (day of, 1 day before, 2 days before)
            <input
              value={s.kernel.join(', ')}
              onChange={(e) => {
                const k = e.target.value.split(',').map((x) => Number(x.trim())).filter((x) => Number.isFinite(x) && x >= 0);
                if (k.length > 0) setSetting('kernel', k);
              }}
            />
          </label>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head"><h2>Assessments ({data.assessments.length})</h2></div>
        <form
          className="form row add"
          onSubmit={(e) => {
            e.preventDefault();
            if (!date) return;
            setData({ ...data, assessments: [...data.assessments, { id: `a${Date.now()}`, courseId, type, date, title: title.trim() || undefined }] });
            setTitle('');
          }}
        >
          <label>
            Course
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              {data.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>
            Type
            <select value={type} onChange={(e) => setType(e.target.value as AssessmentType)}>
              {(Object.keys(TYPE_LABEL) as AssessmentType[]).map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
            </select>
          </label>
          <label>
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label>
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Optional" />
          </label>
          <button className="btn primary" type="submit">Add it</button>
        </form>
        <table className="table">
          <thead><tr><th>Date</th><th>Course</th><th>Type</th><th>Title</th><th /></tr></thead>
          <tbody>
            {sorted.map((a) => (
              <tr key={a.id}>
                <td>{dayLabel(a.date)}</td>
                <td>{courseName(a.courseId)}</td>
                <td><span className={`chip chip-${a.type}`}>{TYPE_LABEL[a.type]}</span></td>
                <td>{a.title ?? ''}</td>
                <td>
                  <button type="button" className="link" onClick={() => setData({ ...data, assessments: data.assessments.filter((x) => x.id !== a.id) })}>Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Course combinations ({data.groups.length})</h2>
          <p className="muted small">Students are counted, never named. Each row is everyone who takes exactly these courses.</p>
        </div>
        <table className="table">
          <thead><tr><th>Courses</th><th>Students</th></tr></thead>
          <tbody>
            {data.groups.map((g) => (
              <tr key={g.id}>
                <td>{g.courseIds.map(courseName).join(', ')}</td>
                <td>
                  <input
                    className="num"
                    type="number"
                    min={0}
                    value={g.size}
                    aria-label={`Students in ${g.label}`}
                    onChange={(e) => setData({ ...data, groups: data.groups.map((x) => (x.id === g.id ? { ...x, size: Number(e.target.value) } : x)) })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
