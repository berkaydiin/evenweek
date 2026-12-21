// Continuous colour ramp for load, as a share of the weekly limit, tuned for a dark page.
// Deep teal for a quiet week, emerald and lemon as it fills, then orange, rose and wine once it is over.

const STOPS: [number, [number, number, number]][] = [
  [0, [18, 74, 72]],
  [0.35, [22, 196, 139]],
  [0.65, [236, 226, 74]],
  [0.95, [255, 159, 67]],
  [1.15, [255, 77, 109]],
  [2.0, [168, 20, 72]],
];

function mix(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * t);
}

export function heatColor(share: number): { bg: string; fg: string } {
  if (share <= 0) return { bg: 'var(--empty)', fg: 'var(--muted)' };
  const s = Math.min(share, STOPS[STOPS.length - 1][0]);
  let i = 0;
  while (i < STOPS.length - 2 && s > STOPS[i + 1][0]) i++;
  const [x0, c0] = STOPS[i];
  const [x1, c1] = STOPS[i + 1];
  const t = Math.max(0, Math.min(1, (s - x0) / (x1 - x0)));
  const rgb = [mix(c0[0], c1[0], t), mix(c0[1], c1[1], t), mix(c0[2], c1[2], t)];
  const fg = share > 1 + 1e-9 ? '#fff5f7' : share < 0.22 ? '#d7fff2' : '#08111f';
  return { bg: `rgb(${rgb.join(',')})`, fg };
}

/** CSS gradient for the legend, from 0% to 200% of the limit. */
export const HEAT_GRADIENT = `linear-gradient(90deg, ${STOPS.map(([x, c]) => `rgb(${c.join(',')}) ${(x / 2) * 100}%`).join(', ')})`;
