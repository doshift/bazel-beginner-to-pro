import { resolve } from '$app/paths';

/** Resolve an internal root-relative route path (preserving ?query and #hash) against SvelteKit's base path. */
export function appHref(path: string): string {
  if (!path.startsWith('/')) return path;
  if (path === '/') return resolve('/');
  const match = path.match(/^([^?#]*)(.*)$/);
  const pathname = (match?.[1] ?? path).replace(/^\/+/, '');
  const suffix = match?.[2] ?? '';
  return `${(resolve as (p: string) => string)(pathname)}${suffix}`;
}

/** Strip SvelteKit's configured base path prefix from a full URL pathname. */
export function stripBase(pathname: string): string {
  const basePrefix = resolve('/').replace(/\/$/, '');
  if (basePrefix && pathname.startsWith(basePrefix)) {
    return pathname.slice(basePrefix.length) || '/';
  }
  return pathname;
}
