/** Detail pages for labs, videos and patterns use the full content width. */
export function isFullWidth(pathname: string): boolean {
  const [section, id] = pathname.split('/').filter(Boolean);
  return !!id && (section === 'labs' || section === 'videos' || section === 'patterns');
}
