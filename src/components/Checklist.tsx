import { Check, ClipboardList, Printer } from 'lucide-react';
import { motion } from 'framer-motion';
import { STRINGS } from '../i18n/translations';
import { checklistProgress, type DocGroup } from '../engine/checklist';
import type { Lang } from '../types';

interface Props {
  lang: Lang;
  groups: DocGroup[];
  checks: Record<string, boolean>;
  onCheck: (id: string, value: boolean) => void;
  selectedCount: number;
}

export function Checklist({ lang, groups, checks, onCheck, selectedCount }: Props) {
  const s = STRINGS[lang];
  const progress = checklistProgress(groups, checks);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="section-title">{s.checklistTitle}</h1>
          <p className="mt-1 text-sm text-muted">{s.checklistSubtitle}</p>
        </div>
        <button type="button" onClick={() => window.print()} className="btn-ghost no-print">
          <Printer size={15} /> {s.print}
        </button>
      </div>

      <div className="glass-card mb-6 p-5">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold">
          <span className="text-muted">{s.readiness}</span>
          <span className="text-emerald-600 dark:text-emerald-300">{progress.done} / {progress.total}</span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
          <motion.div
            className="h-full rounded-full bg-emerald-500"
            initial={false}
            animate={{ width: `${progress.percent}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
        <p className="mt-2 text-[11px] text-muted">
          {lang === 'kn' ? `${selectedCount} ಯೋಜನೆಗಳಿಂದ ಸಂಗ್ರಹಿಸಲಾಗಿದೆ` : `Deduplicated from ${selectedCount} saved schemes`}
        </p>
      </div>

      {groups.length === 0 ? (
        <div className="glass-card p-10 text-center text-sm text-muted">{s.noSchemesSelected}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {groups.map((group) => (
            <div key={group.office} className="glass-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-main">
                <ClipboardList size={15} className="text-emerald-600" />
                {group.office}
                <span className="pill ml-auto">{group.documents.length}</span>
              </h2>
              <ul className="space-y-2">
                {group.documents.map((doc) => {
                  const done = Boolean(checks[doc.id]);
                  return (
                    <li key={doc.id}>
                      <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${done ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-400/30 dark:bg-emerald-400/[0.07]' : 'border-slate-200 dark:border-white/10'}`}>
                        <input type="checkbox" checked={done} onChange={(event) => onCheck(doc.id, event.target.checked)} className="no-print mt-0.5 h-4 w-4 accent-emerald-600" />
                        <span className="min-w-0">
                          <span className={`block font-medium ${done ? 'text-emerald-700 line-through dark:text-emerald-300' : 'text-main'}`}>{doc.name[lang]}</span>
                          {doc.note && <span className="mt-0.5 block text-[11px] text-muted">{doc.note[lang]}</span>}
                        </span>
                        {done && <Check size={15} className="ml-auto shrink-0 text-emerald-600" />}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
