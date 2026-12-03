import { ArrowRight, Bookmark, GitCompareArrows, RotateCcw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { incomeCeiling, meetsEducationFilter, schemeCategories, schemeJurisdiction } from '../data/helpers';
import { assess } from '../engine/eligibility';
import { daysUntil, deadlineStatus } from '../engine/matcher';
import { t } from '../i18n/ui';
import type { Category, EducationLevel, EligibilityAssessment, Lang, Provider, Scheme } from '../types';
import { SchemeTile } from './SchemeTile';
import { Card, EmptyState, PageHeader, SampleNote } from './ui';

type JurisdictionFilter = 'All' | 'Karnataka' | 'All India';
type IncomeBand = 'any' | 'under1' | 'under2' | 'under3' | 'above3';
type StatusFilter = 'All' | 'OPEN' | 'CLOSING SOON' | 'CLOSED';
type SortKey = 'benefit-desc' | 'benefit-asc' | 'deadline' | 'name';

const PROVIDERS: Provider[] = ['State', 'Central', 'AICTE', 'UGC'];
const CATEGORIES: Category[] = ['SC', 'ST', 'OBC-1', 'OBC-2A', 'OBC-2B', 'OBC-3A', 'OBC-3B', 'General'];
const LEVELS: EducationLevel[] = ['school', 'diploma', 'ug', 'pg', 'phd'];
const STATUS_FILTERS: StatusFilter[] = ['All', 'OPEN', 'CLOSING SOON', 'CLOSED'];

const LABEL: Record<string, { en: string; kn: string }> = {
  State: { en: 'State', kn: 'ರಾಜ್ಯ' },
  Central: { en: 'Central', kn: 'ಕೇಂದ್ರ' },
  AICTE: { en: 'AICTE', kn: 'ಎಐಸಿಟಿಇ' },
  UGC: { en: 'UGC', kn: 'ಯುಜಿಸಿ' },
  school: { en: 'School', kn: 'ಶಾಲೆ' },
  diploma: { en: 'Diploma', kn: 'ಡಿಪ್ಲೊಮಾ' },
  ug: { en: 'Undergraduate', kn: 'ಪದವಿ' },
  pg: { en: 'Postgraduate', kn: 'ಸ್ನಾತಕೋತ್ತರ' },
  phd: { en: 'PhD / Research', kn: 'ಪಿಎಚ್‍ಡಿ / ಸಂಶೋಧನೆ' },
  General: { en: 'General', kn: 'ಸಾಮಾನ್ಯ' },
};

const labelFor = (value: string, lang: Lang): string => LABEL[value]?.[lang] ?? LABEL[value]?.en ?? value;

const normalize = (value: string): string =>
  value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

function matchesSearch(scheme: Scheme, query: string): boolean {
  const tokens = normalize(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = normalize([
    scheme.name,
    scheme.name_kn,
    scheme.ministry_or_department,
    scheme.portal_name,
    ...scheme.tags.flatMap((tag) => [tag.en, tag.kn]),
  ].join(' '));
  return tokens.every((token) => haystack.includes(token));
}

function matchesIncome(scheme: Scheme, band: IncomeBand): boolean {
  if (band === 'any') return true;
  const ceiling = incomeCeiling(scheme);
  // A scheme without an income rule is relevant to every income band.
  if (ceiling === undefined) return true;
  if (band === 'under1') return ceiling <= 100_000;
  if (band === 'under2') return ceiling <= 200_000;
  if (band === 'under3') return ceiling <= 300_000;
  return ceiling > 300_000;
}

function statusLabel(status: StatusFilter, lang: Lang): string {
  if (status === 'OPEN') return t(lang, 'open');
  if (status === 'CLOSING SOON') return t(lang, 'closingSoonPill');
  if (status === 'CLOSED') return t(lang, 'closed');
  return t(lang, 'all');
}

function sortSchemes(list: Scheme[], sort: SortKey, lang: Lang): Scheme[] {
  const name = (scheme: Scheme) => (lang === 'kn' ? scheme.name_kn : scheme.name);
  return [...list].sort((a, b) => {
    switch (sort) {
      case 'benefit-desc':
        return b.benefit_amount - a.benefit_amount || name(a).localeCompare(name(b));
      case 'benefit-asc':
        return a.benefit_amount - b.benefit_amount || name(a).localeCompare(name(b));
      case 'deadline':
        return daysUntil(a.deadline) - daysUntil(b.deadline) || name(a).localeCompare(name(b));
      case 'name':
        return name(a).localeCompare(name(b), lang === 'kn' ? 'kn' : 'en');
      default:
        return 0;
    }
  });
}

export function SchemeDirectory() {
  const { lang, schemes, savedIds, toggleSave, profile, profileComplete, isVerified, getScheme } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';

  const [provider, setProvider] = useState<Provider | 'All'>('All');
  const [jurisdiction, setJurisdiction] = useState<JurisdictionFilter>('All');
  const [category, setCategory] = useState<Category | 'All'>('All');
  const [level, setLevel] = useState<EducationLevel | 'All'>('All');
  const [incomeBand, setIncomeBand] = useState<IncomeBand>('any');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('benefit-desc');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareNotice, setCompareNotice] = useState(false);

  const assessments = useMemo<Record<string, EligibilityAssessment>>(() => (
    profileComplete
      ? Object.fromEntries(schemes.map((scheme) => [scheme.id, assess(scheme, profile)]))
      : {}
  ), [schemes, profile, profileComplete]);

  const setQuery = (value: string) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value) next.set('q', value);
      else next.delete('q');
      return next;
    }, { replace: true });
  };

  const filtered = useMemo(() => {
    const matches = schemes.filter((scheme) => {
      if (!matchesSearch(scheme, query)) return false;
      if (provider !== 'All' && scheme.provider !== provider) return false;
      if (jurisdiction !== 'All' && schemeJurisdiction(scheme) !== jurisdiction) return false;
      if (category !== 'All' && !schemeCategories(scheme).includes(category)) return false;
      if (level !== 'All' && !meetsEducationFilter(scheme, level)) return false;
      if (!matchesIncome(scheme, incomeBand)) return false;
      if (statusFilter !== 'All' && deadlineStatus(scheme.deadline) !== statusFilter) return false;
      if (savedOnly && !savedIds.includes(scheme.id)) return false;
      return true;
    });
    return sortSchemes(matches, sort, lang);
  }, [schemes, query, provider, jurisdiction, category, level, incomeBand, statusFilter, savedOnly, savedIds, sort, lang]);

  const hasFilters = Boolean(query) || provider !== 'All' || jurisdiction !== 'All' || category !== 'All'
    || level !== 'All' || incomeBand !== 'any' || statusFilter !== 'All' || savedOnly;

  const resetFilters = () => {
    setProvider('All');
    setJurisdiction('All');
    setCategory('All');
    setLevel('All');
    setIncomeBand('any');
    setStatusFilter('All');
    setSavedOnly(false);
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete('q');
      return next;
    }, { replace: true });
  };

  const toggleCompare = (id: string) => {
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((item) => item !== id));
      setCompareNotice(false);
      return;
    }
    if (compareIds.length >= 3) {
      setCompareNotice(true);
      return;
    }
    setCompareIds([...compareIds, id]);
    setCompareNotice(false);
  };

  const openCompare = () => {
    if (compareIds.length === 0) return;
    navigate(`/compare?ids=${compareIds.join(',')}`);
  };

  const sortOptions: Array<{ value: SortKey; key: string }> = [
    { value: 'benefit-desc', key: 'sortBenefitHigh' },
    { value: 'benefit-asc', key: 'sortBenefitLow' },
    { value: 'deadline', key: 'sortDeadline' },
    { value: 'name', key: 'sortName' },
  ];
  const incomeOptions: Array<{ value: IncomeBand; key: string }> = [
    { value: 'any', key: 'incomeAny' },
    { value: 'under1', key: 'incomeUnder1' },
    { value: 'under2', key: 'incomeUnder2' },
    { value: 'under3', key: 'incomeUnder3' },
    { value: 'above3', key: 'incomeAbove3' },
  ];

  return (
    <section className={`mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 ${compareIds.length ? 'pb-32' : ''}`}>
      <PageHeader title={t(lang, 'schemesTitle')} subtitle={t(lang, 'schemesSubtitle')} />
      <SampleNote lang={lang} className="mb-6" />

      <Card className="mb-6">
        <div className="relative mb-5">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t(lang, 'schemesSearch')}
            aria-label={t(lang, 'schemesSearch')}
            className="input-base !pl-9"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label={t(lang, 'filters')}>
          <div>
            <label className="field-label" htmlFor="directory-provider">{t(lang, 'provider')}</label>
            <select id="directory-provider" className="input-base" value={provider} onChange={(event) => setProvider(event.target.value as Provider | 'All')}>
              <option value="All">{t(lang, 'all')}</option>
              {PROVIDERS.map((item) => <option key={item} value={item}>{labelFor(item, lang)}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="directory-jurisdiction">{t(lang, 'state')}</label>
            <select id="directory-jurisdiction" className="input-base" value={jurisdiction} onChange={(event) => setJurisdiction(event.target.value as JurisdictionFilter)}>
              <option value="All">{t(lang, 'all')}</option>
              <option value="Karnataka">{t(lang, 'karnataka')}</option>
              <option value="All India">{t(lang, 'allIndia')}</option>
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="directory-category">{t(lang, 'category')}</label>
            <select id="directory-category" className="input-base" value={category} onChange={(event) => setCategory(event.target.value as Category | 'All')}>
              <option value="All">{t(lang, 'all')}</option>
              {CATEGORIES.map((item) => <option key={item} value={item}>{labelFor(item, lang)}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="directory-education">{t(lang, 'education')}</label>
            <select id="directory-education" className="input-base" value={level} onChange={(event) => setLevel(event.target.value as EducationLevel | 'All')}>
              <option value="All">{t(lang, 'all')}</option>
              {LEVELS.map((item) => <option key={item} value={item}>{labelFor(item, lang)}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="directory-income">{t(lang, 'income')}</label>
            <select id="directory-income" className="input-base" value={incomeBand} onChange={(event) => setIncomeBand(event.target.value as IncomeBand)}>
              {incomeOptions.map((item) => <option key={item.value} value={item.value}>{t(lang, item.key)}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="directory-status">{t(lang, 'status')}</label>
            <select id="directory-status" className="input-base" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}>
              {STATUS_FILTERS.map((item) => <option key={item} value={item}>{statusLabel(item, lang)}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="directory-sort">{t(lang, 'sort')}</label>
            <select id="directory-sort" className="input-base" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
              {sortOptions.map((item) => <option key={item.value} value={item.value}>{t(lang, item.key)}</option>)}
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((value) => !value)}
              className={`btn-ghost w-full !py-2.5 ${savedOnly ? '!border-indigo-400 !text-indigo-700 dark:!text-indigo-300' : ''}`}
            >
              <Bookmark size={14} fill={savedOnly ? 'currentColor' : 'none'} aria-hidden="true" />
              {t(lang, 'savedOnly')}
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-white/10">
          <p role="status" aria-live="polite" className="pill">
            {filtered.length} / {schemes.length} {t(lang, 'resultsCount')}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            disabled={!hasFilters}
            className="btn-ghost !py-2 !text-xs"
          >
            <RotateCcw size={13} aria-hidden="true" />
            {t(lang, 'clearFilters')}
          </button>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          lang={lang}
          title={t(lang, 'noResults')}
          action={<button type="button" onClick={resetFilters} className="btn-primary">{t(lang, 'clearFilters')}</button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((scheme) => (
            <SchemeTile
              key={scheme.id}
              scheme={scheme}
              lang={lang}
              saved={savedIds.includes(scheme.id)}
              onToggleSave={toggleSave}
              inCompare={compareIds.includes(scheme.id)}
              onCompare={toggleCompare}
              assessment={assessments[scheme.id]}
              verified={isVerified(scheme.id)}
            />
          ))}
        </div>
      )}

      {compareIds.length > 0 && (
        <div className="fixed inset-x-0 bottom-3 z-40 mx-auto max-w-5xl px-4" role="region" aria-label={t(lang, 'compare')}>
          <div className="glass-card flex flex-wrap items-center gap-2 border-indigo-300 p-3 shadow-xl dark:border-indigo-400/30">
            <span className="pill !border-indigo-300 !text-indigo-700 dark:!text-indigo-300">
              <GitCompareArrows size={13} aria-hidden="true" />
              {compareIds.length} {t(lang, 'compareBar')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {compareIds.map((id) => {
                const scheme = getScheme(id);
                const name = scheme ? (lang === 'kn' ? scheme.name_kn : scheme.name) : id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleCompare(id)}
                    className="btn-ghost !px-2 !py-1 !text-[11px]"
                    aria-label={`${t(lang, 'remove')} ${name}`}
                  >
                    <span className="max-w-[8rem] truncate">{name}</span>
                    <X size={12} aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            {compareNotice && (
              <p role="status" className="w-full text-xs font-semibold text-amber-700 dark:text-amber-300">{t(lang, 'compareMax')}</p>
            )}
            <div className="ml-auto flex flex-wrap gap-2">
              <button type="button" onClick={() => { setCompareIds([]); setCompareNotice(false); }} className="btn-ghost !py-2 !text-xs">
                {t(lang, 'clearAll')}
              </button>
              <button type="button" onClick={openCompare} className="btn-primary !py-2 !text-xs">
                {t(lang, 'compareNow')}
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
