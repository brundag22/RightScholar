import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Pencil, Send, Sparkles, UserRound, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { describeProfile } from '../ai/entityExtractor';
import { STRINGS } from '../i18n/translations';
import type { ChatMessage, Lang, UserProfile } from '../types';

interface Props {
  lang: Lang;
  profile: UserProfile;
  messages: ChatMessage[];
  onSend: (text: string) => void;
  onEditField: (key: keyof UserProfile) => void;
  onRemoveField: (key: keyof UserProfile) => void;
}

export function ChatIntake({ lang, profile, messages, onSend, onEditField, onRemoveField }: Props) {
  const s = STRINGS[lang];
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const chips = describeProfile(profile, lang);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft('');
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="flex min-h-[360px] flex-col rounded-2xl border border-slate-200/80 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:p-5">
        <div className="hide-scrollbar flex-1 space-y-3 overflow-y-auto pr-1" style={{ maxHeight: 340 }}>
          <div className="flex gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <Bot size={16} />
            </span>
            <p className="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-2.5 text-sm leading-relaxed text-slate-700 dark:bg-white/[0.06] dark:text-slate-200">
              {s.assistantIntro}
            </p>
          </div>

          <AnimatePresence initial={false}>
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className={`flex gap-2.5 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                    message.role === 'user'
                      ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                  }`}
                >
                  {message.role === 'user' ? <UserRound size={16} /> : <Bot size={16} />}
                </span>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    message.role === 'user'
                      ? 'rounded-tr-sm bg-indigo-600 text-white'
                      : 'rounded-tl-sm bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-200'
                  }`}
                >
                  {message.followUp && (
                    <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                      {s.followUpHint}
                    </span>
                  )}
                  {message.text}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <div ref={endRef} />
        </div>

        <div className="mt-4 flex items-end gap-2 border-t border-slate-200/70 pt-4 dark:border-white/10">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            rows={2}
            placeholder={s.chatPlaceholder}
            className="input-base resize-none"
            aria-label={s.askAnything}
          />
          <button type="button" onClick={submit} className="btn-primary !px-3.5 !py-3" aria-label={s.send}>
            <Send size={17} />
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.03] sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-main">
            <Sparkles size={16} className="text-emerald-500" />
            {s.extractedProfile}
          </h3>
          <span className="pill">{chips.length}</span>
        </div>
        <p className="mb-4 text-xs text-muted">{s.tapToEdit}</p>

        <div className="flex flex-wrap gap-2">
          <AnimatePresence>
            {chips.length === 0 && <p className="text-sm text-muted">{s.emptyProfile}</p>}
            {chips.map((chip) => (
              <motion.span
                key={String(chip.key)}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="chip"
              >
                <span className="opacity-60">{chip.label}:</span> {chip.display}
                <button
                  type="button"
                  onClick={() => onEditField(chip.key)}
                  className="rounded p-0.5 transition hover:bg-emerald-500/20"
                  title={s.tapToEdit}
                  aria-label={`${s.tapToEdit}: ${chip.label}`}
                >
                  <Pencil size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveField(chip.key)}
                  className="rounded p-0.5 transition hover:bg-emerald-500/20"
                  title={s.remove}
                  aria-label={`${s.remove}: ${chip.label}`}
                >
                  <X size={11} />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
        </div>

        <div className="mt-6 rounded-xl border border-indigo-300/40 bg-indigo-50/60 p-3 text-xs leading-relaxed text-indigo-900 dark:border-indigo-400/20 dark:bg-indigo-400/[0.06] dark:text-indigo-200">
          🔒 {s.privacy}
        </div>
      </div>
    </div>
  );
}
