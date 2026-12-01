import { ArrowUpRight, CalendarDays, Building2, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { STRINGS } from '../i18n/translations';
import { deadlineStatus } from '../engine/matcher';
import type { Lang, Provider, Scheme } from '../types';

interface Props {
  lang: Lang;
  schemes: Scheme[];
}

const PROVIDERS: Array<Provider | 'All'> = ['All', 'State', 'Central', 'AICTE', 'UGC'];

export function SchemeDirectory({ lang, schemes }: Props) {
  const s = STRINGS[lang];
  const [query, setQuery] = useState('');
  const [provider, setProvider] = useState<Provider | 'All'>('All');

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return schemes.filter((scheme) => {
      const matchesProvider = provider === 'All' || scheme.provider === provider;
      const matchesQuery =
        !needle ||
        scheme.name.toLowerCase().includes(needle) ||
        scheme.name_kn.includes(needle) ||
        scheme.ministry_or_department.toLowerCase().includes(needle) ||
        scheme.portal_name.toLowerCase().includes(needle);
      return matchesProvider && matchesQuery;
    });
  }, [schemes, query, provider]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="section-title">{s.navSchemes}</h1>
        <p className="mt-1 text-sm text-muted">{s.directoryIntro}</p>
      </header>

      <div className="glass-card mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={s.searchSchemes}
            className="input-base !pl-9"
            aria-label={s.searchSchemes}
          />
        </div>
        <select
          value={provider}
          onChange={(event) => setProvider(event.target.value as Provider | 'All')}
          className="input-base sm:w-48"
          aria-label={s.provider}
        >
          {PROVIDERS.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
        <span className="pill shrink-0">{filtered.length} / {schemes.length}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((scheme) => (
          <Link
            key={scheme.id}
            to={`/schemes/${scheme.id}`}
            className="glass-card group flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:border-emerald-400/50"
          >
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="pill">{scheme.provider}</span>
              <span className="pill">{scheme.year_launched}</span>
              <span className={`pill ${deadlineStatus(scheme.deadline) === 'CLOSED' ? 'opacity-60' : ''}`}>
                <CalendarDays size={12} />
                {deadlineStatus(scheme.deadline)}
              </span>
            </div>
            <h2 className={`text-sm font-bold leading-snug text-main ${lang === 'kn' ? 'font-kannada' : ''}`}>
              {lang === 'kn' ? scheme.name_kn : scheme.name}
            </h2>
            <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-300">{scheme.benefit_summary}</p>
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
              <Building2 size={12} className="mt-0.5 shrink-0" />
              {scheme.ministry_or_department}
            </p>
            <span className="mt-auto flex items-center gap-1 pt-4 text-xs font-semibold text-emerald-600 group-hover:underline dark:text-emerald-300">
              {s.viewFullDetails}
              <ArrowUpRight size={13} />
            </span>
          </Link>
        ))}
      </div>
      {filtered.length === 0 && <p className="glass-card mt-2 p-8 text-center text-sm text-muted">{s.noSchemesFound}</p>}
    </section>
  );
}
