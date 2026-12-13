import { describe, expect, it, vi } from 'vitest';

vi.mock('$app/paths', () => ({
  resolve: (p: string) => (p === '/' ? '/bazel-beginner-to-pro/' : `/bazel-beginner-to-pro/${p.replace(/^\/+/, '')}`),
}));

import { appHref, stripBase } from './paths';

describe('appHref & stripBase with configured base path', () => {
  it('resolves root and subpaths with query and hash preserved', () => {
    expect(appHref('/')).toBe('/bazel-beginner-to-pro/');
    expect(appHref('/chapters')).toBe('/bazel-beginner-to-pro/chapters');
    expect(appHref('/learn/d0-install-setup#syntax-lesson')).toBe('/bazel-beginner-to-pro/learn/d0-install-setup#syntax-lesson');
    expect(appHref('https://bazel.build')).toBe('https://bazel.build');
  });

  it('strips configured base prefix from full pathnames cleanly', () => {
    expect(stripBase('/bazel-beginner-to-pro/')).toBe('/');
    expect(stripBase('/bazel-beginner-to-pro/learn/d0-install-setup')).toBe('/learn/d0-install-setup');
    expect(stripBase('/other/path')).toBe('/other/path');
  });
});
