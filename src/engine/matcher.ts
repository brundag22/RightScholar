import type { DeadlineStatus, MissingCriterion, Scheme, UserProfile } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Deterministic deadline derivation. No network calls, ever. */
export function daysUntil(deadline: string, now: Date = new Date()): number {
  const end = new Date(`${deadline}T00:00:00Z`).getTime();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((end - today) / DAY_MS);
}

export function deadlineStatus(deadline: string, now: Date = new Date()): DeadlineStatus {
  const days = daysUntil(deadline, now);
  if (days < 0) return 'CLOSED';
  if (days <= 14) return 'CLOSING SOON';
  return 'OPEN';
}

/**
 * The ONLY function that decides eligibility.
 *
 * Every criterion is a pure predicate returning `met`, `unmet` or `unknown`.
 * `unknown` is deliberately never treated as a pass: this is what prevents
 * false positives when the user has not disclosed a field.
 */
export function matchScheme(scheme: Scheme, profile: UserProfile) {
  const evaluated = scheme.criteria.map((criterion) => ({
    criterion,
    state: criterion.evaluate(profile),
  }));

  const matchReasons = evaluated
    .filter((item) => item.state === 'met')
    .map((item) => item.criterion.label);

  const missingCriteria: MissingCriterion[] = evaluated
    .filter((item) => item.state !== 'met')
    .map((item) => ({
      label: item.criterion.label,
      state: item.state as Exclude<MissingCriterion['state'], 'met'>,
      hint: item.criterion.hint,
    }));

  const eligible = missingCriteria.length === 0;
  const nearMiss = !eligible && missingCriteria.length === 1;
  const score =
    scheme.criteria.length === 0
      ? 0
      : Math.round((matchReasons.length / scheme.criteria.length) * 100);

  return {
    scheme,
    eligible,
    nearMiss,
    matchReasons,
    missingCriteria,
    score,
  };
}

export function matchAll(schemes: Scheme[], profile: UserProfile) {
  return schemes.map((scheme) => matchScheme(scheme, profile));
}

export function partitionMatches(results: ReturnType<typeof matchAll>) {
  return {
    eligible: results.filter((r) => r.eligible),
    nearMiss: results.filter((r) => r.nearMiss),
  };
}

export function estimatedBenefit(results: Array<ReturnType<typeof matchScheme>>): number {
  return results
    .filter((r) => r.eligible && deadlineStatus(r.scheme.deadline) !== 'CLOSED')
    .reduce((total, r) => total + r.scheme.benefit, 0);
}
