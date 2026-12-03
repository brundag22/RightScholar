import { ExternalLink, X } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { formatINR, schemeJurisdiction } from '../data/helpers';
import { DOCUMENTS } from '../data/schemes';
import { daysUntil, deadlineStatus } from '../engine/matcher';
import { t } from '../i18n/ui';
import type { Lang, Scheme } from '../types';
import { Badge, EmptyState, PageHeader, SampleNote } from './ui';

const nameOf = (scheme: Scheme, lang: Lang): string => (lang === 'kn' ? scheme.name_kn : scheme.name);

function StatusBadge({ scheme, lang }: { scheme: Scheme; lang: Lang }) {
  const status = deadlineStatus(scheme.deadline);
  const days = daysUntil(scheme.deadline);
  const text = status === 'OPEN'
    ? t(lang, 'open')
    : status === 'CLOSING SOON'
      ? `${t(lang, 'closingSoonPill')}${days >= 0 ? ` · ${days}d` : ''}`
      : t(lang, 'closed');
  const tone = status === 'OPEN' ? 'emerald' : status === 'CLOSING SOON' ? 'amber' : 'slate';
  return <Badge tone={tone}>{text}</Badge>;
}

export function Compare() {
  const { lang, getScheme, isVerified } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const ids = useMemo(() => Array.from(new Set(
    (searchParams.get('ids') ?? '').split(',').map((item) => item.trim()).filter(Boolean),
  )), [searchParams]);
  const schemes = useMemo(() => ids
    .map((id) => getScheme(id))
    .filter((scheme): scheme is Scheme => Boolean(scheme)), [ids, getScheme]);

  const removeScheme = (id: string) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      const remaining = ids.filter((item) => item !== id);
      if (remaining.length > 0) next.set('ids', remaining.join(','));
      else next.delete('ids');
      return next;
    });
  };

  const rows: Array<{ key: string; label: string; render: (scheme: Scheme) => ReactNode }> = [
    {
      key: 'provider',
      label: t(lang, 'provider'),
      render: (scheme) => <>{scheme.provider}</>,
    },
    {
      key: 'jurisdiction',
      label: t(lang, 'state'),
      render: (scheme) => <>{schemeJurisdiction(scheme) === 'Karnataka' ? t(lang, 'karnataka') : t(lang, 'allIndia')}</>,
    },
    {
      key: 'benefit',
      label: t(lang, 'compareBenefit'),
      render: (scheme) => (
        <div>
          <span className="font-extrabold text-indigo-700 dark:text-indigo-300">{formatINR(scheme.benefit_amount)}</span>
          <span className="mt-0.5 block text-xs text-muted">{scheme.benefitLabel[lang]}</span>
        </div>
      ),
    },
    {
      key: 'deadline',
      label: t(lang, 'deadline'),
      render: (scheme) => (
        <div className="flex flex-wrap items-center gap-2">
          <span>{scheme.deadline}</span>
          <StatusBadge scheme={scheme} lang={lang} />
        </div>
      ),
    },
    {
      key: 'lastVerified',
      label: t(lang, 'lastVerified'),
      render: (scheme) => (
        <div className="flex flex-wrap items-center gap-2">
          <span>{scheme.last_verified_at}</span>
          {isVerified(scheme.id) && <Badge tone="emerald">{t(lang, 'verified')}</Badge>}
        </div>
      ),
    },
    {
      key: 'source',
      label: t(lang, 'officialSource'),
      render: (scheme) => (
        <div>
          <a
            href={scheme.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
          >
            {t(lang, 'officialSource')}
            <ExternalLink size={12} aria-hidden="true" />
          </a>
          <span className="mt-0.5 block break-words text-xs text-muted">{scheme.portal_name}</span>
        </div>
      ),
    },
    {
      key: 'rules',
      label: t(lang, 'compareRules'),
      render: (scheme) => scheme.rules.length > 0 ? (
        <ul className="space-y-1.5">
          {scheme.rules.map((rule) => (
            <li key={rule.id} className="flex gap-1.5 leading-relaxed">
              <span aria-hidden="true" className="text-indigo-500">•</span>
              <span>{rule.label[lang]}</span>
            </li>
          ))}
        </ul>
      ) : t(lang, 'notAvailable'),
    },
    {
      key: 'documents',
      label: t(lang, 'compareDocuments'),
      render: (scheme) => scheme.required_document_ids.length > 0 ? (
        <ul className="space-y-1.5">
          {scheme.required_document_ids.map((docId) => (
            <li key={docId} className="flex gap-1.5 leading-relaxed">
              <span aria-hidden="true" className="text-indigo-500">•</span>
              <span>{DOCUMENTS[docId]?.name[lang] ?? docId}</span>
            </li>
          ))}
        </ul>
      ) : t(lang, 'notAvailable'),
    },
    {
      key: 'renewal',
      label: t(lang, 'renewal'),
      render: (scheme) => <span className="leading-relaxed">{scheme.renewal_rules || t(lang, 'notAvailable')}</span>,
    },
    {
      key: 'steps',
      label: t(lang, 'steps'),
      render: (scheme) => <span className="font-bold">{scheme.application_steps.length}</span>,
    },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title={t(lang, 'compareTitle')}
        subtitle={t(lang, 'compareEmpty')}
        action={<Link to="/schemes" className="btn-ghost !text-xs">{t(lang, 'viewAll')}</Link>}
      />

      {schemes.length === 0 ? (
        <EmptyState
          lang={lang}
          title={t(lang, 'compareTitle')}
          description={t(lang, 'compareEmpty')}
          action={<Link to="/schemes" className="btn-primary">{t(lang, 'navSchemes')}</Link>}
        />
      ) : (
        <>
          <div className="glass-card hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">{t(lang, 'compareTitle')}</caption>
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10">
                  <th scope="col" className="sticky left-0 z-10 w-48 bg-white p-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:bg-navy-900 dark:text-slate-400">
                    <span className="sr-only">{t(lang, 'schemeName')}</span>
                  </th>
                  {schemes.map((scheme) => (
                    <th key={scheme.id} scope="col" className="min-w-[230px] p-4 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/schemes/${scheme.id}`}
                          className={`text-sm font-bold text-main hover:text-indigo-600 dark:hover:text-indigo-300 ${lang === 'kn' ? 'font-kannada' : ''}`}
                        >
                          {nameOf(scheme, lang)}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeScheme(scheme.id)}
                          aria-label={`${t(lang, 'remove')} ${nameOf(scheme, lang)}`}
                          title={t(lang, 'remove')}
                          className="btn-ghost !px-2 !py-1"
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      </div>
                      {isVerified(scheme.id) && <Badge tone="emerald" className="mt-2">{t(lang, 'verified')}</Badge>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key} className="border-b border-slate-100 last:border-0 dark:border-white/5">
                    <th scope="row" className="sticky left-0 z-10 w-48 bg-white p-4 align-top text-xs font-bold uppercase tracking-wider text-slate-500 dark:bg-navy-900 dark:text-slate-400">
                      {row.label}
                    </th>
                    {schemes.map((scheme) => (
                      <td key={scheme.id} className="min-w-[230px] p-4 align-top text-main">{row.render(scheme)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-4 md:hidden">
            {schemes.map((scheme) => (
              <article key={scheme.id} className="glass-card p-5">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className={`text-base font-bold text-main ${lang === 'kn' ? 'font-kannada' : ''}`}>
                      <Link to={`/schemes/${scheme.id}`} className="hover:text-indigo-600 dark:hover:text-indigo-300">
                        {nameOf(scheme, lang)}
                      </Link>
                    </h2>
                    {isVerified(scheme.id) && <Badge tone="emerald" className="mt-2">{t(lang, 'verified')}</Badge>}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeScheme(scheme.id)}
                    aria-label={`${t(lang, 'remove')} ${nameOf(scheme, lang)}`}
                    className="btn-ghost !px-2 !py-1"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
                <dl className="divide-y divide-slate-100 dark:divide-white/5">
                  {rows.map((row) => (
                    <div key={row.key} className="grid grid-cols-[7rem_1fr] gap-3 py-3">
                      <dt className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{row.label}</dt>
                      <dd className="min-w-0 text-main">{row.render(scheme)}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </>
      )}

      <SampleNote lang={lang} className="mt-6" />
    </section>
  );
}
