import { AnimatePresence, motion } from 'framer-motion';
import { Bot, ExternalLink, MessageSquareText, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { fuzzyAnswer, HELP_ARTICLES, type HelpAnswer } from '../ai/helpdesk';
import { STRINGS } from '../i18n/translations';
import type { Lang } from '../types';

type Turn = { id: number; question: string; answer: HelpAnswer };

interface WorkerOut {
  type: 'status' | 'result';
  status?: 'loading' | 'ready' | 'fallback';
  detail?: string;
  id?: number;
  scores?: number[];
}

export function Helpdesk({ lang }: { lang: Lang }) {
  const s = STRINGS[lang];
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const workerRef = useRef<Worker | null>(null);
  const pendingRef = useRef({ id: 0, turnId: 0 });
  const turnCounter = useRef(0);

  useEffect(() => {
    try {
      const worker = new Worker(new URL('../ai/semanticWorker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<WorkerOut>) => {
        const data = event.data;
        if (data.type === 'status' && data.status) setStatus(data.status);
        if (data.type === 'result' && data.id === pendingRef.current.id && data.scores) {
          let best = -1;
          let bestScore = 0;
          data.scores.forEach((score, index) => {
            if (score > bestScore) {
              bestScore = score;
              best = index;
            }
          });
          if (best >= 0 && bestScore >= 0.5) {
            const article = HELP_ARTICLES[best];
            setTurns((previous) =>
              previous.map((turn) =>
                turn.id === pendingRef.current.turnId
                  ? {
                      ...turn,
                      answer: {
                        article,
                        steps: article.steps.map((step) => step[lang]),
                        source: 'semantic' as const,
                        score: bestScore,
                      },
                    }
                  : turn,
              ),
            );
          }
        }
      };
      worker.onerror = () => setStatus('fallback');
      worker.postMessage({ type: 'warm' });
      workerRef.current = worker;
    } catch {
      setStatus('fallback');
    }
    return () => workerRef.current?.terminate();
    // Language is read from the latest closure at submission time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ask = (question: string) => {
    const clean = question.trim();
    if (!clean) return;
    const instant = fuzzyAnswer(clean, lang);
    turnCounter.current += 1;
    const turnId = turnCounter.current;
    if (instant) {
      setTurns((previous) => [...previous, { id: turnId, question: clean, answer: instant }]);
    }
    pendingRef.current = { id: pendingRef.current.id + 1, turnId };
    workerRef.current?.postMessage({
      type: 'query',
      id: pendingRef.current.id,
      query: clean,
      candidates: HELP_ARTICLES.map((article) => `${article.question} ${article.keywords.join(' ')}`),
    });
    setDraft('');
  };

  const statusText =
    status === 'ready' ? s.semanticReady : status === 'loading' ? s.semanticLoading : s.semanticFallback;

  return (
    <div className="no-print fixed bottom-5 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="glass-card flex max-h-[70vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-slate-200/70 p-4 dark:border-white/10">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-indigo-500 text-white">
                <Bot size={18} />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-main">{s.helpdesk}</h3>
                <p className="truncate text-[11px] text-muted">{s.helpdeskSubtitle}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost ml-auto !px-2" aria-label={s.close}>
                <X size={16} />
              </button>
            </div>

            <div className="hide-scrollbar flex-1 space-y-4 overflow-y-auto p-4">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted">
                <span className={`h-1.5 w-1.5 rounded-full ${status === 'ready' ? 'bg-emerald-500' : status === 'loading' ? 'animate-pulse bg-amber-500' : 'bg-slate-400'}`} />
                {statusText}
              </div>

              {turns.length === 0 && (
                <div>
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">{s.quickQuestions}</p>
                  <div className="flex flex-wrap gap-2">
                    {HELP_ARTICLES.slice(0, 5).map((article) => (
                      <button key={article.id} type="button" onClick={() => ask(article.question)} className="chip !text-[11px]">
                        {article.title[lang]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {turns.map((turn) => (
                <div key={turn.id} className="space-y-2">
                  <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-600 px-3 py-2 text-xs text-white">
                    {turn.question}
                  </p>
                  <div className="rounded-2xl rounded-tl-sm bg-slate-100 p-3 text-xs leading-relaxed text-slate-700 dark:bg-white/[0.06] dark:text-slate-200">
                    <div className="mb-1.5 flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-300">
                      <Sparkles size={12} />
                      {turn.answer.article.title[lang]}
                      <span className="ml-auto rounded-full bg-white/70 px-2 py-0.5 text-[9px] font-medium text-muted dark:bg-white/10">
                        {turn.answer.source === 'semantic' ? s.semanticReady : s.instantFallback}
                      </span>
                    </div>
                    <p className="mb-2 text-muted">{turn.answer.article.answer[lang]}</p>
                    <ol className="space-y-1.5">
                      {turn.answer.steps.map((step, index) => (
                        <li key={step} className="flex gap-2">
                          <span className="font-bold text-emerald-500">{index + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {turn.answer.article.links.map((link) => (
                        <a
                          key={link.url}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-300/60 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-300"
                        >
                          <ExternalLink size={10} />
                          {link.label}
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 border-t border-slate-200/70 p-3 dark:border-white/10">
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') ask(draft);
                }}
                placeholder={s.askPlaceholder}
                className="input-base !py-2 text-xs"
                aria-label={s.askAnything}
              />
              <button type="button" onClick={() => ask(draft)} className="btn-primary !px-3" aria-label={s.send}>
                <Send size={15} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-indigo-500 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-emerald-500/30 transition hover:scale-[1.03]"
        aria-label={s.helpdesk}
      >
        {open ? <X size={18} /> : <MessageSquareText size={18} />}
        <span className="hidden sm:inline">{open ? s.close : s.helpdesk}</span>
      </button>
    </div>
  );
}
