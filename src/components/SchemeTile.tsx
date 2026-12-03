import { motion } from 'framer-motion';
import { ArrowUpRight, Bookmark, CalendarClock, CheckCircle2, GitCompareArrows, Landmark } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { schemeJurisdiction } from '../data/helpers';
import { deadlineStatus, daysUntil } from '../engine/matcher';
import { t } from '../i18n/ui';
import type { EligibilityCategory, EligibilityAssessment, Lang, Scheme } from '../types';
import { Badge } from './ui';

interface Props {
  scheme: Scheme;
  lang: Lang;
  saved?: boolean;
  onToggleSave?: (id: string) => void;
  inCompare?: boolean;
  onCompare?: (id: string) => void;
  assessment?: EligibilityAssessment;
  compact?: boolean;
  verified?: boolean;
}

const statusTone = (status: string) => status === 'OPEN' ? 'emerald' : status === 'CLOSING SOON' ? 'amber' : 'slate';

export function SchemeTile({ scheme, lang, saved, onToggleSave, inCompare, onCompare, assessment, compact = false, verified }: Props) {
  const navigate = useNavigate();
  const { recordView } = useApp();
  const status = deadlineStatus(scheme.deadline);
  const days = daysUntil(scheme.deadline);
  const title = lang === 'kn' ? scheme.name_kn : scheme.name;
  const summary = lang === 'kn' ? scheme.summary.kn : scheme.summary.en;
  const category: EligibilityCategory | undefined = assessment?.category;
  const categoryTone = category === 'eligible' ? 'emerald' : category === 'ineligible' ? 'rose' : 'amber';

  const open = () => {
    recordView(scheme.id);
    navigate(`/schemes/${scheme.id}`);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`glass-card flex h-full flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-glow ${compact ? 'p-4' : ''}`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        <Badge tone="indigo"><Landmark size={11} />{scheme.provider}</Badge>
        <Badge tone="navy">{schemeJurisdiction(scheme) === 'Karnataka' ? t(lang, 'karnataka') : t(lang, 'allIndia')}</Badge>
        <Badge tone={statusTone(status)}>
          <CalendarClock size={11} />
          {status === 'OPEN' ? t(lang, 'open') : status === 'CLOSING SOON' ? `${t(lang, 'closingSoonPill')}${days >= 0 ? ` · ${days}d` : ''}` : t(lang, 'closed')}
        </Badge>
        {verified && <Badge tone="emerald"><CheckCircle2 size={11} />{t(lang, 'verified')}</Badge>}
        {category && <Badge tone={categoryTone}>{t(lang, category)} · {assessment?.score}%</Badge>}
      </div>

      <button type="button" onClick={open} className={`text-left font-sans font-bold leading-snug text-main hover:text-indigo-600 dark:hover:text-indigo-300 ${lang === 'kn' ? 'font-kannada' : ''}`}>
        {title}
      </button>
      <p className={`mt-2 line-clamp-2 text-xs leading-relaxed text-muted ${lang === 'kn' ? 'font-kannada' : ''}`}>{summary}</p>

      <div className="my-4 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-3 dark:border-indigo-400/15 dark:bg-indigo-400/[0.07]">
        <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 dark:text-indigo-300">{t(lang, 'benefit')}</div>
        <div className="font-sans text-base font-extrabold text-indigo-700 dark:text-indigo-200">{scheme.benefitLabel[lang]}</div>
      </div>

      {!compact && (
        <p className="mb-3 flex items-center gap-1.5 text-[11px] text-muted">
          <Landmark size={11} className="shrink-0" />
          <span className="truncate">{scheme.ministry_or_department}</span>
        </p>
      )}

      <div className="mt-auto flex flex-wrap gap-2 pt-2">
        <button type="button" onClick={open} className="btn-primary flex-1 !px-3 !py-2 !text-[11px]">
          {t(lang, 'viewDetails')} <ArrowUpRight size={12} />
        </button>
        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(scheme.id)}
            aria-pressed={saved}
            aria-label={saved ? t(lang, 'bookmarked') : t(lang, 'bookmark')}
            className={`btn-ghost !px-2.5 !py-2 !text-[11px] ${saved ? '!border-indigo-300 !text-indigo-600 dark:!text-indigo-300' : ''}`}
          >
            <Bookmark size={13} fill={saved ? 'currentColor' : 'none'} />
          </button>
        )}
        {onCompare && (
          <button
            type="button"
            onClick={() => onCompare(scheme.id)}
            aria-pressed={inCompare}
            aria-label={t(lang, 'addToCompare')}
            className={`btn-ghost !px-2.5 !py-2 !text-[11px] ${inCompare ? '!border-indigo-300 !text-indigo-600 dark:!text-indigo-300' : ''}`}
          >
            <GitCompareArrows size={13} />
          </button>
        )}
      </div>
      <p className="mt-2 text-[10px] text-muted">{t(lang, 'lastVerified')}: {scheme.last_verified_at} · {t(lang, 'sampleData')}</p>
    </motion.article>
  );
}
