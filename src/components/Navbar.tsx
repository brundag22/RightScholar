import { GraduationCap, Menu, Moon, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { STRINGS } from '../i18n/translations';
import type { Lang } from '../types';

interface Props {
  lang: Lang;
  onLang: (lang: Lang) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenMenu: () => void;
}

export function Navbar({ lang, onLang, isDark, onToggleTheme, onOpenMenu }: Props) {
  const s = STRINGS[lang];
  return (
    <header className="glass-nav sticky top-0 z-30">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5" aria-label="RightScholar home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <GraduationCap size={19} />
          </span>
          <span className="font-sans text-lg font-bold tracking-tight text-main">
            Right<span className="text-emerald-600 dark:text-emerald-400">Scholar</span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-slate-200 bg-white/70 p-0.5 text-[11px] font-bold dark:border-white/10 dark:bg-white/[0.04]">
            <button type="button" onClick={() => onLang('en')} className={`rounded-lg px-2.5 py-1.5 transition ${lang === 'en' ? 'bg-emerald-600 text-white' : 'text-muted hover:text-main'}`}>EN</button>
            <button type="button" onClick={() => onLang('kn')} className={`rounded-lg px-2.5 py-1.5 font-kannada transition ${lang === 'kn' ? 'bg-emerald-600 text-white' : 'text-muted hover:text-main'}`}>ಕನ್ನಡ</button>
          </div>
          <button type="button" onClick={onToggleTheme} className="btn-ghost !px-2.5" title={s.theme} aria-label={s.theme}>
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button type="button" onClick={onOpenMenu} className="btn-ghost !px-2.5 lg:hidden" aria-label={s.navigation}>
            <Menu size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
