import { error } from '@sveltejs/kit';
import { getDrill } from '#lib/data/lookup';
import { WHITEBOARD_DRILLS } from '#lib/data/whiteboard';

export const entries = () => WHITEBOARD_DRILLS.map((d) => ({ drillId: d.id }));

export function load({ params }: { params: { drillId: string } }) {
  const drill = getDrill(params.drillId);
  if (!drill) error(404, 'Drill not found');
  return { drill };
}
