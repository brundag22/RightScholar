import { AlertTriangle, ArrowUpRight, BadgeCheck, CalendarDays, ClipboardCheck, ExternalLink, FileText, Landmark, RefreshCw, Send } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { answerFollowUp } from '../ai/knowledgeBase';
import { DOCUMENTS } from '../data/schemes';
import { STRINGS } from '../i18n/translations';
import { deadlineStatus, matchScheme } from '../engine/matcher';
import type { Lang, Scheme, UserProfile } from '../types';

interface Props {
  lang: Lang;
  schemes: Scheme[];
  profile: UserProfile;
  selectedIds: string[];
  onToggle: (id: string) => void;
}

type Tab = 'overview' | 'eligibility' | 'documents' | 'renewal';

export function SchemeDetails({ lang, schemes, profile, selectedIds, onToggle }: Props) {
  const { id } = useParams();
  const s = STRINGS[lang];
  const [tab, setTab] = useState<Tab>('overview');
  const [question, setQuestion] = useState('');
  const [answers, setAnswers] = useState<Array<{ q: string; a: string }>>([]);

  const scheme = schemes.find((item) => item.id === id);
  if (!scheme) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="section-title">{s.schemeNotFound}</h1>
        <Link to="/schemes" className="btn-primary mt-6 inline-flex">{s.backToDirectory}</Link>
      </section>
    );
  }

  const domain = new URL(scheme.official_url).hostname;
  const status = deadlineStatus(scheme.deadline);
  const result = matchScheme(scheme, profile);
  const selected = selectedIds.includes(scheme.id);

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'overview', label: s.tabOverview },
    { key: 'eligibility', label: s.tabEligibility },
    { key: 'documents', label: s.tabDocuments },
    { key: 'renewal', label: s.tabRenewal },
  ];

  const ask = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const answer = answerFollowUp(clean, {
      profile,
      results: [result],
      schemes: [scheme],
    }, lang).text;
    setAnswers((previous) => [...previous, { q: clean, a: answer }]);
    setQuestion('');
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/schemes" className="mb-5 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-emerald-600">
        ← {s.backToDirectory}
      </Link>

      <header className="glass-card p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="pill"><Landmark size={12} />{scheme.provider}</span>
          <span className="pill">{s.yearLaunched}: {scheme.year_launched}</span>
          <span className={`pill ${status === 'OPEN' ? '!text-emerald-700 dark:!text-emerald-300' : ''}`}>
            <CalendarDays size={12} />{status}
          </span>
          <span className="pill">{s.lastVerified}: {scheme.last_verified_at}</span>
        </div>
        <h1 className={`mt-4 font-sans text-2xl font-extrabold text-main sm:text-3xl ${lang === 'kn' ? 'font-kannada' : ''}`}>
          {lang === 'kn' ? scheme.name_kn : scheme.name}
        </h1>
        <p className={`mt-1 text-base font-medium text-muted ${lang === 'kn' ? 'font-kannada' : ''}`}>
          {lang === 'kn' ? scheme.name : scheme.name_kn}
        </p>
        <p className="mt-4 flex items-start gap-2 text-sm text-muted">
          <Landmark size={15} className="mt-0.5 shrink-0" />
          {scheme.ministry_or_department}
        </p>
        <p className="mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">{scheme.benefit_summary}</p>
      </header>

      <div className="mt-5 rounded-2xl border border-emerald-300/70 bg-emerald-50 p-5 dark:border-emerald-400/30 dark:bg-emerald-400/[0.07]">
        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
          {s.officialPortal}
        </p>
        <p className="mt-1 break-all font-sans text-lg font-bold text-emerald-900 dark:text-emerald-100 sm:text-2xl">
          {domain}
        </p>
        <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-200/70">{s.verifiedLinkNote}</p>
        <a href={scheme.official_url} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4">
          {s.applyOfficial}
          <ExternalLink size={16} />
        </a>
      </div>

      <div className="mt-6 flex flex-wrap gap-1 border-b border-slate-200 dark:border-white/10">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`relative px-4 py-3 text-sm font-semibold transition ${
              tab === item.key ? 'text-emerald-600 dark:text-emerald-300' : 'text-muted hover:text-main'
            }`}
          >
            {item.label}
            {tab === item.key && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-emerald-500" />}
          </button>
        ))}
      </div>

      <div className="glass-card mt-5 p-6">
        {tab === 'overview' && (
          <div className="space-y-5 text-sm leading-relaxed text-muted">
            <div>
              <h2 className="field-label">{s.portalName}</h2>
              <p className="font-medium text-main">{scheme.portal_name}</p>
            </div>
            <p>{scheme.portal_overview}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <p className="field-label">{s.benefitBreakdown}</p>
                <p className="font-semibold text-main">{scheme.benefit_summary}</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                <p className="field-label">{s.deadline}</p>
                <p className="font-semibold text-main">{scheme.deadline} · {status}</p>
              </div>
            </div>
          </div>
        )}

        {tab === 'eligibility' && (
          <div>
            <h2 className="field-label">{s.eligibilityRules}</h2>
            <ul className="space-y-2">
              {scheme.rules.map((rule) => (
                <li key={rule.id} className="flex items-start gap-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-white/10">
                  <BadgeCheck size={15} className="mt-0.5 shrink-0 text-emerald-500" />
                  <div>
                    <p className="text-main">{rule.label[lang]}</p>
                    {rule.hint && <p className="mt-1 text-xs text-muted">{rule.hint[lang]}</p>}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted">
              {result.eligible ? s.currentlyEligible : s.currentlyNearMiss}
            </p>
          </div>
        )}

        {tab === 'documents' && (
          <div>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="field-label !mb-0">{s.requiredDocuments}</h2>
              <button
                type="button"
                onClick={() => onToggle(scheme.id)}
                className={selected ? 'btn-ghost' : 'btn-primary'}
              >
                <ClipboardCheck size={15} />
                {selected ? s.added : s.addToChecklist}
              </button>
            </div>
            <div className="mb-6 flex flex-wrap gap-2">
              {scheme.required_document_ids.map((docId) => (
                <span key={docId} className="pill">
                  <FileText size={12} className="text-indigo-500" />
                  {DOCUMENTS[docId]?.name[lang] ?? docId}
                </span>
              ))}
            </div>
            <h2 className="field-label">{s.applicationSteps}</h2>
            <ol className="space-y-3">
              {scheme.application_steps.map((step, index) => (
                <li key={step.en} className="flex gap-3 text-sm text-muted">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                    {index + 1}
                  </span>
                  {step[lang]}
                </li>
              ))}
            </ol>
          </div>
        )}

        {tab === 'renewal' && (
          <div className="space-y-6">
            <div>
              <h2 className="field-label"><RefreshCw size={13} className="inline" /> {s.renewalRules}</h2>
              <p className="text-sm leading-relaxed text-muted">{scheme.renewal_rules}</p>
            </div>
            <div>
              <h2 className="field-label"><AlertTriangle size={13} className="inline" /> {s.rejectionReasons}</h2>
              <ul className="space-y-2">
                {scheme.common_rejection_reasons.map((reason) => (
                  <li key={reason} className="flex gap-2 text-sm text-muted">
                    <span className="text-amber-500">•</span>{reason}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      <div className="glass-card mt-6 p-6">
        <h2 className="section-title !text-lg">{s.askAboutScheme}</h2>
        <p className="mt-1 text-xs text-muted">{s.askAboutSchemeHint}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {[s.sampleQuestion1, s.sampleQuestion2, s.sampleQuestion3].map((sample) => (
            <button key={sample} type="button" onClick={() => ask(sample)} className="chip !text-[11px]">{sample}</button>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') ask(question); }}
            placeholder={s.askPlaceholder}
            className="input-base"
            aria-label={s.askAboutScheme}
          />
          <button type="button" onClick={() => ask(question)} className="btn-primary !px-3" aria-label={s.send}>
            <Send size={16} />
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {answers.map((answer, index) => (
            <div key={`${answer.q}-${index}`} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-white/10">
              <p className="font-semibold text-main">{answer.q}</p>
              <p className="mt-1 leading-relaxed text-muted">{answer.a}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 flex items-center gap-1 text-[11px] text-muted">
          <ArrowUpRight size={12} /> {s.structuredAnswerNote}
        </p>
      </div>
    </section>
  );
}
