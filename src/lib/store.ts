import { useCallback, useEffect, useState } from 'react';
import type { Dataset } from '../engine/types';
import sample from '../data/sample.json';

const KEY = 'evenweek.dataset.v1';

export const SAMPLE = sample as unknown as Dataset;

function load(): Dataset {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Dataset;
  } catch {
    // Storage can be blocked or hold bad data: fall back to the sample.
  }
  return SAMPLE;
}

/** The calendar the app works on. Changes are kept in this browser only. */
export function useDataset() {
  const [data, setData] = useState<Dataset>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      // Not saving is fine: the app still works for this visit.
    }
  }, [data]);

  const reset = useCallback(() => setData(SAMPLE), []);
  return { data, setData, reset, isSample: data === SAMPLE || JSON.stringify(data) === JSON.stringify(SAMPLE) };
}

/** Checks the shape of an imported file before it replaces the calendar. */
export function parseDataset(text: string): Dataset {
  const d = JSON.parse(text);
  const ok =
    d &&
    Array.isArray(d.courses) &&
    Array.isArray(d.groups) &&
    Array.isArray(d.assessments) &&
    d.settings &&
    typeof d.settings.overloadAtExams === 'number' &&
    Array.isArray(d.settings.kernel);
  if (!ok) throw new Error('This file is not an EvenWeek calendar (needs courses, groups, assessments and settings).');
  return d as Dataset;
}

export function download(filename: string, text: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
