const rawBase = import.meta.env.BASE_URL || '/';

export const BASE = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

export function withBase(path: string): string {
  if (!path) return BASE;
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('mailto:') ||
    path.startsWith('tel:') ||
    path.startsWith('#')
  ) {
    return path;
  }
  if (BASE !== '/' && (path === BASE.slice(0, -1) || path.startsWith(BASE))) {
    return path;
  }
  const clean = path.replace(/^\/+/, '');
  return `${BASE}${clean}`;
}
