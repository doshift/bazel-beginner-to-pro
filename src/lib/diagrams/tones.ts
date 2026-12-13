import type { Tone } from './types';

/** Stroke / text colour per tone (high contrast on #12151a dark canvas). */
export const TONE_COLOR: Record<Tone, string> = {
  neutral: '#cbd5e1',
  accent: '#4c9aff',
  good: '#3fb950',
  bad: '#f85149',
  warn: '#e3b341',
  purple: '#b392f0'
};

/** Translucent fill per tone for node backgrounds. */
export const TONE_FILL: Record<Tone, string> = {
  neutral: '#1e2430',
  accent: 'rgba(76,154,255,0.18)',
  good: 'rgba(63,185,80,0.18)',
  bad: 'rgba(248,81,73,0.18)',
  warn: 'rgba(227,179,65,0.18)',
  purple: 'rgba(179,146,240,0.18)'
};

/** Fainter fill for group panels. */
export const TONE_GROUP_FILL: Record<Tone, string> = {
  neutral: 'rgba(148,163,184,0.08)',
  accent: 'rgba(76,154,255,0.10)',
  good: 'rgba(63,185,80,0.10)',
  bad: 'rgba(248,81,73,0.10)',
  warn: 'rgba(227,179,65,0.10)',
  purple: 'rgba(179,146,240,0.10)'
};
