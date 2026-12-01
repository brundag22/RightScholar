import { ClipboardList, GraduationCap, Moon, ShieldCheck, Sun } from 'lucide-react';
import { STRINGS } from '../i18n/translations';
import type { Lang } from '../types';

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  checklistCount: number;
  onOpenChecklist: () => void;
}

export function Navbar({ lang, onLang, isDark, onToggleTheme, checklistCount, onOpenChecklist }: Props) {
  const s = STRINGS[lang];

  return (
    <header className="glass-nav sticky top-0 z-40">
      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <a href="#top" className="flex shrink-0 items-center gap-2.5" aria-label="RightScholar home">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-indigo-500 text-white shadow-lg shadow-emerald-500/25">
            <GraduationCap size={20} strokeWidth={2.2} />
          </span>
          <span className="font-sans text-lg font-extrabold tracking-tight text-main">
            Right<span className="text-emerald-500">Scholar</span>
          </span>
        </a>

        <div className="ml-4 hidden items-center gap-1 md:flex">
          <a href="#discover" className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-white/50 hover:text-main dark:hover:bg-white/5">
            {s.navDiscover}
          </a>
          <a href="#results" className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-white/50 hover:text-main dark:hover:bg-white/5">
            {s.navSchemes}
          </a>
          <a href="#checklist" className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-white/50 hover:text-main dark:hover:bg-white/5">
            {s.navChecklist}
          </a>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <span className="pill hidden lg:inline-flex">
            <ShieldCheck size={13} className="text-emerald-500" />
            {s.verifiedSchemes}
          </span>

          <div className="flex items-center rounded-xl border border-slate-200 bg-white/70 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-white/[0.04]">
            <button
              type="button"
              onClick={() => onLang('en')}
              className={`rounded-lg px-2 py-1.5 transition ${lang === 'en' ? 'bg-emerald-500 text-white shadow' : 'text-muted hover:text-main'}`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLang('kn')}
              className={`rounded-lg px-2 py-1.5 font-kannada transition ${lang === 'kn' ? 'bg-emerald-500 text-white shadow' : 'text-muted hover:text-main'}`}
            >
              ಕನ್ನಡ
            </button>
          </div>

          <button type="button" onClick={onToggleTheme} className="btn-ghost !px-2.5" title={s.theme} aria-label={s.theme}>
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button type="button" onClick={onOpenChecklist} className="btn-primary relative !px-3 sm:!px-4">
            <ClipboardList size={16} />
            <span className="hidden sm:inline">{s.checklist}</span>
            {checklistCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-obsidian">
                {checklistCount}
              </span>
            )}
          </button>
        </div>
      </nav>
    </header>
  );
}
