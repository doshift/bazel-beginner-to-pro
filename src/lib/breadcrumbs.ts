import { LEVELS } from '#lib/data/levels';
import { getDrill, getLab, getPattern, getTopic, getVideo } from '#lib/data/lookup';

export type Crumb = { label: string; href?: string };

const SECTIONS: Record<string, string> = {
  labs: 'Labs',
  videos: 'Videos',
  patterns: 'Patterns',
  drills: 'Drills',
  toolkit: 'Toolkit',
  'hands-on': 'Hands-on',
};

const HOME: Crumb = { label: 'Home', href: '/' };

export function breadcrumbsFor(pathname: string): Crumb[] {
  const [section, id] = pathname.split('/').filter(Boolean);
  if (!section) return [{ label: 'Home' }];
  if (section === 'learn') {
    const topic = id ? getTopic(id) : undefined;
    if (!topic) return [HOME, { label: 'Learn' }];
    const level = LEVELS.find((l) => l.id === topic.level);
    return [HOME, { label: level?.name ?? 'Learn' }, { label: topic.title }];
  }
  if (section === 'labs' || section === 'patterns' || section === 'videos' || section === 'drills') {
    const lookup =
      section === 'labs' ? getLab : section === 'patterns' ? getPattern : section === 'drills' ? getDrill : getVideo;
    const title = id ? lookup(id)?.title : undefined;
    if (title) return [HOME, { label: SECTIONS[section], href: `/${section}` }, { label: title }];
  }
  return [HOME, { label: SECTIONS[section] ?? section }];
}
