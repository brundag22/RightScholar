import type { EducationLevel, Scheme } from '../types';
import { LEVEL_RANK } from './schemes';

export type Jurisdiction = 'Karnataka' | 'All India';

/** Jurisdiction is derived from the curated provider/department — never guessed per state. */
export function schemeJurisdiction(scheme: Scheme): Jurisdiction {
  if (scheme.provider === 'State') return 'Karnataka';
  return 'All India';
}

/** Categories are read from the criterion label so hyphenated OBC codes stay intact. */
export function schemeCategories(scheme: Scheme): string[] {
  const out = new Set<string>();
  for (const rule of scheme.rules) {
    const match = rule.label.en.match(/^Category:\s*(.+)$/);
    if (match) match[1].split(' / ').forEach((item) => out.add(item.trim()));
  }
  return [...out];
}

export function incomeCeiling(scheme: Scheme): number | undefined {
  for (const rule of scheme.rules) {
    const match = rule.id.match(/^income-(\d+)$/);
    if (match) return Number(match[1]);
  }
  return undefined;
}

export function educationMinimum(scheme: Scheme): EducationLevel | undefined {
  for (const rule of scheme.rules) {
    const min = rule.id.match(/^education-(school|diploma|ug|pg|phd)$/);
    if (min) return min[1] as EducationLevel;
    const exact = rule.id.match(/^education-is-(school|diploma|ug|pg|phd)$/);
    if (exact) return exact[1] as EducationLevel;
  }
  return undefined;
}

export function meetsEducationFilter(scheme: Scheme, level: EducationLevel): boolean {
  const min = educationMinimum(scheme);
  if (!min) return true;
  return LEVEL_RANK[level] >= LEVEL_RANK[min];
}

export function isOfficialDomain(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return /(^|\.)gov\.in$|(^|\.)nic\.in$|(^|\.)ac\.in$/.test(host);
  } catch {
    return false;
  }
}

/** True only when a record has been explicitly verified against an official source. */
export function isVerifiedSource(scheme: Scheme, overrideVerified?: boolean): boolean {
  return Boolean(overrideVerified) && isOfficialDomain(scheme.official_url);
}

export const formatINR = (value: number) => `₹${value.toLocaleString('en-IN')}`;
