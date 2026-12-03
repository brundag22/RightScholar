import {
  Bell,
  BookOpenCheck,
  ClipboardList,
  Compass,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Scale,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/ui';

interface NavItem {
  to: string;
  labelKey: string;
  Icon: LucideIcon;
}

const PRIMARY: NavItem[] = [
  { to: '/discover', labelKey: 'navDiscover', Icon: Compass },
  { to: '/schemes', labelKey: 'navSchemes', Icon: GraduationCap },
  { to: '/eligibility', labelKey: 'navEligibility', Icon: BookOpenCheck },
  { to: '/documents', labelKey: 'navDocuments', Icon: FileText },
];

const SECONDARY: NavItem[] = [
  { to: '/dashboard', labelKey: 'navDashboard', Icon: LayoutDashboard },
  { to: '/applications', labelKey: 'navApplications', Icon: ClipboardList },
  { to: '/assistant', labelKey: 'navAssistant', Icon: Sparkles },
  { to: '/helpdesk', labelKey: 'navHelpdesk', Icon: BookOpenCheck },
];

export function Navbar() {
  const { lang, setLang, isDark, toggleTheme, user, signOut, notifications, mode } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const navigate = useNavigate();
  const unread = notifications.filter((item) => !item.read).length;
  const s = (key: string) => t(lang, key);

  useEffect(() => { setMenuOpen(false); setAccountOpen(false); }, [user?.id]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold transition ${
      isActive ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200' : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
    }`;

  return (
    <header className="glass-nav no-print">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="RightScholar home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-navy-900 text-white shadow-lg shadow-indigo-600/25">
            <GraduationCap size={19} />
          </span>
          <span className="font-sans text-lg font-extrabold tracking-tight text-main">
            Right<span className="text-indigo-600 dark:text-indigo-400">Scholar</span>
            <span className="ml-1.5 rounded-md bg-indigo-50 px-1.5 py-0.5 align-middle text-[10px] font-bold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">2.0</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-0.5 xl:flex" aria-label="Primary navigation">
          {PRIMARY.map(({ to, labelKey, Icon }) => (
            <NavLink key={to} to={to} className={linkClass}><Icon size={15} />{s(labelKey)}</NavLink>
          ))}
          {SECONDARY.map(({ to, labelKey, Icon }) => (
            <NavLink key={to} to={to} className={linkClass}><Icon size={15} />{s(labelKey)}</NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center rounded-xl border border-slate-200 bg-white p-0.5 text-[11px] font-bold sm:flex dark:border-white/10 dark:bg-white/[0.04]">
            <button type="button" onClick={() => setLang('en')} aria-pressed={lang === 'en'} className={`rounded-lg px-2.5 py-1.5 ${lang === 'en' ? 'bg-indigo-600 text-white' : 'text-muted hover:text-main'}`}>EN</button>
            <button type="button" onClick={() => setLang('kn')} aria-pressed={lang === 'kn'} className={`rounded-lg px-2.5 py-1.5 font-kannada ${lang === 'kn' ? 'bg-indigo-600 text-white' : 'text-muted hover:text-main'}`}>ಕನ್ನಡ</button>
          </div>

          <button type="button" onClick={toggleTheme} className="btn-ghost !px-2.5" title={s('theme')} aria-label={s('theme')}>
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <button type="button" onClick={() => navigate('/notifications')} className="btn-ghost relative !px-2.5" aria-label={`${s('navNotifications')}${unread ? ` (${unread})` : ''}`}>
            <Bell size={16} />
            {unread > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">{unread}</span>}
          </button>

          {user ? (
            <div className="relative">
              <button type="button" onClick={() => setAccountOpen((value) => !value)} className="btn-ghost !px-2.5" aria-expanded={accountOpen} aria-label={s('account')}>
                <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white ${user.role === 'admin' ? 'bg-navy-800' : 'bg-indigo-600'}`}>
                  {(user.name || user.email).slice(0, 1).toUpperCase()}
                </span>
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-11 z-50 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-white/10 dark:bg-navy-900">
                  <p className="truncate px-3 py-2 text-xs font-semibold text-main">{user.name}</p>
                  <p className="truncate px-3 pb-2 text-[10px] text-muted">{user.email} · {user.role}</p>
                  <button type="button" onClick={() => { navigate('/dashboard'); setAccountOpen(false); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-muted hover:bg-slate-100 dark:hover:bg-white/5"><LayoutDashboard size={14} />{s('navDashboard')}</button>
                  {user.role === 'admin' && (
                    <button type="button" onClick={() => { navigate('/admin'); setAccountOpen(false); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-muted hover:bg-slate-100 dark:hover:bg-white/5"><ShieldCheck size={14} />{s('navAdmin')}</button>
                  )}
                  <button type="button" onClick={() => { void signOut(); setAccountOpen(false); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"><LogOut size={14} />{s('signOut')}</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn-primary hidden !px-3 !py-2 !text-xs sm:inline-flex"><LogIn size={14} />{s('navLogin')}</Link>
          )}

          <button type="button" onClick={() => setMenuOpen(true)} className="btn-ghost !px-2.5 xl:hidden" aria-label={s('navigation')}>
            <Menu size={17} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-[60] xl:hidden" onClick={() => setMenuOpen(false)}>
          <div className="absolute inset-0 bg-navy-950/50 backdrop-blur-sm" />
          <aside className="absolute right-0 top-0 h-full w-80 max-w-[88vw] overflow-y-auto border-l border-slate-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-navy-950" onClick={(event) => event.stopPropagation()}>
            <div className="mb-6 flex items-center justify-between">
              <span className="font-sans text-sm font-extrabold text-main">RightScholar 2.0</span>
              <button type="button" onClick={() => setMenuOpen(false)} className="btn-ghost !px-2" aria-label={s('close')}><X size={16} /></button>
            </div>
            <p className="field-label">{s('navigation')}</p>
            <nav className="space-y-1">
              <NavLink to="/" end className={linkClass} onClick={() => setMenuOpen(false)}><Compass size={16} />{s('navHome')}</NavLink>
              {[...PRIMARY, ...SECONDARY].map(({ to, labelKey, Icon }) => (
                <NavLink key={to} to={to} className={linkClass} onClick={() => setMenuOpen(false)}><Icon size={16} />{s(labelKey)}</NavLink>
              ))}
              <NavLink to="/compare" className={linkClass} onClick={() => setMenuOpen(false)}><Scale size={16} />{s('compare')}</NavLink>
              <NavLink to="/notifications" className={linkClass} onClick={() => setMenuOpen(false)}><Bell size={16} />{s('navNotifications')}</NavLink>
              {user?.role === 'admin' && <NavLink to="/admin" className={linkClass} onClick={() => setMenuOpen(false)}><ShieldCheck size={16} />{s('navAdmin')}</NavLink>}
            </nav>
            <div className="mt-6 flex gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
              <button type="button" onClick={() => setLang('en')} className={`btn-ghost flex-1 !text-xs ${lang === 'en' ? '!border-indigo-400 !text-indigo-600' : ''}`}>English</button>
              <button type="button" onClick={() => setLang('kn')} className={`btn-ghost flex-1 !text-xs font-kannada ${lang === 'kn' ? '!border-indigo-400 !text-indigo-600' : ''}`}>ಕನ್ನಡ</button>
            </div>
            <p className="mt-4 flex items-center gap-2 text-[10px] text-muted"><UserRound size={12} />{s(mode === 'cloud' ? 'cloudMode' : 'demoMode')}</p>
          </aside>
        </div>
      )}
    </header>
  );
}
