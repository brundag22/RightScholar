import { STRINGS } from '../i18n/translations';
import type { Lang } from '../types';

export function Footer({ lang }: { lang: Lang }) {
  const s = STRINGS[lang];
  return (
    <footer className="mt-12 border-t border-slate-200 py-7 text-xs text-muted dark:border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <p>{s.footerVerified}</p>
        <p>{s.attribution}</p>
      </div>
    </footer>
  );
}
