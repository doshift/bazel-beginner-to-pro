import { error } from '@sveltejs/kit';
import { getLab } from '#lib/data/lookup';
import { LABS } from '#lib/data/labs';

export const entries = () => LABS.map((l) => ({ labId: l.id }));

export function load({ params }: { params: { labId: string } }) {
  const lab = getLab(params.labId);
  if (!lab) error(404, 'Lab not found');
  return { lab };
}
