import type { Urgency } from '@prisma/client';
import type { PriorityWeights } from '../../modules/reservation/reservation.constants';

export interface PriorityBreakdown {
  verifiedDoctor: number;
  urgency: number;
  waiting: number;
}

export interface PriorityInput {
  isVerifiedDoctor: boolean;
  urgency: Urgency;
  createdAt: Date;
  now: Date;
  weights: PriorityWeights;
  maxScore?: number;
}

/**
 * SRS §5.2 priority scoring. Verified doctor +40, clinical urgency
 * (+50 critical / +25 urgent / 0 stable), and +1 per 5 minutes waiting
 * (capped). Final score is clamped to `maxScore` (default 100).
 */
export function computePriority(input: PriorityInput): {
  score: number;
  breakdown: PriorityBreakdown;
} {
  const { isVerifiedDoctor, urgency, createdAt, now, weights, maxScore = 100 } =
    input;

  const doctorPoints = isVerifiedDoctor ? weights.verifiedDoctor : 0;

  const urgencyPoints =
    urgency === 'CRITICAL'
      ? weights.urgency.critical
      : urgency === 'URGENT'
        ? weights.urgency.urgent
        : weights.urgency.stable;

  const elapsedMinutes = Math.max(
    0,
    (now.getTime() - createdAt.getTime()) / 60000,
  );
  const waitingPoints = Math.min(
    weights.waitingCap,
    Math.floor(elapsedMinutes / 5) * weights.waitingPerFiveMinutes,
  );

  const raw = doctorPoints + urgencyPoints + waitingPoints;
  const score = Math.max(0, Math.min(maxScore, raw));

  return {
    score,
    breakdown: {
      verifiedDoctor: doctorPoints,
      urgency: urgencyPoints,
      waiting: waitingPoints,
    },
  };
}
