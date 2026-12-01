import { Bot, ClipboardCheck, ExternalLink, Send, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { applyUserMessage, initialConversation, type ConversationState } from '../ai/conversation';
import { STRINGS } from '../i18n/translations';
import { deadlineStatus } from '../engine/matcher';
import type { Lang, Scheme, UserProfile } from '../types';

interface Props {
  lang: Lang;
  onProfileChange: (profile: UserProfile) => void;
  schemes: Scheme[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}

export function AiAdvisor({ lang, onProfileChange, schemes, selectedIds, onToggle }: Props) {
  const s = STRINGS[lang];
  const navigate = useNavigate();
  const [state, setState] = useState<ConversationState>(() => initialConversation(lang));
  const [draft, setDraft] = useState('');

  const send = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const next = applyUserMessage(state, clean, lang, schemes);
    setState(next);
    onProfileChange(next.profile);
    setDraft('');
  };

  return (
    <div className="space-y-4">
      <div className="glass-card flex min-h-[420px] flex-col p-5">
        <div className="hide-scrollbar max-h-[520px] flex-1 space-y-4 overflow-y-auto pr-1">
          {state.messages.map((message) => (
            <div key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                message.role === 'user' ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
              }`}>
                {message.role === 'user' ? <UserRound size={16} /> : <Bot size={16} />}
              </span>
              <div className={`max-w-[85%] flex-1 rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                message.role === 'user'
                  ? 'rounded-tr-sm bg-indigo-600 text-white'
                  : 'rounded-tl-sm bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-200'
              }`}>
                {message.followUp && (
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                    {s.followUpHint}
                  </p>
                )}
                <p>{message.text}</p>

                {message.results && message.results.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {message.results.slice(0, 6).map((result) => (
                      <div key={result.scheme.id} className="rounded-xl border border-slate-200 bg-white/80 p-3 text-xs dark:border-white/10 dark:bg-white/[0.04]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-main">{result.scheme.name}</span>
                          <span className="pill !py-0.5 !text-[10px]">{deadlineStatus(result.scheme.deadline)}</span>
                        </div>
                        <p className="mt-1 text-emerald-600 dark:text-emerald-300">{result.scheme.benefit_summary}</p>
                        <p className="mt-1 text-muted">{result.matchReasons.map((reason) => reason[lang]).join(' · ')}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/schemes/${result.scheme.id}`)}
                            className="btn-ghost !px-2.5 !py-1.5 !text-[11px]"
                          >
                            <ExternalLink size={12} /> {s.viewFullDetails}
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggle(result.scheme.id)}
                            className="btn-ghost !px-2.5 !py-1.5 !text-[11px]"
                          >
                            <ClipboardCheck size={12} />
                            {selectedIds.includes(result.scheme.id) ? s.added : s.addToChecklist}
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => navigate('/schemes')}
                      className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-300"
                    >
                      {s.openDirectory} →
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-end gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(draft); } }}
            rows={2}
            placeholder={s.chatPlaceholder}
            className="input-base resize-none"
            aria-label={s.chatTab}
          />
          <button type="button" onClick={() => send(draft)} className="btn-primary !px-3.5 !py-3" aria-label={s.send}>
            <Send size={17} />
          </button>
        </div>
      </div>
      <p className="text-center text-[11px] text-muted">{s.onDeviceNote}</p>
    </div>
  );
}
