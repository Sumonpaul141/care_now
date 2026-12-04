export const routes = {
  home: '/',
  search: '/search',
  login: '/auth/login',
  register: '/auth/register',
} as const;

/** Prefixes an app path with the active locale. */
export function localeHref(locale: string, path: string): string {
  return `/${locale}${path === '/' ? '' : path}`;
}
