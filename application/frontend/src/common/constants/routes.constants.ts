export const routes = {
  home: '/',
  search: '/search',
  login: '/auth/login',
  register: '/auth/register',
  verify: '/auth/verify',
  forgotPassword: '/auth/forgot-password',
  resetPassword: '/auth/reset-password',
  profile: '/profile',
  hospital: {
    root: '/hospital',
    onboarding: '/hospital/onboarding',
    profile: '/hospital/profile',
    staff: '/hospital/staff',
    units: '/hospital/units',
    unit: (id: string) => `/hospital/units/${id}`,
  },
} as const;

/** Prefixes an app path with the active locale. */
export function localeHref(locale: string, path: string): string {
  return `/${locale}${path === '/' ? '' : path}`;
}
