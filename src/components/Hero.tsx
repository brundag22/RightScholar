import { motion } from 'framer-motion';
import { MessageCircle, SlidersHorizontal } from 'lucide-react';
import { STRINGS } from '../i18n/translations';
import type { Lang, Scheme, UserProfile } from '../types';
import { AiAdvisor } from './AiAdvisor';
import { QuickFilter } from './QuickFilter';

export type IntakeTab = 'chat' | 'filter';

interface Props {
  lang: Lang;
  profile: UserProfile;
  tab: IntakeTab;
  onTab: (tab: IntakeTab) => void;
  onProfilePatch: (profile: UserProfile) => void;
  schemes: Scheme[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  highlight?: keyof UserProfile | null;
}

export function Hero({ lang, profile, tab, onTab, onProfilePatch, schemes, selectedIds, onToggle, highlight }: Props) {
  const s = STRINGS[lang];

  return (
    <section id="discover" className="relative overflow-hidden pb-8 pt-10 sm:pt-14">
      <div className="aura" aria-hidden="true" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <p className="field-label">{s.heroKicker}</p>
          <h1 className="font-sans text-3xl font-extrabold leading-tight tracking-tight text-main sm:text-4xl">
            {s.heroTitle}<br />
            <span className="text-emerald-600 dark:text-emerald-400">{s.heroAccent}</span>
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">{s.heroSubtitle}</p>
        </motion.div>

        <div className="mt-7 flex w-fit gap-1 rounded-xl border border-slate-200 bg-white/70 p-1 dark:border-white/10 dark:bg-white/[0.03]">
          <button
            type="button"
            onClick={() => onTab('chat')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
              tab === 'chat' ? 'bg-emerald-600 text-white' : 'text-muted hover:text-main'
            }`}
          >
            <MessageCircle size={16} /> {s.chatTab}
          </button>
          <button
            type="button"
            onClick={() => onTab('filter')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
              tab === 'filter' ? 'bg-emerald-600 text-white' : 'text-muted hover:text-main'
            }`}
          >
            <SlidersHorizontal size={16} /> {s.filterTab}
          </button>
        </div>

        <div className="mt-5">
          {tab === 'chat' ? (
            <AiAdvisor
              lang={lang}
              onProfileChange={onProfilePatch}
              schemes={schemes}
              selectedIds={selectedIds}
              onToggle={onToggle}
            />
          ) : (
            <QuickFilter lang={lang} profile={profile} onChange={(patch) => onProfilePatch({ ...profile, ...patch })} highlight={highlight} />
          )}
        </div>
      </div>
    </section>
  );
}
