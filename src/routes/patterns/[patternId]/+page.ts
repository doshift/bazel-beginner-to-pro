import { error } from '@sveltejs/kit';
import { getPattern } from '#lib/data/lookup';
import { PATTERNS } from '#lib/data/patterns';

export const entries = () => PATTERNS.map((p) => ({ patternId: p.id }));

export function load({ params }: { params: { patternId: string } }) {
  const pattern = getPattern(params.patternId);
  if (!pattern) error(404, 'Pattern not found');
  return { pattern };
}
