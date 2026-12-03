import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  ClipboardList,
  FileCheck2,
  FileText,
  Landmark,
  Languages,
  ListChecks,
  LockKeyhole,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { DOCUMENTS } from '../data/schemes';
import { deadlineStatus } from '../engine/matcher';
import { t } from '../i18n/ui';
import { SchemeTile } from './SchemeTile';
import { Card, SampleNote, SectionTitle, StatCard } from './ui';

const DOCUMENT_TYPES = Object.keys(DOCUMENTS).length;

/** Subtle, once-only entrance used by the sections below the hero. */
function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

export function Home() {
  const { lang, schemes, savedIds, toggleSave, isVerified } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  // Deterministic, derived entirely from the curated (non-archived) schemes.
  const ruleCount = new Set(schemes.flatMap((scheme) => scheme.rules.map((rule) => rule.id))).size;
  const featured = schemes
    .filter((scheme) => deadlineStatus(scheme.deadline) === 'OPEN')
    .slice()
    .sort((a, b) => b.benefit - a.benefit || a.id.localeCompare(b.id))
    .slice(0, 3);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const needle = query.trim();
    navigate(needle ? `/schemes?q=${encodeURIComponent(needle)}` : '/schemes');
  };

  const heroStats = [
    { icon: <Landmark size={20} />, value: schemes.length, label: t(lang, 'statSchemes') },
    { icon: <ListChecks size={20} />, value: ruleCount, label: t(lang, 'statCategories') },
    { icon: <FileText size={20} />, value: DOCUMENT_TYPES, label: t(lang, 'statDocuments') },
  ];

  const howSteps = [
    { icon: <UserRound size={20} />, title: t(lang, 'how1Title'), body: t(lang, 'how1Body') },
    { icon: <ClipboardList size={20} />, title: t(lang, 'how2Title'), body: t(lang, 'how2Body') },
    { icon: <FileCheck2 size={20} />, title: t(lang, 'how3Title'), body: t(lang, 'how3Body') },
  ];

  const trustPoints = [
    { icon: <ShieldCheck size={18} />, text: t(lang, 'trust1') },
    { icon: <BadgeCheck size={18} />, text: t(lang, 'trust2') },
    { icon: <LockKeyhole size={18} />, text: t(lang, 'trust3') },
  ];

  return (
    <div>
      {/* Hero */}
      <section
        aria-labelledby="home-hero-title"
        className="relative isolate overflow-hidden bg-navy-950 text-white"
      >
        <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
          <div className="absolute -left-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-indigo-500/30 blur-3xl" />
          <div className="absolute -right-32 top-[-14rem] h-[32rem] w-[32rem] rounded-full bg-sky-500/20 blur-3xl" />
          <div className="absolute bottom-[-18rem] left-1/3 h-[30rem] w-[30rem] rounded-full bg-indigo-700/25 blur-3xl" />
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-300/30 bg-indigo-400/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
              <Sparkles size={13} aria-hidden="true" />
              {t(lang, 'heroKicker')}
            </p>
            <h1 id="home-hero-title" className="font-sans text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              {t(lang, 'heroTitle')}{' '}
              <span className="bg-gradient-to-r from-indigo-300 to-sky-300 bg-clip-text text-transparent">
                {t(lang, 'heroHighlight')}
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {t(lang, 'heroSubtitle')}
            </p>

            <form role="search" onSubmit={submitSearch} className="mt-8 flex flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t(lang, 'heroSearchPlaceholder')}
                  aria-label={t(lang, 'heroSearchPlaceholder')}
                  className="w-full rounded-xl border border-white/20 bg-white/10 py-3 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-300/30"
                />
              </div>
              <button type="submit" className="btn-primary !px-5 !py-3">
                {t(lang, 'heroSearchButton')}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Link
                to="/eligibility"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-indigo-300 hover:bg-white/10"
              >
                {t(lang, 'heroSecondary')}
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <span className="text-xs text-slate-400">{t(lang, 'sampleData')}</span>
            </div>
          </motion.div>

          <motion.aside
            aria-label={t(lang, 'tagline')}
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.12, ease: 'easeOut' }}
            className="relative rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-md sm:p-7"
          >
            <div className="mb-6 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-200">
              <Sparkles size={14} aria-hidden="true" />
              {t(lang, 'tagline')}
            </div>
            <div className="space-y-3">
              {heroStats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-400/20 text-indigo-200">
                    {stat.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="font-sans text-xl font-extrabold leading-none text-white">{stat.value}</div>
                    <div className="mt-1 truncate text-xs text-slate-300">{stat.label}</div>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-5 text-[11px] leading-relaxed text-slate-300/80">
              {t(lang, 'disclaimer')}
            </p>
          </motion.aside>
        </div>
      </section>

      {/* Statistics strip */}
      <section aria-label={t(lang, 'statSchemes')} className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard label={t(lang, 'statSchemes')} value={schemes.length} icon={<Landmark size={19} />} tone="navy" />
          <StatCard label={t(lang, 'statCategories')} value={ruleCount} icon={<ListChecks size={19} />} tone="indigo" />
          <StatCard label={t(lang, 'statDocuments')} value={DOCUMENT_TYPES} icon={<FileText size={19} />} tone="emerald" />
          <StatCard label={t(lang, 'statLanguages')} value="2" icon={<Languages size={19} />} tone="amber" />
        </div>
      </section>

      {/* Featured scholarships */}
      <Reveal>
        <section aria-labelledby="home-featured-title" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div id="home-featured-title">
            <SectionTitle
              title={t(lang, 'featuredTitle')}
              subtitle={t(lang, 'featuredSubtitle')}
              action={
                <Link to="/schemes" className="btn-ghost !py-2 !text-xs">
                  {t(lang, 'viewAll')}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              }
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {featured.map((scheme) => (
              <SchemeTile
                key={scheme.id}
                scheme={scheme}
                lang={lang}
                saved={savedIds.includes(scheme.id)}
                onToggleSave={toggleSave}
                verified={isVerified(scheme.id)}
              />
            ))}
          </div>
        </section>
      </Reveal>

      {/* How it works */}
      <Reveal delay={0.05}>
        <section aria-labelledby="home-how-title" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div id="home-how-title">
            <SectionTitle title={t(lang, 'howTitle')} />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="grid gap-4 md:grid-cols-3"
          >
            {howSteps.map((step, index) => (
              <Card key={step.title} className="flex flex-col">
                <div className="mb-5 flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {step.icon}
                  </span>
                  <span className="font-sans text-2xl font-extrabold text-navy-200/70 dark:text-white/15" aria-hidden="true">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-main">{step.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">{step.body}</p>
              </Card>
            ))}
          </motion.div>
        </section>
      </Reveal>

      {/* Eligibility CTA banner */}
      <Reveal>
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-indigo-800 to-indigo-600 px-6 py-12 text-center sm:px-10 sm:py-16">
            <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-sky-400/25 blur-3xl" aria-hidden="true" />
            <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-indigo-300/25 blur-3xl" aria-hidden="true" />
            <div className="relative">
              <h2 className="font-sans text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {t(lang, 'ctaTitle')}
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-indigo-100">
                {t(lang, 'ctaSubtitle')}
              </p>
              <Link
                to="/eligibility"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-indigo-700 shadow-lg shadow-indigo-950/20 transition hover:bg-indigo-50 active:scale-[.98]"
              >
                {t(lang, 'ctaButton')}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Trust */}
      <Reveal>
        <section aria-labelledby="home-trust-title" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div id="home-trust-title">
            <SectionTitle title={t(lang, 'trustTitle')} />
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {trustPoints.map((point) => (
              <div key={point.text} className="glass-card flex items-start gap-3 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                  {point.icon}
                </span>
                <p className="text-xs leading-relaxed text-muted">{point.text}</p>
              </div>
            ))}
          </div>
          <SampleNote lang={lang} className="mt-6 max-w-4xl" />
        </section>
      </Reveal>
    </div>
  );
}
