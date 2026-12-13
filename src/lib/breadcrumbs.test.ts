import { describe, expect, it } from 'vitest';
import { breadcrumbsFor } from './breadcrumbs';
import { getLab, getTopic, getVideo } from '#lib/data/lookup';
import { PATTERNS } from '#lib/data/patterns';

describe('breadcrumbsFor', () => {
  it('home', () => {
    expect(breadcrumbsFor('/')).toEqual([{ label: 'Home' }]);
  });
  it('topic: Home > level > title', () => {
    const t = getTopic('d1-b3-caching-bwob')!;
    expect(breadcrumbsFor('/learn/d1-b3-caching-bwob')).toEqual([
      { label: 'Home', href: '/' },
      { label: 'Scale & Hardware' },
      { label: t.title },
    ]);
  });
  it('section', () => {
    expect(breadcrumbsFor('/patterns')).toEqual([{ label: 'Home', href: '/' }, { label: 'Patterns' }]);
    expect(breadcrumbsFor('/hands-on/')).toEqual([{ label: 'Home', href: '/' }, { label: 'Hands-on' }]);
  });
  it('unknown topic falls back to Learn', () => {
    expect(breadcrumbsFor('/learn/nope')).toEqual([{ label: 'Home', href: '/' }, { label: 'Learn' }]);
  });
});

describe('breadcrumbsFor labs and patterns', () => {
  it('lab detail', () => {
    expect(breadcrumbsFor('/labs/skyframe-dags')).toEqual([
      { label: 'Home', href: '/' },
      { label: 'Labs', href: '/labs' },
      { label: getLab('skyframe-dags')?.title ?? 'skyframe-dags' },
    ]);
  });
  it('pattern detail', () => {
    const p = PATTERNS[0];
    expect(breadcrumbsFor(`/patterns/${p.id}`)).toEqual([
      { label: 'Home', href: '/' },
      { label: 'Patterns', href: '/patterns' },
      { label: p.title },
    ]);
  });
  it('unknown detail id falls back to the section', () => {
    expect(breadcrumbsFor('/labs/nope')).toEqual([{ label: 'Home', href: '/' }, { label: 'Labs' }]);
  });
});

describe('breadcrumbsFor videos', () => {
  it('video detail', () => {
    expect(breadcrumbsFor('/videos/skyframe-cutoff-video')).toEqual([
      { label: 'Home', href: '/' },
      { label: 'Videos', href: '/videos' },
      { label: getVideo('skyframe-cutoff-video')!.title },
    ]);
  });
});

describe('breadcrumbsFor drills and sections', () => {
  it('drill page', () => {
    expect(breadcrumbsFor('/drills/wb-1-skyframe')).toEqual([
      { label: 'Home', href: '/' },
      { label: 'Drills', href: '/drills' },
      { label: 'Skyframe DAGs & Multi-Component IVI Isolation' },
    ]);
  });
  it('toolkit and hands-on', () => {
    expect(breadcrumbsFor('/toolkit')).toEqual([{ label: 'Home', href: '/' }, { label: 'Toolkit' }]);
    expect(breadcrumbsFor('/hands-on')).toEqual([{ label: 'Home', href: '/' }, { label: 'Hands-on' }]);
  });
});
