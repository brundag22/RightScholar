import { describe, expect, it } from 'vitest';
import { applyUserMessage, initialConversation } from '../ai/conversation';
import { SCHEMES, anyOf, eduMin, flag, incomeMax, inCategories } from '../data/schemes';
import type { Criterion, Scheme, UserProfile } from '../types';
import { deadlineStatus, daysUntil, estimatedBenefit, matchAll, matchScheme, partitionMatches } from './matcher';

const byId = (id: string): Scheme => {
  const found = SCHEMES.find((s) => s.id === id);
  if (!found) throw new Error(`Missing scheme fixture: ${id}`);
  return found;
};

const profile = (overrides: Partial<UserProfile> = {}): UserProfile => ({
  annualIncome: 120000,
  category: 'SC',
  educationLevel: 'ug',
  state: 'Karnataka',
  ...overrides,
});

/** Minimal synthetic scheme used to isolate one predicate. */
const synthetic = (criteria: Criterion[]): Scheme => ({
  ...byId('ssp-sc-st'),
  id: 'synthetic',
  criteria,
});

describe('dataset integrity', () => {
  it('ships 45+ schemes with unique ids, metadata and valid official links', () => {
    expect(SCHEMES.length).toBeGreaterThanOrEqual(45);
    expect(new Set(SCHEMES.map((s) => s.id)).size).toBe(SCHEMES.length);
    for (const scheme of SCHEMES) {
      expect(scheme.officialUrl).toMatch(/^https:\/\/[\w.-]+\.(?:gov\.in|nic\.in|org)(?:\/|$)/);
      expect(scheme.official_url).toBe(scheme.officialUrl);
      expect(scheme.rules.length).toBeGreaterThan(0);
      expect(scheme.criteria.length).toBe(scheme.rules.length);
      expect(scheme.application_steps.length).toBeGreaterThanOrEqual(3);
      expect(scheme.required_document_ids.length).toBeGreaterThan(0);
      expect(scheme.year_launched).toBeGreaterThan(1990);
      expect(scheme.ministry_or_department.length).toBeGreaterThan(5);
      expect(scheme.portal_name.length).toBeGreaterThan(3);
      expect(scheme.portal_overview.length).toBeGreaterThan(40);
      expect(scheme.renewal_rules.length).toBeGreaterThan(20);
      expect(scheme.common_rejection_reasons.length).toBeGreaterThanOrEqual(2);
      expect(scheme.name.length).toBeGreaterThan(2);
      expect(scheme.name_kn.length).toBeGreaterThan(2);
    }
  });
});

describe('deterministic eligibility — category', () => {
  it('grants SC/ST students the SC/ST post-matric scholarship', () => {
    const result = matchScheme(byId('ssp-sc-st'), profile({ category: 'SC' }));
    expect(result.eligible).toBe(true);
    expect(result.matchReasons.length).toBe(3);
    expect(result.missingCriteria).toHaveLength(0);
  });

  it('grants ST students the same scholarship', () => {
    expect(matchScheme(byId('ssp-sc-st'), profile({ category: 'ST' })).eligible).toBe(true);
  });

  it('rejects General category students with a single explicit missing criterion', () => {
    const result = matchScheme(byId('ssp-sc-st'), profile({ category: 'General' }));
    expect(result.eligible).toBe(false);
    expect(result.nearMiss).toBe(true);
    expect(result.missingCriteria).toHaveLength(1);
    expect(result.missingCriteria[0].state).toBe('unmet');
    expect(result.missingCriteria[0].label.en).toContain('SC / ST');
  });

  it('treats an undisclosed category as unknown, never as a pass', () => {
    const result = matchScheme(byId('ssp-sc-st'), profile({ category: undefined }));
    expect(result.eligible).toBe(false);
    expect(result.nearMiss).toBe(true);
    expect(result.missingCriteria[0].state).toBe('unknown');
  });

  it('matches exact OBC sub-categories without cross-matching', () => {
    expect(matchScheme(byId('ssp-obc-2a'), profile({ category: 'OBC-2A', annualIncome: 150000 })).eligible).toBe(true);
    expect(matchScheme(byId('ssp-obc-2a'), profile({ category: 'OBC-2B', annualIncome: 150000 })).eligible).toBe(false);
    expect(matchScheme(byId('ssp-obc-3b'), profile({ category: 'OBC-3B', annualIncome: 150000 })).eligible).toBe(true);
  });
});

describe('exact income boundaries', () => {
  it('accepts income exactly at the ₹2,50,000 ceiling', () => {
    expect(matchScheme(byId('ssp-sc-st'), profile({ annualIncome: 250000 })).eligible).toBe(true);
  });

  it('rejects income one rupee above the ₹2,50,000 ceiling', () => {
    const result = matchScheme(byId('ssp-sc-st'), profile({ annualIncome: 250001 }));
    expect(result.eligible).toBe(false);
    expect(result.nearMiss).toBe(true);
    expect(result.missingCriteria[0].label.en).toContain('2,50,000');
  });

  it('accepts ₹1,50,000 and rejects ₹1,50,001 for OBC 2A', () => {
    expect(matchScheme(byId('ssp-obc-2a'), profile({ category: 'OBC-2A', annualIncome: 150000 })).eligible).toBe(true);
    expect(matchScheme(byId('ssp-obc-2a'), profile({ category: 'OBC-2A', annualIncome: 150001 })).eligible).toBe(false);
  });

  it('treats zero income as valid and a missing income as unknown', () => {
    expect(matchScheme(byId('ssp-sc-st'), profile({ annualIncome: 0 })).eligible).toBe(true);
    const unknown = matchScheme(byId('ssp-sc-st'), profile({ annualIncome: undefined }));
    expect(unknown.eligible).toBe(false);
    expect(unknown.missingCriteria[0].state).toBe('unknown');
  });

  it('compares numerically, not lexicographically', () => {
    const criterion = incomeMax(100000);
    expect(criterion.evaluate(profile({ annualIncome: 99999 }))).toBe('met');
    expect(criterion.evaluate(profile({ annualIncome: 100000 }))).toBe('met');
    expect(criterion.evaluate(profile({ annualIncome: 100001 }))).toBe('unmet');
  });
});

describe('education level', () => {
  it('accepts diploma, UG and PG for a diploma-minimum scheme', () => {
    for (const level of ['diploma', 'ug', 'pg', 'phd'] as const) {
      expect(matchScheme(byId('vidyasiri'), profile({ educationLevel: level, hosteller: true, annualIncome: 180000 })).eligible)
        .toBe(true);
    }
  });

  it('rejects school-level applicants for post-matric schemes', () => {
    const result = matchScheme(byId('ssp-sc-st'), profile({ educationLevel: 'school' }));
    expect(result.eligible).toBe(false);
    expect(result.missingCriteria[0].label.en).toContain('Diploma');
  });

  it('only accepts school students for NMMS and PM-YASASVI', () => {
    expect(matchScheme(byId('nmms'), profile({ educationLevel: 'school' })).eligible).toBe(true);
    expect(matchScheme(byId('nmms'), profile({ educationLevel: 'ug' })).eligible).toBe(false);
    expect(matchScheme(byId('pm-yasasvi'), profile({ educationLevel: 'school', category: 'OBC-1', annualIncome: 100000 })).eligible).toBe(true);
  });

  it('respects the minimum-order helper directly', () => {
    const criterion = eduMin('ug');
    expect(criterion.evaluate(profile({ educationLevel: 'diploma' }))).toBe('unmet');
    expect(criterion.evaluate(profile({ educationLevel: 'ug' }))).toBe('met');
  });
});

describe('verifiable flags', () => {
  it('gives an SC hosteller the Vidyasiri scholarship', () => {
    const result = matchScheme(byId('vidyasiri'), profile({ category: 'SC', annualIncome: 180000, educationLevel: 'diploma', hosteller: true }));
    expect(result.eligible).toBe(true);
    expect(result.matchReasons).toHaveLength(4);
  });

  it('marks a non-hosteller as a near miss with the exact verifiable criterion', () => {
    const result = matchScheme(byId('vidyasiri'), profile({ category: 'SC', annualIncome: 180000, educationLevel: 'diploma', hosteller: false }));
    expect(result.eligible).toBe(false);
    expect(result.nearMiss).toBe(true);
    expect(result.missingCriteria).toHaveLength(1);
    expect(result.missingCriteria[0].label.en).toBe('Hosteller status');
  });

  it('does not pass an unknown hosteller flag', () => {
    const result = matchScheme(byId('vidyasiri'), profile({ category: 'SC', annualIncome: 180000, educationLevel: 'diploma', hosteller: undefined }));
    expect(result.eligible).toBe(false);
    expect(result.missingCriteria[0].state).toBe('unknown');
  });

  it('requires a farmer child AND rural residence for Raitha Vidya Nidhi', () => {
    const base: Partial<UserProfile> = { category: 'General', annualIncome: 100000, educationLevel: 'ug' };
    expect(matchScheme(byId('raitha-vidya-nidhi'), profile({ ...base, farmerChild: true, rural: true })).eligible).toBe(true);
    const urban = matchScheme(byId('raitha-vidya-nidhi'), profile({ ...base, farmerChild: true, rural: false }));
    expect(urban.eligible).toBe(false);
    expect(urban.missingCriteria[0].label.en).toBe('Rural family');
    const nonFarmer = matchScheme(byId('raitha-vidya-nidhi'), profile({ ...base, farmerChild: false, rural: true }));
    expect(nonFarmer.eligible).toBe(false);
  });

  it('awards PwD schemes only when the disability flag is set', () => {
    expect(matchScheme(byId('karnataka-pwd'), profile({ category: 'General', annualIncome: 500000, pwd: true })).eligible).toBe(true);
    const noPwd = matchScheme(byId('karnataka-pwd'), profile({ category: 'General', annualIncome: 500000, pwd: false }));
    expect(noPwd.eligible).toBe(false);
    expect(noPwd.missingCriteria[0].label.en).toContain('disability');
    expect(matchScheme(byId('aicte-saksham'), profile({ category: 'General', annualIncome: 200000, educationLevel: 'ug', pwd: true })).eligible).toBe(true);
  });

  it('requires registered-labour parent status for the Labour Welfare Board', () => {
    const base = { annualIncome: 100000, educationLevel: 'school' as const };
    expect(matchScheme(byId('labour-welfare'), profile({ ...base, labourFamily: true })).eligible).toBe(true);
    expect(matchScheme(byId('labour-welfare'), profile({ ...base, labourFamily: false })).eligible).toBe(false);
  });

  it('awards women-only AICTE Pragati only to women in a technical stream', () => {
    const base: Partial<UserProfile> = { category: 'General', annualIncome: 200000, educationLevel: 'ug', stream: 'engineering' };
    expect(matchScheme(byId('aicte-pragati'), profile({ ...base, gender: 'female' })).eligible).toBe(true);
    expect(matchScheme(byId('aicte-pragati'), profile({ ...base, gender: 'male' })).eligible).toBe(false);
    expect(matchScheme(byId('aicte-pragati'), profile({ ...base, gender: 'female', stream: 'commerce' })).eligible).toBe(false);
    expect(matchScheme(byId('inspire-she'), profile({ ...base, gender: 'female' })).eligible).toBe(true);
  });

  it('handles composite OR criteria with unknown members', () => {
    const composite = synthetic([
      anyOf('or', { en: 'OBC or minority', kn: 'ಒಬಿಸಿ ಅಥವಾ ಅಲ್ಪಸಂಖ್ಯಾತ' }, inCategories(['OBC-1']), flag('minority', { en: 'Minority', kn: 'ಅಲ್ಪಸಂಖ್ಯಾತ' })),
    ]);
    expect(matchScheme(composite, profile({ category: 'OBC-1' })).eligible).toBe(true);
    expect(matchScheme(composite, profile({ category: 'General', minority: true })).eligible).toBe(true);
    expect(matchScheme(composite, profile({ category: 'General', minority: false })).eligible).toBe(false);
    expect(matchScheme(composite, profile({ category: undefined, minority: undefined })).missingCriteria[0].state).toBe('unknown');
  });
});

describe('matching orchestration', () => {
  it('partitions eligible and near-miss results without overlap', () => {
    const results = matchAll(SCHEMES, profile({ category: 'SC', annualIncome: 120000, educationLevel: 'ug', hosteller: true }));
    const { eligible, nearMiss } = partitionMatches(results);
    expect(eligible.length + nearMiss.length).toBeLessThanOrEqual(results.length);
    expect(eligible.every((r) => r.missingCriteria.length === 0)).toBe(true);
    expect(nearMiss.every((r) => r.missingCriteria.length === 1)).toBe(true);
    expect(nearMiss.every((r) => !r.eligible)).toBe(true);
  });

  it('never puts a scheme in both tabs', () => {
    const results = matchAll(SCHEMES, profile({ category: 'OBC-2A', annualIncome: 120000, educationLevel: 'ug', gender: 'female', stream: 'engineering', farmerChild: true, rural: true }));
    const eligibleIds = results.filter((r) => r.eligible).map((r) => r.scheme.id);
    const nearIds = results.filter((r) => r.nearMiss).map((r) => r.scheme.id);
    expect(eligibleIds.filter((id) => nearIds.includes(id))).toHaveLength(0);
  });

  it('estimates benefit only from open, eligible schemes', () => {
    const results = matchAll(SCHEMES, profile({ category: 'SC', annualIncome: 100000, educationLevel: 'ug' }));
    expect(estimatedBenefit(results)).toBeGreaterThan(0);
    const closedOnly = [{ ...results[0], scheme: { ...results[0].scheme, deadline: '2020-01-01' } }];
    expect(estimatedBenefit(closedOnly)).toBe(0);
  });
});

describe('deadline status', () => {
  const now = new Date('2026-12-01T10:00:00Z');

  it('reports CLOSED for past deadlines', () => {
    expect(deadlineStatus('2026-11-30', now)).toBe('CLOSED');
    expect(daysUntil('2026-11-30', now)).toBeLessThan(0);
  });

  it('reports CLOSING SOON within 14 days', () => {
    expect(deadlineStatus('2026-12-08', now)).toBe('CLOSING SOON');
    expect(deadlineStatus('2026-12-14', now)).toBe('CLOSING SOON');
  });

  it('reports OPEN for later deadlines', () => {
    expect(deadlineStatus('2027-03-31', now)).toBe('OPEN');
  });
});

describe('expanded directory rules', () => {
  it('evaluates newly added state schemes deterministically', () => {
    const kalike = byId('kalike-bhagya');
    expect(matchScheme(kalike, profile({ category: 'SC', annualIncome: 90000, educationLevel: 'diploma' })).eligible).toBe(true);
    expect(matchScheme(kalike, profile({ category: 'General', annualIncome: 90000, educationLevel: 'diploma' })).eligible).toBe(false);
  });

  it('evaluates UGC fellowship rules for research students', () => {
    const fellowship = byId('ugc-fellowship-scst');
    expect(matchScheme(fellowship, profile({ category: 'ST', educationLevel: 'phd' })).eligible).toBe(true);
    expect(matchScheme(fellowship, profile({ category: 'General', educationLevel: 'phd' })).eligible).toBe(false);
    expect(matchScheme(fellowship, profile({ category: 'SC', educationLevel: 'ug' })).eligible).toBe(false);
  });

  it('keeps income boundaries exact across new schemes', () => {
    const ews = byId('karnataka-ews-fee-waiver');
    expect(matchScheme(ews, profile({ category: 'General', annualIncome: 100000, educationLevel: 'ug' })).eligible).toBe(true);
    expect(matchScheme(ews, profile({ category: 'General', annualIncome: 100001, educationLevel: 'ug' })).eligible).toBe(false);
  });
});

describe('stateful multi-turn advisor', () => {
  it('progresses through gathering to results and never repeats a reply', () => {
    let state = initialConversation('en');
    expect(state.stage).toBe('greeting');
    expect(state.messages).toHaveLength(1);

    state = applyUserMessage(state, 'I am studying B.E.', 'en', SCHEMES);
    expect(state.stage).toBe('gathering');
    expect(state.askedFields).toContain('category');

    state = applyUserMessage(state, 'OBC 2A', 'en', SCHEMES);
    expect(state.stage).toBe('gathering');
    expect(state.askedFields).toContain('annual_income');
    expect(state.profile.category_code).toBe('OBC-2A');

    state = applyUserMessage(state, 'annual family income 1.2 lakh', 'en', SCHEMES);
    expect(state.stage).toBe('results');
    expect(state.profile.annual_income).toBe(120000);
    const withResults = state.messages.filter((message) => message.results);
    expect(withResults.length).toBeGreaterThan(0);
    expect(withResults[withResults.length - 1].results?.length).toBeGreaterThan(0);

    state = applyUserMessage(state, 'what is the total benefit?', 'en', SCHEMES);
    expect(state.stage).toBe('results');
    state = applyUserMessage(state, 'which documents do I need?', 'en', SCHEMES);
    state = applyUserMessage(state, 'explain Vidyasiri', 'en', SCHEMES);

    const replies = state.messages.filter((message) => message.role === 'assistant').map((message) => message.text);
    expect(new Set(replies).size).toBe(replies.length);
  });

  it('asks only one missing field at a time and records it', () => {
    let state = initialConversation('en');
    state = applyUserMessage(state, 'B.E. student', 'en', SCHEMES);
    expect(state.askedFields).toHaveLength(1);
    state = applyUserMessage(state, 'B.E. again', 'en', SCHEMES);
    expect(state.askedFields).toHaveLength(1);
  });

  it('handles reset without reusing the old conversation', () => {
    const state = applyUserMessage(initialConversation('en'), 'reset', 'en', SCHEMES);
    expect(state.profile).toEqual({});
    expect(state.stage).toBe('greeting');
    expect(state.messages).toHaveLength(1);
  });

  it('understands Kannada income and category input', () => {
    const state = applyUserMessage(initialConversation('kn'), 'ನನ್ನ ಆದಾಯ 1.5 ಲಕ್ಷ, ವರ್ಗ ಎಸ್‍ಸಿ, ಪದವಿ', 'kn', SCHEMES);
    expect(state.profile.annualIncome).toBe(150000);
    expect(state.profile.category).toBe('SC');
    expect(state.profile.educationLevel).toBe('ug');
  });
});
