import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, CalendarClock, Check, ChevronDown, ClipboardCheck, Landmark, AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { STRINGS } from '../i18n/translations';
import { deadlineStatus, daysUntil } from '../engine/matcher';
import type { Lang, MatchResult } from '../types';

interface Props {
  result: MatchResult;
  lang: Lang;
  selected: boolean;
  onToggle: () => void;
}

const statusStyle: Record<string, string> = {
  OPEN: 'border-emerald-300/60 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300',
  'CLOSING SOON': 'border-amber-300/70 bg-amber-50 text-amber-700 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300',
  CLOSED: 'border-slate-300 bg-slate-100 text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400',
};

export function SchemeCard({ result, lang, selected, onToggle }: Props) {
  const s = STRINGS[lang];
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  const { scheme, eligible, matchReasons, missingCriteria } = result;
  const status = deadlineStatus(scheme.deadline);
  const days = daysUntil(scheme.deadline);
  const statusLabel =
    status === 'OPEN' ? s.open : status === 'CLOSING SOON' ? s.closingSoonPill : s.closed;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`glass-card flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-xl ${
        eligible ? '' : 'border-dashed'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="pill !px-2 !py-1">
          <Landmark size={12} className="text-emerald-500" />
          {scheme.provider === 'State' ? s.state : scheme.provider === 'Central' ? s.central : s.aidte}
        </span>
        <span className={`pill !px-2 !py-1 ${statusStyle[status]}`}>
          <CalendarClock size={12} />
          {statusLabel}
          {status === 'CLOSING SOON' && days >= 0 ? ` · ${days}d` : ''}
        </span>
        {eligible && (
          <span className="pill !px-2 !py-1 !border-emerald-300/60 !text-emerald-700 dark:!text-emerald-300">
            <BadgeCheck size={12} className="text-emerald-500" />
            100%
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => navigate(`/schemes/${scheme.id}`)}
        className={`text-left font-sans text-base font-bold leading-snug text-main hover:underline ${lang === 'kn' ? 'font-kannada' : ''}`}
      >
        {scheme.title[lang]}
      </button>
      <p className={`mt-2 text-xs leading-relaxed text-muted ${lang === 'kn' ? 'font-kannada' : ''}`}>
        {scheme.summary[lang]}
      </p>

      <div className="my-4 rounded-xl border border-emerald-200/70 bg-emerald-50/60 px-3.5 py-3 dark:border-emerald-400/15 dark:bg-emerald-400/[0.06]">
        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700/70 dark:text-emerald-300/70">
          {lang === 'kn' ? 'ಪ್ರಯೋಜನ' : 'Benefit'}
        </div>
        <div className="font-sans text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
          {scheme.benefitLabel[lang]}
        </div>
      </div>

      {!eligible && missingCriteria.length > 0 && (
        <div className="mb-3 rounded-xl border border-amber-300/60 bg-amber-50/70 p-3 text-xs dark:border-amber-400/25 dark:bg-amber-400/[0.07]">
          <div className="mb-1.5 flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
            <AlertCircle size={14} />
            {s.missingOne}
          </div>
          <p className="font-medium text-amber-900 dark:text-amber-200">{missingCriteria[0].label[lang]}</p>
          {missingCriteria[0].hint && (
            <p className="mt-1 text-amber-800/80 dark:text-amber-300/70">{missingCriteria[0].hint[lang]}</p>
          )}
          <p className="mt-1.5 text-[10px] uppercase tracking-wide text-amber-700/70 dark:text-amber-400/70">
            {missingCriteria[0].state === 'unknown' ? s.needsVerification : s.missingOne}
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className="mb-2 flex w-full items-center justify-between rounded-lg px-1 py-1.5 text-left text-xs font-semibold text-muted transition hover:text-main"
        aria-expanded={expanded}
      >
        {eligible ? s.whyQualify : `${s.whyQualify} (${matchReasons.length})`}
        <ChevronDown size={15} className={`transition ${expanded ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.ul
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-1.5 overflow-hidden text-xs text-muted"
          >
            {matchReasons.map((reason) => (
              <li key={reason.en} className="flex items-start gap-2">
                <Check size={13} className="mt-0.5 shrink-0 text-emerald-500" />
                <span className={lang === 'kn' ? 'font-kannada' : ''}>{reason[lang]}</span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      <div className="mt-auto flex gap-2 pt-5">
        <button
          type="button"
          onClick={onToggle}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
            selected
              ? 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-slate-200 bg-white/70 text-slate-600 hover:border-emerald-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'
          }`}
        >
          {selected ? <ClipboardCheck size={14} /> : <ClipboardCheck size={14} />}
          {selected ? s.added : s.addToChecklist}
        </button>
        <button type="button" onClick={() => navigate(`/schemes/${scheme.id}`)} className="btn-primary flex-1 !px-3 !py-2.5 !text-xs">
          {s.viewFullDetails}
        </button>
      </div>
    </motion.article>
  );
}
