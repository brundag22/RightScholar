import { ExternalLink, GraduationCap, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/ui';
import { SampleNote } from './ui';

export function Footer() {
  const { lang } = useApp();
  const s = (key: string) => t(lang, key);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white/70 no-print dark:border-white/10 dark:bg-white/[0.02]">
      <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-navy-900 text-white"><GraduationCap size={18} /></span>
              <span className="font-sans text-base font-extrabold text-main">Right<span className="text-indigo-600 dark:text-indigo-400">Scholar</span> 2.0</span>
            </div>
            <p className="mt-4 max-w-md text-xs leading-relaxed text-muted">{s('footerAboutText')}</p>
            <SampleNote lang={lang} className="mt-4 max-w-xl" />
          </div>

          <div>
            <h2 className="field-label">{s('footerExplore')}</h2>
            <ul className="space-y-2 text-xs text-muted">
              {[
                ['/', 'navHome'], ['/discover', 'navDiscover'], ['/schemes', 'navSchemes'],
                ['/eligibility', 'navEligibility'], ['/dashboard', 'navDashboard'], ['/applications', 'navApplications'],
              ].map(([to, key]) => (
                <li key={to}><Link className="transition hover:text-indigo-600 dark:hover:text-indigo-300" to={to}>{s(key)}</Link></li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="field-label">{s('footerResources')}</h2>
            <ul className="space-y-2 text-xs text-muted">
              {[
                ['/documents', 'navDocuments'], ['/assistant', 'navAssistant'], ['/helpdesk', 'navHelpdesk'],
                ['/notifications', 'navNotifications'], ['/compare', 'compare'], ['/login', 'navLogin'],
              ].map(([to, key]) => (
                <li key={to}><Link className="transition hover:text-indigo-600 dark:hover:text-indigo-300" to={to}>{s(key)}</Link></li>
              ))}
              <li>
                <a href="https://scholarships.gov.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 transition hover:text-indigo-600 dark:hover:text-indigo-300">
                  National Scholarship Portal <ExternalLink size={10} />
                </a>
              </li>
              <li>
                <a href="https://ssp.postmatric.karnataka.gov.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 transition hover:text-indigo-600 dark:hover:text-indigo-300">
                  Karnataka SSP <ExternalLink size={10} />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-slate-200 pt-5 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
          <p className="flex items-center gap-2"><ShieldCheck size={13} className="text-indigo-500" />{s('footerDisclaimer')} · {s('footerPrivacy')}</p>
          <p>© {year} RightScholar · {s('madeInIndia')}</p>
        </div>
      </div>
    </footer>
  );
}
