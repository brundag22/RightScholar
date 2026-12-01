import { useEffect, useMemo, useRef, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Checklist } from './components/Checklist';
import { Footer } from './components/Footer';
import { Helpdesk } from './components/Helpdesk';
import { Hero, type IntakeTab } from './components/Hero';
import { Navbar } from './components/Navbar';
import { ResultsDashboard } from './components/ResultsDashboard';
import { SchemeDetails } from './components/SchemeDetails';
import { SchemeDirectory } from './components/SchemeDirectory';
import { Sidebar } from './components/Sidebar';
import { SCHEMES } from './data/schemes';
import { usePersistentState } from './db/persistence';
import { buildChecklist } from './engine/checklist';
import { matchAll } from './engine/matcher';
import { missingCriticalFields } from './ai/entityExtractor';
import { STRINGS } from './i18n/translations';
import type { Lang, UserProfile } from './types';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function AppShell() {
  const [lang, setLang] = usePersistentState<Lang>('lang', 'en');
  const [isDark, setIsDark] = usePersistentState<boolean>('dark', false);
  const [profile, setProfile] = usePersistentState<UserProfile>('profile', {});
  const [selectedIds, setSelectedIds] = usePersistentState<string[]>('selected-schemes', []);
  const [checks, setChecks] = usePersistentState<Record<string, boolean>>('document-checks', {});
  const [tab, setTab] = useState<IntakeTab>('chat');
  const [highlight, setHighlight] = useState<keyof UserProfile | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const highlightTimer = useRef<number | null>(null);
  const s = STRINGS[lang];

  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.lang = lang;

  const results = useMemo(() => matchAll(SCHEMES, profile), [profile]);
  const groups = useMemo(() => buildChecklist(selectedIds), [selectedIds]);
  const canMatch = missingCriticalFields(profile).length === 0;

  const toggleScheme = (id: string) => {
    setSelectedIds((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    );
  };

  const editField = (key: keyof UserProfile) => {
    setTab('filter');
    setHighlight(key);
    if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => setHighlight(null), 2200);
  };

  return (
    <div className="min-h-screen">
      <ScrollToTop />
      <div className="flex min-h-screen">
        <div className="min-w-0 flex-1">
          <Navbar
            lang={lang}
            onLang={setLang}
            isDark={isDark}
            onToggleTheme={() => setIsDark((value) => !value)}
            onOpenMenu={() => setMobileOpen(true)}
          />
          <main>
            <Routes>
              <Route path="/" element={
                <>
                  <Hero
                    lang={lang}
                    profile={profile}
                    tab={tab}
                    onTab={setTab}
                    onProfilePatch={setProfile}
                    schemes={SCHEMES}
                    selectedIds={selectedIds}
                    onToggle={toggleScheme}
                    highlight={highlight}
                  />
                  <div className="border-t border-slate-200 pt-4 dark:border-white/10">
                    <ResultsDashboard
                      lang={lang}
                      results={results}
                      selectedIds={selectedIds}
                      onToggle={toggleScheme}
                      canMatch={canMatch}
                    />
                  </div>
                  <div className="mx-auto max-w-6xl px-4 pb-4 sm:px-6 lg:px-8">
                    <button type="button" onClick={() => editField('annualIncome')} className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-300">
                      {s.refineProfile}
                    </button>
                  </div>
                </>
              } />
              <Route path="/schemes" element={<SchemeDirectory lang={lang} schemes={SCHEMES} />} />
              <Route path="/schemes/:id" element={
                <SchemeDetails
                  lang={lang}
                  schemes={SCHEMES}
                  profile={profile}
                  selectedIds={selectedIds}
                  onToggle={toggleScheme}
                />
              } />
              <Route path="/checklist" element={
                <Checklist
                  lang={lang}
                  groups={groups}
                  checks={checks}
                  onCheck={(id, value) => setChecks((previous) => ({ ...previous, [id]: value }))}
                  selectedCount={selectedIds.length}
                />
              } />
              <Route path="/helpdesk" element={<Helpdesk lang={lang} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer lang={lang} />
        </div>
        <Sidebar
          lang={lang}
          checklistCount={selectedIds.length}
          mobileOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}
