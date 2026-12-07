export const routes = {
  home: '/',
  search: {
    root: '/search',
    unit: (id: string) => `/search/${id}`,
  },
  reserve: (id: string) => `/reserve/${id}`,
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
  admin: {
    root: '/admin',
    hospitals: '/admin/hospitals',
    newHospital: '/admin/hospitals/new',
    editHospital: (id: string) => `/admin/hospitals/${id}/edit`,
    users: '/admin/users',
  },
} as const;

/** Prefixes an app path with the active locale. */
export function localeHref(locale: string, path: string): string {
  return `/${locale}${path === '/' ? '' : path}`;
}
