import { Bot, ExternalLink, FileText, Send, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { fuzzyAnswer, HELP_ARTICLES, type HelpAnswer } from '../ai/helpdesk';
import { STRINGS } from '../i18n/translations';
import type { Lang } from '../types';

type Turn = { id: number; question: string; answer: HelpAnswer };

interface WorkerOut {
  type: 'status' | 'result';
  status?: 'loading' | 'ready' | 'fallback';
  id?: number;
  scores?: number[];
}

export function Helpdesk({ lang }: { lang: Lang }) {
  const s = STRINGS[lang];
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const workerRef = useRef<Worker | null>(null);
  const pendingRef = useRef({ id: 0, turnId: 0 });
  const counter = useRef(0);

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
            if (score > bestScore) { bestScore = score; best = index; }
          });
          if (best >= 0 && bestScore >= 0.5) {
            const article = HELP_ARTICLES[best];
            setTurns((previous) => previous.map((turn) => turn.id === pendingRef.current.turnId ? {
              ...turn,
              answer: {
                article,
                steps: article.steps.map((step) => step[lang]),
                source: 'semantic' as const,
                score: bestScore,
              },
            } : turn));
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ask = (question: string) => {
    const clean = question.trim();
    if (!clean) return;
    const instant = fuzzyAnswer(clean, lang);
    counter.current += 1;
    const turnId = counter.current;
    if (instant) setTurns((previous) => [...previous, { id: turnId, question: clean, answer: instant }]);
    pendingRef.current = { id: pendingRef.current.id + 1, turnId };
    workerRef.current?.postMessage({
      type: 'query',
      id: pendingRef.current.id,
      query: clean,
      candidates: HELP_ARTICLES.map((article) => `${article.question} ${article.keywords.join(' ')}`),
    });
    setDraft('');
  };

  const statusText = status === 'ready' ? s.semanticReady : status === 'loading' ? s.semanticLoading : s.semanticFallback;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="section-title">{s.navHelpdesk}</h1>
        <p className="mt-1 text-sm text-muted">{s.helpdeskIntro}</p>
      </header>

      <div className="glass-card mb-6 p-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted">
          <span className={`h-2 w-2 rounded-full ${status === 'ready' ? 'bg-emerald-500' : status === 'loading' ? 'animate-pulse bg-amber-500' : 'bg-slate-400'}`} />
          {statusText}
        </div>
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') ask(draft); }}
            placeholder={s.askPlaceholder}
            className="input-base"
            aria-label={s.askAnything}
          />
          <button type="button" onClick={() => ask(draft)} className="btn-primary !px-3" aria-label={s.send}>
            <Send size={16} />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {HELP_ARTICLES.slice(0, 6).map((article) => (
            <button key={article.id} type="button" onClick={() => ask(article.question)} className="chip !text-[11px]">
              {article.title[lang]}
            </button>
          ))}
        </div>
      </div>

      {turns.length > 0 && (
        <div className="mb-8 space-y-4">
          {turns.map((turn) => (
            <div key={turn.id} className="glass-card p-5">
              <p className="font-semibold text-main">{turn.question}</p>
              <div className="mt-3 flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-300">
                <Sparkles size={13} /> {turn.answer.article.title[lang]}
                <span className="pill ml-auto !py-0.5 !text-[10px]">
                  {turn.answer.source === 'semantic' ? s.semanticReady : s.instantFallback}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">{turn.answer.article.answer[lang]}</p>
              <ol className="mt-3 space-y-2 text-sm text-muted">
                {turn.answer.steps.map((step, index) => (
                  <li key={step} className="flex gap-2"><span className="font-bold text-emerald-500">{index + 1}.</span>{step}</li>
                ))}
              </ol>
              <div className="mt-4 flex flex-wrap gap-2">
                {turn.answer.article.links.map((link) => (
                  <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="btn-ghost !py-1.5 !text-[11px]">
                    <ExternalLink size={12} /> {link.label}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="section-title !text-lg">{s.guides}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {HELP_ARTICLES.map((article) => (
          <article key={article.id} className="glass-card p-5">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                <FileText size={15} />
              </span>
              <h3 className="text-sm font-bold text-main">{article.title[lang]}</h3>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">{article.answer[lang]}</p>
            <ol className="mt-3 space-y-1.5 text-xs text-muted">
              {article.steps.map((step, index) => (
                <li key={step.en} className="flex gap-2"><span className="font-bold text-emerald-500">{index + 1}.</span>{step[lang]}</li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              {article.links.map((link) => (
                <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="pill hover:border-emerald-400">
                  <ExternalLink size={11} /> {link.label}
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-muted">
        <Bot size={14} /> {s.structuredAnswerNote}
      </p>
    </section>
  );
}
