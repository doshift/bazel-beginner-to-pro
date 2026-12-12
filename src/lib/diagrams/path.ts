import type { XY } from './types';

/** SVG path through `points` (an orthogonal ELK route) with corners rounded by up to `radius`. */
export function roundedPath(points: XY[], radius = 6): string {
  if (points.length === 0) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const cur = points[i];
    const next = points[i + 1];
    const r = Math.min(radius, dist(prev, cur) / 2, dist(cur, next) / 2);
    const a = toward(cur, prev, r);
    const b = toward(cur, next, r);
    d += ` L ${a.x} ${a.y} Q ${cur.x} ${cur.y} ${b.x} ${b.y}`;
  }
  const last = points[points.length - 1];
  return points.length > 1 ? `${d} L ${last.x} ${last.y}` : d;
}

function dist(a: XY, b: XY): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Point `r` along the segment from `from` towards `to`. */
function toward(from: XY, to: XY, r: number): XY {
  const len = dist(from, to);
  if (len === 0) return from;
  return { x: from.x + ((to.x - from.x) * r) / len, y: from.y + ((to.y - from.y) * r) / len };
}
