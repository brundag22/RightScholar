import {
  AlertCircle,
  Bookmark,
  Bot,
  ExternalLink,
  MessageCircle,
  Send,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { answerQuestion, suggestedQuestions } from '../ai/scholarBot';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/ui';
import type { ChatCitation, ChatReply, Lang } from '../types';
import { Badge, Card, PageHeader, SampleNote } from './ui';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  /** Present only on answers produced by answerQuestion (greeting has none). */
  reply?: ChatReply;
}

const greetingMessage = (lang: Lang): ChatMessage => ({
  id: 0,
  role: 'assistant',
  text: t(lang, 'assistantGreeting'),
});

/** One grounded conversation flow shared by the full page and the widget. */
function useChat() {
  const { lang, schemes, profile, savedIds, toggleSave, recordView } = useApp();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [greetingMessage(lang)]);
  const [draft, setDraft] = useState('');
  const nextId = useRef(1);

  const ask = useCallback((question: string) => {
    const clean = question.trim();
    if (!clean) return;
    const reply = answerQuestion(clean, lang, schemes, profile);
    const id = nextId.current;
    nextId.current += 2;
    const userMessage: ChatMessage = { id, role: 'user', text: clean };
    const assistantMessage: ChatMessage = { id: id + 1, role: 'assistant', text: reply.text, reply };
    setMessages((previous) => [...previous, userMessage, assistantMessage]);
    setDraft('');
  }, [lang, schemes, profile]);

  const clear = useCallback(() => {
    setMessages([greetingMessage(lang)]);
    setDraft('');
  }, [lang]);

  const viewScheme = useCallback((id: string) => {
    recordView(id);
    navigate(`/schemes/${id}`);
  }, [navigate, recordView]);

  return { lang, savedIds, toggleSave, messages, draft, setDraft, ask, clear, viewScheme };
}

function CitationList({ citations, lang, savedIds, onView, onToggleSave, compact = false }: {
  citations: ChatCitation[];
  lang: Lang;
  savedIds: string[];
  onView: (id: string) => void;
  onToggleSave: (id: string) => void;
  compact?: boolean;
}) {
  return (
    <div className="mt-3 space-y-2">
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{t(lang, 'sources')}</p>
      {citations.map((citation) => {
        const saved = savedIds.includes(citation.schemeId);
        return (
          <div
            key={citation.schemeId}
            className={`rounded-xl border border-slate-200 bg-white/80 p-2.5 dark:border-white/10 dark:bg-white/[0.04] ${compact ? 'text-[10px]' : 'text-[11px]'}`}
          >
            <p className="font-bold text-main">{citation.name}</p>
            <p className="mt-0.5 text-muted">{t(lang, 'lastVerified')}: {citation.lastVerifiedAt}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <a
                href={citation.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost !px-2 !py-1 !text-[10px]"
              >
                <ExternalLink size={11} /> {t(lang, 'officialSource')}
              </a>
              <button
                type="button"
                onClick={() => onView(citation.schemeId)}
                className="btn-ghost !px-2 !py-1 !text-[10px]"
              >
                <ExternalLink size={11} /> {t(lang, 'viewDetails')}
              </button>
              <button
                type="button"
                onClick={() => onToggleSave(citation.schemeId)}
                aria-pressed={saved}
                className="btn-ghost !px-2 !py-1 !text-[10px]"
              >
                <Bookmark size={11} fill={saved ? 'currentColor' : 'none'} />
                {saved ? t(lang, 'bookmarked') : t(lang, 'bookmark')}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MessageBubble({ message, lang, savedIds, onView, onToggleSave, compact = false }: {
  message: ChatMessage;
  lang: Lang;
  savedIds: string[];
  onView: (id: string) => void;
  onToggleSave: (id: string) => void;
  compact?: boolean;
}) {
  const isUser = message.role === 'user';
  const unavailable = message.reply?.confidence === 'unavailable';

  return (
    <div className={`flex gap-2 sm:gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
        isUser
          ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
      }`}>
        {isUser ? <UserRound size={14} /> : <Bot size={14} />}
      </span>
      <div className={`min-w-0 max-w-[88%] flex-1 rounded-2xl px-3.5 py-2.5 leading-relaxed ${
        compact ? 'text-xs' : 'text-sm'
      } ${
        isUser
          ? 'rounded-tr-sm bg-indigo-600 text-white'
          : unavailable
            ? 'rounded-tl-sm border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100'
            : 'rounded-tl-sm bg-slate-100 text-slate-700 dark:bg-white/[0.06] dark:text-slate-200'
      }`}>
        {unavailable && (
          <Badge tone="amber" className="mb-2 !py-0.5 !text-[10px]">
            <AlertCircle size={11} />
            {lang === 'kn' ? 'ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ' : 'Information unavailable'}
          </Badge>
        )}
        <p className="whitespace-pre-line">{message.text}</p>
        {message.reply && message.reply.citations.length > 0 && !unavailable && (
          <CitationList
            citations={message.reply.citations}
            lang={lang}
            savedIds={savedIds}
            onView={onView}
            onToggleSave={onToggleSave}
            compact={compact}
          />
        )}
      </div>
    </div>
  );
}

export function Assistant() {
  const { lang, schemes, getScheme } = useApp();
  const { messages, draft, setDraft, ask, clear, viewScheme, savedIds, toggleSave } = useChat();
  const [searchParams] = useSearchParams();
  const listRef = useRef<HTMLDivElement>(null);
  const query = (searchParams.get('q') ?? '').trim();

  useEffect(() => { if (query) setDraft(query); }, [query, setDraft]);
  useEffect(() => {
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages]);

  // A ?q= value that names a scheme gets a scheme-specific follow-up chip.
  const queryScheme = query
    ? getScheme(query) ?? schemes.find((scheme) => scheme.name.toLowerCase() === query.toLowerCase() || scheme.name_kn === query)
    : undefined;
  const queryQuestion = queryScheme
    ? (lang === 'kn'
      ? `${queryScheme.name_kn} ಯೋಜನೆಗೆ ಯಾವ ದಾಖಲೆಗಳು ಬೇಕು?`
      : `What documents are required for ${queryScheme.name}?`)
    : query;
  const queryChipLabel = queryScheme
    ? (lang === 'kn' ? `${queryScheme.name_kn} — ದಾಖಲೆಗಳು?` : `${queryScheme.name} — documents?`)
    : (lang === 'kn' ? `“${query}” ಬಗ್ಗೆ ಕೇಳಿ` : `Ask about “${query}”`);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader title={t(lang, 'assistantTitle')} subtitle={t(lang, 'assistantSubtitle')}>
        <SampleNote lang={lang} className="mt-3 max-w-2xl" />
      </PageHeader>

      <Card className="!p-0 flex min-h-[58vh] flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-white/10 sm:px-5">
          <div className="flex items-center gap-2 text-sm font-bold text-main">
            <Bot size={16} className="text-emerald-600 dark:text-emerald-300" />
            {t(lang, 'assistantTitle')}
          </div>
          <button type="button" onClick={clear} className="btn-ghost !px-2.5 !py-1.5 !text-[11px]">
            <Trash2 size={13} /> {t(lang, 'clearChat')}
          </button>
        </div>

        <div
          ref={listRef}
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-label={t(lang, 'assistantTitle')}
          className="hide-scrollbar max-h-[52vh] flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5"
        >
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              lang={lang}
              savedIds={savedIds}
              onView={viewScheme}
              onToggleSave={toggleSave}
            />
          ))}
        </div>

        <div className="border-t border-slate-200 px-4 py-4 dark:border-white/10 sm:px-5">
          <div className="hide-scrollbar mb-3 flex flex-wrap gap-2">
            {suggestedQuestions(lang).map((question) => (
              <button key={question} type="button" onClick={() => ask(question)} className="chip !text-[11px]">
                {question}
              </button>
            ))}
            {query && (
              <button
                type="button"
                onClick={() => ask(queryQuestion)}
                className="chip !border-emerald-300 !bg-emerald-50 !text-emerald-800 dark:!border-emerald-400/30 dark:!bg-emerald-400/10 dark:!text-emerald-200"
              >
                {queryChipLabel}
              </button>
            )}
          </div>
          <form onSubmit={(event) => { event.preventDefault(); ask(draft); }} className="flex items-end gap-2">
            <label htmlFor="assistant-question" className="sr-only">{t(lang, 'askAssistant')}</label>
            <input
              id="assistant-question"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t(lang, 'assistantPlaceholder')}
              className="input-base"
              aria-label={t(lang, 'askAssistant')}
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="btn-primary !px-3.5 !py-3"
              aria-label={lang === 'kn' ? 'ಕಳುಹಿಸಿ' : 'Send'}
            >
              <Send size={17} />
            </button>
          </form>
        </div>
      </Card>

      <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-muted">
        <AlertCircle size={13} className="mt-0.5 shrink-0" />
        {t(lang, 'assistantDisclaimer')}
      </p>
    </section>
  );
}

export function ChatWidget() {
  const { pathname } = useLocation();
  const { lang, messages, draft, setDraft, ask, clear, viewScheme, savedIds, toggleSave } = useChat();
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    const element = listRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages, open]);

  // The full page already hosts the conversation on this route.
  if (pathname === '/assistant') return null;

  return (
    <div className="no-print fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <section
          role="dialog"
          aria-label={t(lang, 'assistantTitle')}
          className="flex max-h-[70vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-navy-900"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5 dark:border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold text-main">
              <Bot size={14} className="text-emerald-600 dark:text-emerald-300" />
              {t(lang, 'assistantTitle')}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-ghost !border-0 !px-1.5 !py-1"
              aria-label={t(lang, 'close')}
            >
              <X size={14} />
            </button>
          </div>

          <div
            ref={listRef}
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            className="hide-scrollbar max-h-60 flex-1 space-y-3 overflow-y-auto px-3 py-3"
          >
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                lang={lang}
                savedIds={savedIds}
                onView={viewScheme}
                onToggleSave={toggleSave}
                compact
              />
            ))}
          </div>

          <div className="hide-scrollbar flex gap-1.5 overflow-x-auto border-t border-slate-200 px-3 py-2 dark:border-white/10">
            {suggestedQuestions(lang).map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => ask(question)}
                className="chip shrink-0 !px-2 !py-1 !text-[10px]"
              >
                {question}
              </button>
            ))}
          </div>

          <form
            onSubmit={(event) => { event.preventDefault(); ask(draft); }}
            className="flex items-center gap-2 px-3 py-2.5"
          >
            <label htmlFor="widget-assistant-question" className="sr-only">{t(lang, 'askAssistant')}</label>
            <input
              id="widget-assistant-question"
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={t(lang, 'assistantPlaceholder')}
              className="input-base !py-2 !text-xs"
              aria-label={t(lang, 'askAssistant')}
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="btn-primary !px-2.5 !py-2"
              aria-label={lang === 'kn' ? 'ಕಳುಹಿಸಿ' : 'Send'}
            >
              <Send size={14} />
            </button>
          </form>

          <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-3 py-2 dark:border-white/10">
            <button type="button" onClick={clear} className="btn-ghost !px-2 !py-1 !text-[10px]">
              <Trash2 size={11} /> {t(lang, 'clearChat')}
            </button>
            <Link
              to="/assistant"
              onClick={() => setOpen(false)}
              className="text-[10px] font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
            >
              {lang === 'kn' ? 'ಪೂರ್ಣ ಸಹಾಯಕ ತೆರೆಯಿರಿ' : 'Open full assistant'} →
            </Link>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="btn-primary !h-12 !w-12 !rounded-full !p-0 shadow-xl"
        aria-label={t(lang, 'askAssistant')}
        aria-expanded={open}
      >
        {open ? <X size={20} /> : <MessageCircle size={20} />}
      </button>
    </div>
  );
}
