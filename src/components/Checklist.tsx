import { AnimatePresence, motion } from 'framer-motion';
import { Check, ClipboardList, Printer, X } from 'lucide-react';
import type { Lang } from '../types';
import { STRINGS } from '../i18n/translations';
import { checklistProgress, type DocGroup } from '../engine/checklist';

interface Props {
  lang: Lang;
  groups: DocGroup[];
  checks: Record<string, boolean>;
  onCheck: (id: string, value: boolean) => void;
  open: boolean;
  onClose: () => void;
  selectedCount: number;
}

function ChecklistBody({ lang, groups, checks, onCheck, selectedCount }: Omit<Props, 'open' | 'onClose'>) {
  const s = STRINGS[lang];
  const progress = checklistProgress(groups, checks);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="section-title">{s.checklistTitle}</h2>
          <p className="mt-1 text-xs text-muted">{s.checklistSubtitle}</p>
        </div>
        <button type="button" onClick={() => window.print()} className="btn-ghost no-print">
          <Printer size={15} />
          {s.print}
        </button>
      </div>

      <div className="glass-card mb-5 p-4">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold">
          <span className="text-muted">{s.readiness}</span>
          <span className="text-emerald-600 dark:text-emerald-300">
            {progress.done} / {progress.total}
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-indigo-500"
            initial={false}
            animate={{ width: `${progress.percent}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
        <p className="mt-2 text-[11px] text-muted">
          {lang === 'kn' ? `${selectedCount} ಯೋಜನೆಗಳಿಂದ ದಾಖಲೆಗಳು` : `Merged from ${selectedCount} saved schemes`}
        </p>
      </div>

      {groups.length === 0 ? (
        <div className="glass-card p-10 text-center text-sm text-muted">{s.noSchemesSelected}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {groups.map((group) => (
            <div key={group.office} className="glass-card p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-main">
                <ClipboardList size={15} className="text-indigo-500" />
                {group.office}
                <span className="pill ml-auto">{group.documents.length}</span>
              </h3>
              <ul className="space-y-2">
                {group.documents.map((doc) => {
                  const done = Boolean(checks[doc.id]);
                  return (
                    <li key={doc.id}>
                      <label
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                          done
                            ? 'border-emerald-300/70 bg-emerald-50/60 dark:border-emerald-400/25 dark:bg-emerald-400/[0.07]'
                            : 'border-slate-200/70 bg-white/50 hover:border-emerald-300 dark:border-white/10 dark:bg-white/[0.02]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={(event) => onCheck(doc.id, event.target.checked)}
                          className="no-print mt-0.5 h-4 w-4 shrink-0 accent-emerald-500"
                        />
                        <span className="min-w-0">
                          <span className={`block text-sm font-medium ${done ? 'text-emerald-800 line-through dark:text-emerald-300' : 'text-main'}`}>
                            {doc.name[lang]}
                          </span>
                          {doc.note && <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">{doc.note[lang]}</span>}
                        </span>
                        {done && <Check size={15} className="no-print ml-auto shrink-0 text-emerald-500" />}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function Checklist({ lang, groups, checks, onCheck, open, onClose, selectedCount }: Props) {
  const s = STRINGS[lang];

  return (
    <>
      <section id="checklist" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6 lg:px-8">
        <ChecklistBody
          lang={lang}
          groups={groups}
          checks={checks}
          onCheck={onCheck}
          selectedCount={selectedCount}
        />
      </section>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm"
            onClick={onClose}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(event) => event.stopPropagation()}
              className="absolute right-0 top-0 h-full w-full max-w-xl overflow-y-auto border-l border-slate-200 bg-[#F4F7FB] p-5 shadow-2xl dark:border-white/10 dark:bg-obsidian sm:p-7"
              role="dialog"
              aria-modal="true"
            >
              <button
                type="button"
                onClick={onClose}
                className="btn-ghost no-print mb-4 ml-auto flex"
                aria-label={s.close}
              >
                <X size={17} />
                {s.close}
              </button>
              <ChecklistBody
                lang={lang}
                groups={groups}
                checks={checks}
                onCheck={onCheck}
                selectedCount={selectedCount}
              />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
