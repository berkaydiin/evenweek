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
              <defs>
                <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#4cc9ff" />
                  <stop offset="1" stopColor="#16c48b" />
                </linearGradient>
              </defs>
              <rect width="40" height="40" rx="12" fill="url(#lg)" />
              <rect x="8.5" y="15" width="5" height="17" rx="2.5" fill="#08111f" />
              <rect x="17.5" y="15" width="5" height="17" rx="2.5" fill="#08111f" />
              <rect x="26.5" y="15" width="5" height="17" rx="2.5" fill="#08111f" />
              <rect x="8" y="9" width="24" height="3" rx="1.5" fill="#08111f" />
            </svg>
            <span>
              <span className="brand-name">EvenWeek</span>
              <span className="brand-line">Pick test dates that don't bury anyone</span>
            </span>
          </div>
            <nav className="tabs" aria-label="Sections">
            {TABS.map((t) => (
              <a key={t.id} href={`#${t.id}`} className={tab === t.id ? 'tab on' : 'tab'} aria-current={tab === t.id ? 'page' : undefined}>
                {t.label}
              </a>
            ))}
          </nav>
          <span className={isSample ? 'badge' : 'badge mine'}>{isSample ? 'Synthetic demo data' : 'Your calendar'}</span>
        </div>
      </header>

      <main className="wrap content">
        {tab === 'plan' && <PlanView key={JSON.stringify(data.courses)} data={data} onSchedule={(a) => setData({ ...data, assessments: [...data.assessments, a] })} />}
        {tab === 'student' && <StudentView data={data} />}
        {tab === 'backtest' && <BacktestView data={data} />}
        {tab === 'data' && <DataView data={data} setData={setData} reset={reset} isSample={isSample} />}
      </main>

      <footer className="wrap foot muted small">
        Built for Cosmo Hacks 2026 by Berk and Egemen. <a href="https://github.com/berkaydiin/evenweek">Source code on GitHub</a>.
      </footer>
    </div>
  );
}
