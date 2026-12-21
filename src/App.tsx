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
            <svg className="logo" viewBox="0 0 40 40" aria-hidden>
              <rect width="40" height="40" rx="11" fill="#f4efe4" />
              <rect x="8" y="22" width="4.5" height="10" rx="2" fill="#e8524c" />
              <rect x="14.6" y="14" width="4.5" height="18" rx="2" fill="#ffa65e" />
              <rect x="21.2" y="18" width="4.5" height="14" rx="2" fill="#ffde8c" />
              <rect x="27.8" y="20" width="4.5" height="12" rx="2" fill="#9fcf9a" />
              <path d="M7 11.5h26" stroke="#14232e" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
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
