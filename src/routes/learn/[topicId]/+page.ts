import { error } from '@sveltejs/kit';
import { getTopic } from '#lib/data/lookup';
import { SPRINT_STEPS } from '#lib/data/sprint';

export const csr = false;
export const entries = () => SPRINT_STEPS.map((t) => ({ topicId: t.id }));

export function load({ params }: { params: { topicId: string } }) {
  const topic = getTopic(params.topicId);
  if (!topic) error(404, 'Topic not found');
  return { topic };
}
