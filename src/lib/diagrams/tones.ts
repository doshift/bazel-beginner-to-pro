import type { Tone } from './types';

/** Stroke / text colour per tone (the labs' existing palette). */
export const TONE_COLOR: Record<Tone, string> = {
  neutral: '#94a3b8',
  accent: '#4c9aff',
  good: '#3fb950',
  bad: '#f85149',
  warn: '#e3b341',
  purple: '#b392f0'
};

/** Translucent fill per tone for node backgrounds. */
export const TONE_FILL: Record<Tone, string> = {
  neutral: '#21262f',
  accent: 'rgba(76,154,255,0.14)',
  good: 'rgba(63,185,80,0.12)',
  bad: 'rgba(248,81,73,0.12)',
  warn: 'rgba(227,179,65,0.12)',
  purple: 'rgba(179,146,240,0.12)'
};

/** Fainter fill for group panels. */
export const TONE_GROUP_FILL: Record<Tone, string> = {
  neutral: 'rgba(148,163,184,0.05)',
  accent: 'rgba(76,154,255,0.07)',
  good: 'rgba(63,185,80,0.07)',
  bad: 'rgba(248,81,73,0.07)',
  warn: 'rgba(227,179,65,0.07)',
  purple: 'rgba(179,146,240,0.07)'
};
