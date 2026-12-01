import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { STRINGS } from '../i18n/translations';
import type { Lang } from '../types';

export function Footer({ lang }: { lang: Lang }) {
  const s = STRINGS[lang];
  return (
    <footer className="mt-16 border-t border-slate-200/80 py-8 dark:border-white/10">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <ShieldCheck size={15} className="text-emerald-500" />
            {s.footerVerified}
          </div>
          <p className="text-xs text-muted">{s.attribution}</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300/50 bg-emerald-50/60 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/[0.06] dark:text-emerald-300">
          <LockKeyhole size={15} />
          {s.privacy}
        </div>
      </div>
    </footer>
  );
}
