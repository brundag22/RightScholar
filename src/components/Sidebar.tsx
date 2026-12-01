import { BookOpenText, ClipboardList, Compass, HelpCircle, Landmark, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { STRINGS } from '../i18n/translations';
import type { Lang } from '../types';

interface Props {
  lang: Lang;
  checklistCount: number;
  mobileOpen: boolean;
  onClose: () => void;
}

const items = [
  { to: '/', key: 'navDiscover' as const, Icon: Compass, end: true },
  { to: '/schemes', key: 'navSchemes' as const, Icon: Landmark, end: false },
  { to: '/checklist', key: 'navChecklist' as const, Icon: ClipboardList, end: false },
  { to: '/helpdesk', key: 'navHelpdesk' as const, Icon: HelpCircle, end: false },
];

function NavItems({ lang, checklistCount, onNavigate }: { lang: Lang; checklistCount: number; onNavigate?: () => void }) {
  const s = STRINGS[lang];
  return (
    <nav className="space-y-1" aria-label="Primary">
      {items.map(({ to, key, Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-emerald-500/12 text-emerald-700 ring-1 ring-emerald-400/40 dark:text-emerald-300'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100'
            }`
          }
        >
          <Icon size={17} className="shrink-0" />
          <span className="flex-1">{s[key]}</span>
          {key === 'navChecklist' && checklistCount > 0 && (
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-white/10 dark:text-slate-200">
              {checklistCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export function Sidebar({ lang, checklistCount, mobileOpen, onClose }: Props) {
  const s = STRINGS[lang];
  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-l border-slate-200 bg-white/60 px-4 py-6 backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.02] lg:flex">
        <div className="mb-8 flex items-center gap-2 px-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <BookOpenText size={17} />
          </span>
          <span className="font-sans text-sm font-bold text-main">RightScholar</span>
        </div>
        <p className="field-label px-3">{s.navigation}</p>
        <NavItems lang={lang} checklistCount={checklistCount} />
        <div className="mt-auto border-t border-slate-200 px-3 pt-4 text-[11px] leading-relaxed text-muted dark:border-white/10">
          {s.sidebarNote}
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={onClose}>
          <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" />
          <aside
            className="absolute right-0 top-0 h-full w-72 max-w-[85vw] border-l border-slate-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-obsidian"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <span className="font-sans text-sm font-bold text-main">RightScholar</span>
              <button type="button" onClick={onClose} className="btn-ghost !px-2" aria-label={s.close}>
                <X size={17} />
              </button>
            </div>
            <NavItems lang={lang} checklistCount={checklistCount} onNavigate={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}
