export const endpoints = {
  health: '/health',
  auth: {
    register: '/auth/register',
    requestOtp: '/auth/otp/request',
    verifyOtp: '/auth/otp/verify',
    login: '/auth/login',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    resetPassword: '/auth/password/reset',
    me: '/auth/me',
    contactChange: '/auth/me/contact',
  },
  hospital: {
    register: '/hospitals',
    me: '/hospitals/me',
    byId: (id: string) => `/hospitals/${id}`,
    staff: (id: string) => `/hospitals/${id}/staff`,
    staffMember: (id: string, staffId: string) => `/hospitals/${id}/staff/${staffId}`,
    careUnits: (id: string) => `/hospitals/${id}/care-units`,
    careUnit: (id: string, unitId: string) => `/hospitals/${id}/care-units/${unitId}`,
  },
  careUnit: {
    byId: (id: string) => `/care-units/${id}`,
    facilities: (id: string) => `/care-units/${id}/facilities`,
    availability: (id: string) => `/care-units/${id}/availability`,
    availabilityLogs: (id: string) => `/care-units/${id}/availability-logs`,
    deactivate: (id: string) => `/care-units/${id}/deactivate`,
    reactivate: (id: string) => `/care-units/${id}/reactivate`,
  },
  facility: {
    list: '/facilities',
  },
  search: {
    careUnits: '/care-units',
    byId: (id: string) => `/care-units/${id}`,
  },
} as const;
