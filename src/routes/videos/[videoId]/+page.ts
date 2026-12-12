import { error } from '@sveltejs/kit';
import { getVideo } from '#lib/data/lookup';
import { ANIMATION_VIDEOS } from '#lib/utils/animationEngine';

export const entries = () => ANIMATION_VIDEOS.map((v) => ({ videoId: v.id }));

export function load({ params }: { params: { videoId: string } }) {
  const video = getVideo(params.videoId);
  if (!video) error(404, 'Video not found');
  return { video };
}
