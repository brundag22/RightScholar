import type { Bio, EligibilityAssessment, Scheme, StudentProfile, UserProfile } from '../types';
import { matchScheme } from './matcher';

/**
 * Classifies a scheme using the deterministic rules engine.
 * `unknown` is never a pass: an unanswered condition yields
 * `insufficient`, while a definite failure yields `ineligible`.
 */
export function assess(scheme: Scheme, profile: UserProfile | StudentProfile): EligibilityAssessment {
  const result = matchScheme(scheme, profile);
  const met: Bio[] = result.matchReasons;
  const unmet: Bio[] = [];
  const unknown: Bio[] = [];
  const hints: Bio[] = [];

  for (const missing of result.missingCriteria) {
    (missing.state === 'unmet' ? unmet : unknown).push(missing.label);
    if (missing.hint) hints.push(missing.hint);
  }

  const category = unmet.length > 0
    ? 'ineligible'
    : unknown.length > 0
      ? 'insufficient'
      : 'eligible';

  return {
    schemeId: scheme.id,
    category,
    score: result.score,
    met,
    unmet,
    unknown,
    hints,
  };
}

export function assessAll(schemes: Scheme[], profile: UserProfile | StudentProfile): EligibilityAssessment[] {
  return schemes.map((scheme) => assess(scheme, profile));
}

export function groupAssessments(assessments: EligibilityAssessment[]) {
  return {
    eligible: assessments.filter((item) => item.category === 'eligible'),
    ineligible: assessments.filter((item) => item.category === 'ineligible'),
    insufficient: assessments.filter((item) => item.category === 'insufficient'),
  };
}
