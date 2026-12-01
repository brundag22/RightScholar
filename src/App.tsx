import { useMemo, useRef, useState } from 'react';
import { describeProfile, extractProfile, missingCriticalFields } from './ai/entityExtractor';
import { Checklist } from './components/Checklist';
import { Footer } from './components/Footer';
import { Helpdesk } from './components/Helpdesk';
import { Hero, type IntakeTab } from './components/Hero';
import { Navbar } from './components/Navbar';
import { ResultsDashboard } from './components/ResultsDashboard';
import { SchemeModal } from './components/SchemeModal';
import { SCHEMES } from './data/schemes';
import { usePersistentState } from './db/persistence';
import { buildChecklist } from './engine/checklist';
import { matchAll } from './engine/matcher';
import { STRINGS } from './i18n/translations';
import type { ChatMessage, Lang, MatchResult, UserProfile } from './types';

const uid = () => Math.random().toString(36).slice(2, 10);

export default function App() {
  const [lang, setLang] = usePersistentState<Lang>('lang', 'en');
  const [isDark, setIsDark] = usePersistentState<boolean>('dark', true);
  const [profile, setProfile] = usePersistentState<UserProfile>('profile', {});
  const [selectedIds, setSelectedIds] = usePersistentState<string[]>('selected-schemes', []);
  const [checks, setChecks] = usePersistentState<Record<string, boolean>>('document-checks', {});
  const [messages, setMessages] = usePersistentState<ChatMessage[]>('chat-messages', []);
  const [tab, setTab] = useState<IntakeTab>('chat');
  const [highlight, setHighlight] = useState<keyof UserProfile | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [modalResult, setModalResult] = useState<MatchResult | null>(null);
  const highlightTimer = useRef<number | null>(null);
  const s = STRINGS[lang];

  const applyDocumentTheme = (dark: boolean, language: Lang) => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.lang = language;
  };

  // Applied synchronously on every relevant render to avoid a flash of the wrong theme.
  applyDocumentTheme(isDark, lang);

  const results = useMemo(() => matchAll(SCHEMES, profile), [profile]);
  const groups = useMemo(() => buildChecklist(selectedIds), [selectedIds]);
  const canMatch = missingCriticalFields(profile).length === 0;

  const patchProfile = (patch: Partial<UserProfile>) => {
    setProfile((previous) => ({ ...previous, ...patch }));
  };

  const handleSend = (text: string) => {
    const extraction = extractProfile(text, lang);
    setProfile((previous) => ({ ...previous, ...extraction.profile }));
    const found = describeProfile(extraction.profile, lang)
      .map((field) => `${field.label}: ${field.display}`)
      .join(' · ');
    const extractedText = found ? `${found}.` : '';
    const confirmed =
      lang === 'kn'
        ? `ಸೆಟ್, ನಿಮ್ಮ ವಿವರಗಳು ನವೀಕರಣಗೊಂಡಿವೆ. ${extractedText} ಫಲಿತಾಂಶಗಳನ್ನು ಕೆಳಗೆ ಪರಿಶೀಲಿಸಿ.`
        : `Got it — profile updated. ${extractedText} Your matches are refreshed below.`;
    const assistantText = extraction.followUp
      ? `${confirmed} ${extraction.followUp}`
      : confirmed;

    setMessages((previous) => [
      ...previous,
      { id: uid(), role: 'user', text },
      { id: uid(), role: 'assistant', text: assistantText, followUp: Boolean(extraction.followUp) },
    ]);
  };

  const handleEditField = (key: keyof UserProfile) => {
    setTab('filter');
    setHighlight(key);
    if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
    highlightTimer.current = window.setTimeout(() => setHighlight(null), 2200);
  };

  const handleRemoveField = (key: keyof UserProfile) => {
    setProfile((previous) => {
      const next: UserProfile = { ...previous };
      delete next[key];
      return next;
    });
  };

  const toggleScheme = (id: string) => {
    setSelectedIds((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    );
  };

  return (
    <div id="top" className="min-h-screen">
      <Navbar
        lang={lang}
        onLang={setLang}
        isDark={isDark}
        onToggleTheme={() => setIsDark((value) => !value)}
        checklistCount={selectedIds.length}
        onOpenChecklist={() => setDrawerOpen(true)}
      />

      <main>
        <Hero
          lang={lang}
          profile={profile}
          messages={messages}
          tab={tab}
          onTab={setTab}
          onPersona={(demo) => {
            setProfile({ ...demo });
            setMessages([
              {
                id: uid(),
                role: 'assistant',
                text:
                  lang === 'kn'
                    ? 'ಡೆಮೊ ಪ್ರೊಫೈಲ್ ಲೋಡ್ ಆಗಿದೆ. ಕೆಳಗಿನ ಫಲಿತಾಂಶಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
                    : 'Demo profile loaded. Explore the matched schemes below — every result is rule-based.',
              },
            ]);
          }}
          onProfilePatch={patchProfile}
          onSend={handleSend}
          onEditField={handleEditField}
          onRemoveField={handleRemoveField}
          highlight={highlight}
        />

        <ResultsDashboard
          lang={lang}
          results={results}
          selectedIds={selectedIds}
          onToggle={toggleScheme}
          onOpen={setModalResult}
          canMatch={canMatch}
        />

        <Checklist
          lang={lang}
          groups={groups}
          checks={checks}
          onCheck={(id, value) => setChecks((previous) => ({ ...previous, [id]: value }))}
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          selectedCount={selectedIds.length}
        />
      </main>

      <Footer lang={lang} />
      <Helpdesk lang={lang} />
      <SchemeModal result={modalResult} lang={lang} onClose={() => setModalResult(null)} />

      {!canMatch && (
        <div className="no-print pointer-events-none fixed bottom-20 left-1/2 z-30 -translate-x-1/2 rounded-full border border-slate-200 bg-white/90 px-4 py-2 text-[11px] font-medium text-muted shadow-lg backdrop-blur dark:border-white/10 dark:bg-slate-900/90 sm:bottom-6">
          {lang === 'kn'
            ? 'ಸಂಪೂರ್ಣ ಫಲಿತಾಂಶಕ್ಕಾಗಿ: ಆದಾಯ, ವರ್ಗ ಮತ್ತು ಶಿಕ್ಷಣ ಸೇರಿಸಿ'
            : s.followUpHint + ' income, category and education unlock full results'}
        </div>
      )}
    </div>
  );
}
