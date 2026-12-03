import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { matchAll } from '../engine/matcher';
import { t } from '../i18n/ui';
import type { UserProfile } from '../types';
import { Hero, type IntakeTab } from './Hero';
import { ResultsDashboard } from './ResultsDashboard';
import { SampleNote } from './ui';

export function Discover() {
  const { lang, profile, setProfile, profileComplete, schemes, savedIds, toggleSave } = useApp();
  const [tab, setTab] = useState<IntakeTab>('chat');
  const [highlight, setHighlight] = useState<keyof UserProfile | null>(null);
  const highlightTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (highlightTimer.current !== null) window.clearTimeout(highlightTimer.current);
  }, []);

  // The legacy discovery flow: chat / quick filters feed the same rules engine.
  const results = useMemo(() => matchAll(schemes, profile), [schemes, profile]);

  const refineProfile = () => {
    setTab('filter');
    setHighlight('annualIncome');
    if (highlightTimer.current !== null) window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => setHighlight(null), 2200);
  };

  return (
    <div>
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <nav aria-label={t(lang, 'navigation')} className="flex flex-wrap items-center justify-between gap-3">
          <ol className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <li>
              <Link to="/" className="font-semibold transition hover:text-indigo-600 dark:hover:text-indigo-300">
                {t(lang, 'navHome')}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-main">{t(lang, 'navDiscover')}</li>
          </ol>
          <Link
            to="/schemes"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
          >
            {t(lang, 'navSchemes')}
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </nav>
        <p className="mt-2 text-xs text-muted">{t(lang, 'tagline')}</p>
        <SampleNote lang={lang} className="mt-4 max-w-4xl" />
      </div>

      <Hero
        lang={lang}
        profile={profile}
        tab={tab}
        onTab={setTab}
        onProfilePatch={setProfile}
        schemes={schemes}
        selectedIds={savedIds}
        onToggle={toggleSave}
        highlight={highlight}
      />

      <div className="border-t border-slate-200 pt-4 dark:border-white/10">
        <ResultsDashboard
          lang={lang}
          results={results}
          selectedIds={savedIds}
          onToggle={toggleSave}
          canMatch={profileComplete}
        />
      </div>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pb-10 pt-2 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={refineProfile}
          className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-300"
        >
          <SlidersHorizontal size={14} aria-hidden="true" />
          {lang === 'kn' ? 'ಫಿಲ್ಟರ್‍ಗಳಿಂದ ಪ್ರೊಫೈಲ್ ಸುಧಾರಿಸಿ' : 'Refine profile with filters'}
        </button>
        <Link to="/schemes" className="btn-ghost !py-2 !text-xs">
          {t(lang, 'viewAll')}
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
