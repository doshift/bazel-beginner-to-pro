import { describe, expect, it } from 'vitest';
import { breadcrumbsFor } from './breadcrumbs';
import { getTopic } from '#lib/data/lookup';

describe('breadcrumbsFor', () => {
  it('home', () => {
    expect(breadcrumbsFor('/')).toEqual([{ label: 'Home' }]);
  });
  it('topic: Home > level > title', () => {
    const t = getTopic('d1-b3-caching-bwob')!;
    expect(breadcrumbsFor('/learn/d1-b3-caching-bwob')).toEqual([
      { label: 'Home', href: '/' },
      { label: 'Intermediate' },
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
