import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ExternalLink, FileText, X } from 'lucide-react';
import { useEffect } from 'react';
import { DOCUMENTS } from '../data/schemes';
import { STRINGS } from '../i18n/translations';
import type { Lang, MatchResult } from '../types';

interface Props {
  result: MatchResult | null;
  lang: Lang;
  onClose: () => void;
}

export function SchemeModal({ result, lang, onClose }: Props) {
  const s = STRINGS[lang];

  useEffect(() => {
    if (!result) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [result, onClose]);

  return (
    <AnimatePresence>
      {result && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            onClick={(event) => event.stopPropagation()}
            className="glass-card max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl p-5 sm:rounded-2xl sm:p-7"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <span className="pill mb-2">{result.scheme.provider}</span>
                <h2 className={`font-sans text-xl font-extrabold text-main ${lang === 'kn' ? 'font-kannada' : ''}`}>
                  {result.scheme.title[lang]}
                </h2>
                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-300">
                  {result.scheme.benefitLabel[lang]}
                </p>
              </div>
              <button type="button" onClick={onClose} className="btn-ghost !px-2.5" aria-label={s.close}>
                <X size={18} />
              </button>
            </div>

            <p className={`mb-6 text-sm leading-relaxed text-muted ${lang === 'kn' ? 'font-kannada' : ''}`}>
              {result.scheme.summary[lang]}
            </p>

            <h3 className="field-label">{s.stepsToApply}</h3>
            <ol className="mb-6 space-y-3">
              {result.scheme.steps.map((step, index) => (
                <li key={step.en} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                    {index + 1}
                  </span>
                  <p className={`text-sm leading-relaxed text-muted ${lang === 'kn' ? 'font-kannada' : ''}`}>
                    {step[lang]}
                  </p>
                </li>
              ))}
            </ol>

            <h3 className="field-label">{s.requiredDocs}</h3>
            <div className="mb-6 flex flex-wrap gap-2">
              {result.scheme.documents.map((id) => (
                <span key={id} className="pill">
                  <FileText size={12} className="text-indigo-500" />
                  {DOCUMENTS[id]?.name[lang] ?? id}
                </span>
              ))}
            </div>

            {result.matchReasons.length > 0 && (
              <div className="mb-6 rounded-xl border border-emerald-300/50 bg-emerald-50/60 p-4 dark:border-emerald-400/20 dark:bg-emerald-400/[0.06]">
                <h3 className="mb-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">{s.whyQualify}</h3>
                <ul className="space-y-1.5">
                  {result.matchReasons.map((reason) => (
                    <li key={reason.en} className="flex items-start gap-2 text-xs text-emerald-900 dark:text-emerald-200">
                      <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
                      {reason[lang]}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <a
              href={result.scheme.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary w-full"
            >
              <ExternalLink size={16} />
              {s.applyNow}
            </a>
            <p className="mt-2 text-center text-[10px] text-muted">{s.verifiedLink}: {result.scheme.officialUrl}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
