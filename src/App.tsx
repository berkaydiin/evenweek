import { useEffect, useState } from 'react';
import BacktestView from './components/BacktestView';
import DataView from './components/DataView';
import PlanView from './components/PlanView';
import StudentView from './components/StudentView';
import { useDataset } from './lib/store';

const TABS = [
  { id: 'plan', label: 'Plan a test' },
  { id: 'student', label: 'Student view' },
  { id: 'backtest', label: 'Backtest' },
  { id: 'data', label: 'Data' },
] as const;
type Tab = (typeof TABS)[number]['id'];

function tabFromHash(): Tab {
  const h = window.location.hash.replace('#', '');
  return (TABS.find((t) => t.id === h)?.id ?? 'plan') as Tab;
}

export default function App() {
  const { data, setData, reset, isSample } = useDataset();
  const [tab, setTab] = useState<Tab>(tabFromHash);

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <div className="app">
      <header className="top">
        <div className="wrap top-inner">
          <div className="brand">
            <span className="logo" aria-hidden>
              <i /><i /><i /><i /><i />
            </span>
            <span>
              <span className="brand-name">EvenWeek</span>
              <span className="brand-line">Pick test dates that don't bury anyone</span>
            </span>
          </div>
          <span className={isSample ? 'badge' : 'badge mine'}>{isSample ? 'Synthetic demo data' : 'Your calendar'}</span>
        </div>
        <nav className="wrap tabs" aria-label="Sections">
          {TABS.map((t) => (
            <a key={t.id} href={`#${t.id}`} className={tab === t.id ? 'tab on' : 'tab'} aria-current={tab === t.id ? 'page' : undefined}>
              {t.label}
            </a>
          ))}
        </nav>
      </header>

      <main className="wrap content">
        {tab === 'plan' && <PlanView key={JSON.stringify(data.courses)} data={data} onSchedule={(a) => setData({ ...data, assessments: [...data.assessments, a] })} />}
        {tab === 'student' && <StudentView data={data} />}
        {tab === 'backtest' && <BacktestView data={data} />}
        {tab === 'data' && <DataView data={data} setData={setData} reset={reset} isSample={isSample} />}
      </main>

      <footer className="wrap foot muted small">
        Built for Cosmo Hacks 2026 by Berk, Egemen, Ayşe and Selcen. <a href="https://github.com/berkaydiin/evenweek">Source code on GitHub</a>.
      </footer>
    </div>
  );
}
