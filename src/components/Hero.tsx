import { motion } from 'framer-motion';
import { MessageCircle, SlidersHorizontal, Sparkles } from 'lucide-react';
import { DEMO_PERSONAS } from '../data/schemes';
import { STRINGS } from '../i18n/translations';
import type { ChatMessage, Lang, UserProfile } from '../types';
import { ChatIntake } from './ChatIntake';
import { QuickFilter } from './QuickFilter';

export type IntakeTab = 'chat' | 'filter';

interface Props {
  lang: Lang;
  profile: UserProfile;
  messages: ChatMessage[];
  tab: IntakeTab;
  onTab: (tab: IntakeTab) => void;
  onPersona: (profile: UserProfile) => void;
  onProfilePatch: (patch: Partial<UserProfile>) => void;
  onSend: (text: string) => void;
  onEditField: (key: keyof UserProfile) => void;
  onRemoveField: (key: keyof UserProfile) => void;
  highlight?: keyof UserProfile | null;
}

export function Hero({
  lang,
  profile,
  messages,
  tab,
  onTab,
  onPersona,
  onProfilePatch,
  onSend,
  onEditField,
  onRemoveField,
  highlight,
}: Props) {
  const s = STRINGS[lang];

  return (
    <section id="discover" className="relative overflow-hidden pb-10 pt-12 sm:pt-16">
      <div className="aura" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="max-w-3xl"
        >
          <span className="pill mb-4">
            <Sparkles size={13} className="text-emerald-500" />
            {s.heroKicker}
          </span>
          <h1 className="font-sans text-3xl font-extrabold leading-tight tracking-tight text-main sm:text-5xl lg:text-[3.4rem]">
            {s.heroTitle}
            <br />
            <span className="bg-gradient-to-r from-emerald-500 via-teal-400 to-indigo-500 bg-clip-text text-transparent">
              {s.heroAccent}
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{s.heroSubtitle}</p>
        </motion.div>

        <div className="mt-7">
          <p className="field-label">{s.tryPersona}</p>
          <div className="hide-scrollbar flex gap-2 overflow-x-auto pb-2">
            {DEMO_PERSONAS.map((persona) => (
              <button
                key={persona.id}
                type="button"
                onClick={() => onPersona(persona.profile)}
                className="shrink-0 rounded-full border border-indigo-300/50 bg-indigo-50/70 px-4 py-2 text-xs font-semibold text-indigo-800 transition hover:border-indigo-500 hover:bg-indigo-100 dark:border-indigo-400/25 dark:bg-indigo-400/10 dark:text-indigo-200 dark:hover:bg-indigo-400/20"
              >
                {lang === 'kn' ? persona.label.kn : persona.label.en}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex gap-1 rounded-xl border border-slate-200/80 bg-white/60 p-1 dark:border-white/10 dark:bg-white/[0.03] sm:w-fit">
          <button
            type="button"
            onClick={() => onTab('chat')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition sm:flex-none ${
              tab === 'chat'
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                : 'text-muted hover:text-main'
            }`}
          >
            <MessageCircle size={16} />
            {s.chatTab}
          </button>
          <button
            type="button"
            onClick={() => onTab('filter')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition sm:flex-none ${
              tab === 'filter'
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                : 'text-muted hover:text-main'
            }`}
          >
            <SlidersHorizontal size={16} />
            {s.filterTab}
          </button>
        </div>

        <div className="mt-4">
          {tab === 'chat' ? (
            <ChatIntake
              lang={lang}
              profile={profile}
              messages={messages}
              onSend={onSend}
              onEditField={onEditField}
              onRemoveField={onRemoveField}
            />
          ) : (
            <QuickFilter lang={lang} profile={profile} onChange={onProfilePatch} highlight={highlight} />
          )}
        </div>
      </div>
    </section>
  );
}
