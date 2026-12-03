import { describe, expect, it } from 'vitest';
import { SCHEMES, anyOf, flag, incomeMax, inCategories } from '../data/schemes';
import {
  educationMinimum,
  incomeCeiling,
  isOfficialDomain,
  schemeCategories,
  schemeJurisdiction,
} from '../data/helpers';
import type { Criterion, Scheme } from '../types';
import { assess, assessAll, groupAssessments } from './eligibility';

const byId = (id: string): Scheme => {
  const found = SCHEMES.find((scheme) => scheme.id === id);
  if (!found) throw new Error(`Missing scheme fixture: ${id}`);
  return found;
};

const synthetic = (criteria: Criterion[]): Scheme => ({
  ...byId('ssp-sc-st'),
  id: `test-${criteria.map((item) => item.id).join('-')}`,
  rules: criteria,
  criteria,
});

describe('eligibility classification', () => {
  it('classifies a fully satisfied profile as eligible with a 100% score', () => {
    const scheme = synthetic([incomeMax(200000), inCategories(['SC'])]);
    const result = assess(scheme, { annualIncome: 150000, category: 'SC' });
    expect(result.category).toBe('eligible');
    expect(result.score).toBe(100);
    expect(result.unmet).toHaveLength(0);
    expect(result.unknown).toHaveLength(0);
  });

  it('classifies an explicitly failed condition as ineligible', () => {
    const scheme = synthetic([incomeMax(200000), inCategories(['SC'])]);
    const result = assess(scheme, { annualIncome: 150000, category: 'General' });
    expect(result.category).toBe('ineligible');
    expect(result.unmet).toHaveLength(1);
    expect(result.unknown).toHaveLength(0);
  });

  it('classifies unanswered conditions as insufficient, never as eligible', () => {
    const scheme = synthetic([incomeMax(200000), inCategories(['SC'])]);
    const result = assess(scheme, { annualIncome: 150000 });
    expect(result.category).toBe('insufficient');
    expect(result.unknown).toHaveLength(1);
    expect(result.score).toBe(50);
  });

  it('treats a definite failure as ineligible even when other fields are unknown', () => {
    const scheme = synthetic([incomeMax(200000), inCategories(['SC'])]);
    const result = assess(scheme, { category: 'General' });
    expect(result.category).toBe('ineligible');
    expect(result.unmet).toHaveLength(1);
    expect(result.unknown).toHaveLength(1);
  });

  it('keeps composite anyOf conditions unresolved until every branch is known', () => {
    const scheme = synthetic([
      anyOf('any-test', { en: 'Rural or farmer family', kn: 'ಗ್ರಾಮೀಣ ಅಥವಾ ರೈತ' },
        flag('rural', { en: 'Rural', kn: 'ಗ್ರಾಮೀಣ' }),
        flag('farmerChild', { en: 'Farmer family', kn: 'ರೈತ ಕುಟುಂಬ' })),
    ]);
    expect(assess(scheme, { rural: false }).category).toBe('insufficient');
    expect(assess(scheme, { rural: false, farmerChild: false }).category).toBe('ineligible');
    expect(assess(scheme, { farmerChild: true }).category).toBe('eligible');
  });

  it('groups every assessment into exactly one category', () => {
    const groups = groupAssessments(assessAll(SCHEMES, { annualIncome: 120000, category: 'SC', educationLevel: 'ug' }));
    const total = groups.eligible.length + groups.ineligible.length + groups.insufficient.length;
    expect(total).toBe(SCHEMES.length);
  });
});

describe('directory filter metadata', () => {
  it('derives jurisdiction from the curated provider', () => {
    expect(schemeJurisdiction(byId('ssp-sc-st'))).toBe('Karnataka');
    expect(schemeJurisdiction(byId('nsp-central-sector'))).toBe('All India');
  });

  it('parses hyphenated OBC categories without losing the sub-category', () => {
    expect(schemeCategories(byId('ssp-obc-2a'))).toEqual(['OBC-2A']);
    expect(schemeCategories(byId('ssp-sc-st')).sort()).toEqual(['SC', 'ST']);
  });

  it('reads income ceilings and education minimums from criterion ids', () => {
    expect(incomeCeiling(byId('ssp-obc-2a'))).toBe(150000);
    expect(educationMinimum(byId('ssp-sc-st'))).toBe('diploma');
  });

  it('recognises official government domains only', () => {
    expect(isOfficialDomain('https://ssp.postmatric.karnataka.gov.in/')).toBe(true);
    expect(isOfficialDomain('https://scholarships.gov.in/')).toBe(true);
    expect(isOfficialDomain('https://example.com/scholarship')).toBe(false);
  });
});
