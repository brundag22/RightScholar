import { motion } from 'framer-motion';
import { ArrowDownUp, BadgeCheck, CircleDollarSign, Target } from 'lucide-react';
import { useMemo, useState } from 'react';
import { STRINGS } from '../i18n/translations';
import { daysUntil, estimatedBenefit, partitionMatches } from '../engine/matcher';
import type { Lang, MatchResult } from '../types';
import { SchemeCard } from './SchemeCard';

interface Props {
  lang: Lang;
  results: MatchResult[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onOpen: (result: MatchResult) => void;
  canMatch: boolean;
}

export function ResultsDashboard({ lang, results, selectedIds, onToggle, onOpen, canMatch }: Props) {
  const s = STRINGS[lang];
  const [tab, setTab] = useState<'eligible' | 'near'>('eligible');
  const [sort, setSort] = useState<'benefit' | 'deadline'>('benefit');

  const { eligible, nearMiss } = useMemo(() => partitionMatches(results), [results]);
  const benefit = useMemo(() => estimatedBenefit(results), [results]);

  const sortResults = (items: MatchResult[]) =>
    [...items].sort((a, b) =>
      sort === 'benefit'
        ? b.scheme.benefit - a.scheme.benefit
        : daysUntil(a.scheme.deadline) - daysUntil(b.scheme.deadline),
    );

  const shown = sortResults(tab === 'eligible' ? eligible : nearMiss);
  const offered = canMatch ? eligible.length : 0;

  return (
    <section id="results" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="section-title">{s.results}</h2>
          <p className="mt-1 text-xs text-muted">
            {lang === 'kn' ? 'ನಿಯಮಾಧಾರಿತ ಪರಿಶೀಲನೆ · ಯಾವುದೇ ಊಹೆಯಿಲ್ಲ' : 'Deterministic checks only · zero guesswork'}
          </p>
        </div>
      </div>

      <div className="glass-card mb-6 flex flex-wrap items-center gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
            <Target size={19} />
          </span>
          <div>
            <div className="font-sans text-xl font-extrabold text-main">{offered}</div>
            <div className="text-[11px] text-muted">{s.matchedCount}</div>
          </div>
        </div>
        <div className="hidden h-9 w-px bg-slate-200 dark:bg-white/10 sm:block" />
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
            <CircleDollarSign size={19} />
          </span>
          <div>
            <div className="font-sans text-xl font-extrabold text-main">
              ₹{benefit.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-muted">{s.maxBenefit}</div>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <ArrowDownUp size={15} className="text-muted" />
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as 'benefit' | 'deadline')}
            className="input-base !w-auto !py-2 text-xs"
            aria-label={s.sortBy}
          >
            <option value="benefit">{s.highestBenefit}</option>
            <option value="deadline">{s.closingSoon}</option>
          </select>
        </div>
      </div>

      <div className="mb-5 flex gap-1 border-b border-slate-200 dark:border-white/10">
        <button
          type="button"
          onClick={() => setTab('eligible')}
          className={`relative flex items-center gap-2 px-4 py-3 text-sm font-semibold transition ${
            tab === 'eligible' ? 'text-emerald-600 dark:text-emerald-300' : 'text-muted hover:text-main'
          }`}
        >
          <BadgeCheck size={16} />
          {s.eligible}
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px]">{eligible.length}</span>
          {tab === 'eligible' && (
            <motion.span layoutId="results-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-emerald-500" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('near')}
          className={`relative flex items-center gap-2 px-4 py-3 text-sm font-semibold transition ${
            tab === 'near' ? 'text-amber-600 dark:text-amber-300' : 'text-muted hover:text-main'
          }`}
        >
          <Target size={16} />
          {s.nearMiss}
          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px]">{nearMiss.length}</span>
          {tab === 'near' && (
            <motion.span layoutId="results-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-amber-500" />
          )}
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="glass-card p-10 text-center text-sm text-muted">
          {tab === 'eligible' ? s.noEligible : s.noNearMiss}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((result) => (
            <SchemeCard
              key={result.scheme.id}
              result={result}
              lang={lang}
              selected={selectedIds.includes(result.scheme.id)}
              onToggle={() => onToggle(result.scheme.id)}
              onOpen={() => onOpen(result)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
