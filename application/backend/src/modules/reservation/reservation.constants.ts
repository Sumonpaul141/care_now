export const RESERVATION_HOLD_MINUTES_KEY = 'reservation.hold_minutes';
export const RESERVATION_CONFIRMATION_WINDOW_MINUTES_KEY =
  'reservation.confirmation_window_minutes';
export const RESERVATION_MAX_ACTIVE_PER_USER_KEY = 'reservation.max_active_per_user';
export const HOSPITAL_RESPONSE_WINDOW_CRITICAL_MINUTES_KEY =
  'hospital.response_window_critical_minutes';
export const HOSPITAL_RESPONSE_WINDOW_DEFAULT_MINUTES_KEY =
  'hospital.response_window_default_minutes';
export const RESERVATION_PRIORITY_WEIGHTS_KEY = 'reservation.priority_weights';

export const DEFAULT_HOLD_MINUTES = 15;
export const DEFAULT_CONFIRMATION_WINDOW_MINUTES = 60;
export const DEFAULT_MAX_ACTIVE_PER_USER = 3;
export const DEFAULT_RESPONSE_WINDOW_CRITICAL_MINUTES = 10;
export const DEFAULT_RESPONSE_WINDOW_DEFAULT_MINUTES = 30;

export interface PriorityWeights {
  verifiedDoctor: number;
  urgency: { critical: number; urgent: number; stable: number };
  waitingPerFiveMinutes: number;
  waitingCap: number;
}

export const DEFAULT_PRIORITY_WEIGHTS: PriorityWeights = {
  verifiedDoctor: 40,
  urgency: { critical: 50, urgent: 25, stable: 0 },
  waitingPerFiveMinutes: 1,
  waitingCap: 10,
};

/** Statuses that occupy a bed (counted as active holds). */
export const ACTIVE_HOLD_STATUSES = ['HELD', 'CONFIRMED'] as const;

/** Statuses considered an open/active request for duplicate and cap rules. */
export const ACTIVE_REQUEST_STATUSES = [
  'REQUESTED',
  'HELD',
  'CONFIRMED',
] as const;

/** Statuses shown in the staff inbox by default (actionable requests). */
export const OPEN_RESERVATION_STATUSES = [
  'REQUESTED',
  'HELD',
  'CONFIRMED',
] as const;
