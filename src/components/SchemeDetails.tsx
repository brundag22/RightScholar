import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  BellRing,
  Bookmark,
  CalendarDays,
  Check,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Landmark,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { answerQuestion, suggestedQuestions } from '../ai/scholarBot';
import { useApp } from '../context/AppContext';
import { formatINR, isOfficialDomain, schemeJurisdiction } from '../data/helpers';
import { DOCUMENTS } from '../data/schemes';
import { assess } from '../engine/eligibility';
import { deadlineStatus, daysUntil } from '../engine/matcher';
import { t } from '../i18n/ui';
import { STRINGS } from '../i18n/translations';
import type { ChatReply, EligibilityAssessment } from '../types';
import { Badge, Card, EmptyState, ProgressBar, SampleNote, Tabs } from './ui';

type Tab = 'overview' | 'eligibility' | 'documents' | 'renewal';

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function SchemeDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    ready,
    lang,
    profile,
    getScheme,
    isVerified,
    savedIds,
    toggleSave,
    applications,
    addApplication,
    addReminder,
    recordView,
  } = useApp();
  const s = STRINGS[lang];

  const [tab, setTab] = useState<Tab>('overview');
  const [question, setQuestion] = useState('');
  const [answers, setAnswers] = useState<Array<{ q: string; reply: ChatReply }>>([]);
  const [reminderFor, setReminderFor] = useState<string | null>(null);
  const recorded = useRef<string | null>(null);

  const scheme = getScheme(id ?? '');
  const assessment = useMemo<EligibilityAssessment | null>(
    () => (scheme ? assess(scheme, profile) : null),
    [scheme, profile],
  );

  // Record the view once per mounted scheme, after local state has hydrated.
  useEffect(() => {
    if (!ready || !id || recorded.current === id) return;
    recorded.current = id;
    recordView(id);
  }, [ready, id, recordView]);

  if (!scheme) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          lang={lang}
          title={s.schemeNotFound}
          description={
            lang === 'kn'
              ? 'ಈ ಯೋಜನೆ ಡೈರೆಕ್ಟರಿಯಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ. ಬಹುಶಃ ಅದನ್ನು ಆರ್ಕೈವ್ ಮಾಡಲಾಗಿದೆ.'
              : 'This scheme is not in the directory. It may have been archived or renamed.'
          }
          action={<Link to="/schemes" className="btn-primary">{s.backToDirectory}</Link>}
        />
      </section>
    );
  }

  const domain = hostOf(scheme.official_url);
  const status = deadlineStatus(scheme.deadline);
  const remaining = daysUntil(scheme.deadline);
  const saved = savedIds.includes(scheme.id);
  const alreadyTracked = applications.some((item) => item.schemeId === scheme.id);
  const verified = Boolean(id && isVerified(id));
  const official = isOfficialDomain(scheme.official_url);
  const reminderSet = reminderFor === scheme.id;

  const statusTone = status === 'OPEN' ? 'emerald' : status === 'CLOSED' ? 'rose' : 'amber';

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'overview', label: s.tabOverview },
    { key: 'eligibility', label: s.tabEligibility },
    { key: 'documents', label: s.tabDocuments },
    { key: 'renewal', label: s.tabRenewal },
  ];

  const suggested = [
    ...suggestedQuestions(lang),
    lang === 'kn'
      ? `${scheme.name_kn} ಗೆ ಯಾವ ದಾಖಲೆಗಳು ಬೇಕು?`
      : `Which documents are needed for ${scheme.name}?`,
    lang === 'kn'
      ? `${scheme.name_kn} ಅರ್ಜಿ ಗಡುವು ಯಾವುದು?`
      : `When is the application deadline for ${scheme.name}?`,
    lang === 'kn'
      ? `${scheme.name_kn} ಪ್ರಯೋಜನ ಎಷ್ಟು?`
      : `How much benefit does ${scheme.name} provide?`,
  ];

  const ask = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const reply = answerQuestion(clean, lang, [scheme], profile);
    setAnswers((previous) => [...previous, { q: clean, reply }]);
    setQuestion('');
  };

  const trackApplication = () => {
    // Returns null when already tracked — navigating either way is intentional.
    addApplication(scheme.id);
    navigate('/applications');
  };

  const setReminder = () => {
    addReminder(scheme.id, 7);
    setReminderFor(scheme.id);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <Link
        to="/schemes"
        className="mb-5 inline-flex items-center gap-1 text-xs font-semibold text-muted transition hover:text-indigo-600 dark:hover:text-indigo-300"
      >
        <span aria-hidden="true">←</span> {s.backToDirectory}
      </Link>

      <motion.header
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.04 }}
        className="glass-card p-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="indigo"><Landmark size={12} aria-hidden="true" />{scheme.provider}</Badge>
          <Badge>{t(lang, schemeJurisdiction(scheme) === 'Karnataka' ? 'karnataka' : 'allIndia')}</Badge>
          <Badge tone={statusTone}><CalendarDays size={12} aria-hidden="true" />{status}</Badge>
          <Badge>{t(lang, 'yearLaunched')}: {scheme.year_launched}</Badge>
          <Badge>{t(lang, 'lastVerified')}: {scheme.last_verified_at}</Badge>
          {verified && <Badge tone="emerald"><ShieldCheck size={12} aria-hidden="true" />{t(lang, 'verified')}</Badge>}
        </div>

        <h1 className={`mt-4 font-sans text-2xl font-extrabold text-main sm:text-3xl ${lang === 'kn' ? 'font-kannada' : ''}`}>
          {lang === 'kn' ? scheme.name_kn : scheme.name}
        </h1>
        <p className={`mt-1 text-base font-medium text-muted ${lang === 'kn' ? '' : 'font-kannada'}`}>
          {lang === 'kn' ? scheme.name : scheme.name_kn}
        </p>
        <p className="mt-4 flex items-start gap-2 text-sm text-muted">
          <Landmark size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          {scheme.ministry_or_department}
        </p>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-sans text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
            {formatINR(scheme.benefit_amount)}
          </span>
          <span className={`text-sm font-semibold text-emerald-700 dark:text-emerald-300 ${lang === 'kn' ? 'font-kannada' : ''}`}>
            {lang === 'kn' ? scheme.benefit_summary_kn : scheme.benefit_summary}
          </span>
        </div>
        <SampleNote lang={lang} className="mt-5" />
      </motion.header>

      <Card className="mt-5 border-emerald-200/80 bg-emerald-50/60 dark:border-emerald-400/25 dark:bg-emerald-400/[0.06]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              {t(lang, 'officialSource')}
            </p>
            <p className="mt-1 break-all font-sans text-lg font-bold text-emerald-900 dark:text-emerald-100 sm:text-xl">
              {domain}
            </p>
            <p className="mt-1 break-all font-mono text-[11px] text-emerald-800/80 dark:text-emerald-200/70">
              {scheme.official_url}
            </p>
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-emerald-800/80 dark:text-emerald-200/70">
              <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              {s.verifiedLinkNote}
            </p>
            {!official && (
              <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                {lang === 'kn'
                  ? 'ಈ ಡೊಮೈನ್ ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಡೊಮೈನ್ ಎಂದು ದೃಢೀಕರಿಸಲಾಗಿಲ್ಲ — ಅರ್ಜಿಯ ಮೊದಲು ಪರಿಶೀಲಿಸಿ.'
                  : 'This domain is not a confirmed government domain — check carefully before applying.'}
              </p>
            )}
          </div>
          <a
            href={scheme.official_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary shrink-0"
          >
            {t(lang, 'applyNow')}<ExternalLink size={16} aria-hidden="true" />
          </a>
        </div>
      </Card>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={t(lang, 'actions')}>
        <button
          type="button"
          onClick={() => toggleSave(scheme.id)}
          aria-pressed={saved}
          className={saved ? 'btn-ghost !border-emerald-300 !text-emerald-700 dark:!text-emerald-300' : 'btn-ghost'}
        >
          <Bookmark size={15} className={saved ? 'fill-current' : ''} aria-hidden="true" />
          {t(lang, saved ? 'bookmarked' : 'bookmark')}
        </button>
        <button type="button" onClick={trackApplication} className="btn-primary">
          <ClipboardCheck size={15} aria-hidden="true" />
          {alreadyTracked
            ? (lang === 'kn' ? 'ಅರ್ಜಿ ನೋಡಿ' : 'View application')
            : (lang === 'kn' ? 'ಅರ್ಜಿಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ' : 'Track application')}
        </button>
        <button type="button" onClick={() => navigate('/documents')} className="btn-ghost">
          <FileText size={15} aria-hidden="true" />{t(lang, 'documents')}
        </button>
        <button type="button" onClick={setReminder} aria-pressed={reminderSet} className="btn-ghost">
          {reminderSet ? <Check size={15} aria-hidden="true" /> : <BellRing size={15} aria-hidden="true" />}
          {reminderSet
            ? (lang === 'kn' ? 'ಜ್ಞಾಪನೆ ಹೊಂದಿಸಲಾಗಿದೆ' : 'Reminder set')
            : (lang === 'kn' ? 'ಜ್ಞಾಪನೆ ಹೊಂದಿಸಿ (7 ದಿನ)' : 'Set reminder (7 days)')}
        </button>
        <button
          type="button"
          onClick={() => navigate(`/assistant?q=${encodeURIComponent(scheme.name)}`)}
          className="btn-ghost"
        >
          <MessageCircle size={15} aria-hidden="true" />{t(lang, 'askAssistant')}
        </button>
      </div>
      {reminderSet && (
        <p role="status" className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <Check size={14} aria-hidden="true" />
          {lang === 'kn'
            ? 'ಗಡುವಿನ 7 ದಿನಗಳ ಮೊದಲು ಜ್ಞಾಪನೆ ಸೇರಿಸಲಾಗಿದೆ.'
            : 'Reminder added for 7 days before the deadline.'}
        </p>
      )}

      <Card className="mt-6">
        <Tabs<Tab> items={tabs} value={tab} onChange={setTab} />
        <motion.div
          key={tab}
          role="tabpanel"
          aria-label={tabs.find((item) => item.key === tab)?.label}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="text-sm leading-relaxed text-muted"
        >
          {tab === 'overview' && (
            <div className="space-y-5">
              <div>
                <h2 className="field-label">{t(lang, 'portal')}</h2>
                <p className="font-medium text-main">{scheme.portal_name}</p>
                <p className="mt-2">{scheme.portal_overview}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                  <p className="field-label">{t(lang, 'benefit')}</p>
                  <p className="font-sans text-lg font-bold text-emerald-700 dark:text-emerald-300">
                    {formatINR(scheme.benefit_amount)}
                  </p>
                  <p className={`mt-1 ${lang === 'kn' ? 'font-kannada' : ''}`}>
                    {lang === 'kn' ? scheme.benefit_summary_kn : scheme.benefit_summary}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                  <p className="field-label">{t(lang, 'deadline')}</p>
                  <p className="font-semibold text-main">{scheme.deadline}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone}>{status}</Badge>
                    <span>
                      {remaining < 0
                        ? t(lang, 'overdue')
                        : `${remaining} ${t(lang, 'daysLeft')}`}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                  <p className="field-label">{t(lang, 'yearLaunched')}</p>
                  <p className="font-semibold text-main">{scheme.year_launched}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                  <p className="field-label">{t(lang, 'ministry')}</p>
                  <p className="font-semibold text-main">{scheme.ministry_or_department}</p>
                </div>
              </div>
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-400/20 dark:bg-indigo-400/[0.06]">
                <p className="field-label flex items-center gap-1.5">
                  <RefreshCw size={13} aria-hidden="true" />{t(lang, 'renewal')}
                </p>
                <p>{scheme.renewal_rules}</p>
                <button
                  type="button"
                  onClick={() => setTab('renewal')}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
                >
                  {t(lang, 'viewDetails')}<ArrowUpRight size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {tab === 'eligibility' && (
            <div>
              <h2 className="field-label">{s.eligibilityRules}</h2>
              <ul className="space-y-2">
                {scheme.rules.map((rule) => (
                  <li key={rule.id} className="flex items-start gap-2 rounded-xl border border-slate-200 p-3 dark:border-white/10">
                    <BadgeCheck size={15} className="mt-0.5 shrink-0 text-emerald-500" aria-hidden="true" />
                    <div>
                      <p className={`text-main ${lang === 'kn' ? 'font-kannada' : ''}`}>{rule.label[lang]}</p>
                      {rule.hint && (
                        <p className={`mt-1 text-xs text-muted ${lang === 'kn' ? 'font-kannada' : ''}`}>
                          {rule.hint[lang]}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-6 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-400/20 dark:bg-indigo-400/[0.06]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-main">
                    {lang === 'kn' ? 'ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಅರ್ಹತೆ' : 'Your current assessment'}
                  </h3>
                  {assessment && (
                    <Badge tone={assessment.category === 'eligible' ? 'emerald' : assessment.category === 'ineligible' ? 'rose' : 'amber'}>
                      {t(lang, assessment.category === 'eligible' ? 'eligible' : assessment.category === 'ineligible' ? 'ineligible' : 'insufficient')}
                    </Badge>
                  )}
                </div>
                {assessment ? (
                  <>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg bg-white/70 p-2 dark:bg-white/5">
                        <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-300">{assessment.met.length}</p>
                        <p className="text-[11px] text-muted">{lang === 'kn' ? 'ಪೂರೈಸಿದೆ' : 'Met'}</p>
                      </div>
                      <div className="rounded-lg bg-white/70 p-2 dark:bg-white/5">
                        <p className="text-lg font-extrabold text-rose-600 dark:text-rose-300">{assessment.unmet.length}</p>
                        <p className="text-[11px] text-muted">{lang === 'kn' ? 'ಪೂರೈಸಲಾಗಿಲ್ಲ' : 'Unmet'}</p>
                      </div>
                      <div className="rounded-lg bg-white/70 p-2 dark:bg-white/5">
                        <p className="text-lg font-extrabold text-amber-600 dark:text-amber-300">{assessment.unknown.length}</p>
                        <p className="text-[11px] text-muted">{lang === 'kn' ? 'ತಿಳಿಯದು' : 'Unknown'}</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                        <span className="text-muted">{t(lang, 'matchScore')}</span>
                        <span className="text-indigo-700 dark:text-indigo-300">{assessment.score}%</span>
                      </div>
                      <ProgressBar value={assessment.score} />
                    </div>
                    <p className="mt-3 text-xs text-muted">
                      {assessment.category === 'eligible' ? s.currentlyEligible : s.currentlyNearMiss}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-xs text-muted">{t(lang, 'noProfile')}</p>
                )}
              </div>
            </div>
          )}

          {tab === 'documents' && (
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="field-label !mb-0">{s.requiredDocuments}</h2>
                <Link to="/documents" className="btn-ghost !py-1.5 !text-xs">
                  <FileText size={14} aria-hidden="true" />
                  {t(lang, 'documents')}
                  <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </div>
              <ul className="space-y-2">
                {scheme.required_document_ids.map((docId) => {
                  const doc = DOCUMENTS[docId];
                  return (
                    <li key={docId} className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className={`flex items-start gap-2 font-medium text-main ${lang === 'kn' ? 'font-kannada' : ''}`}>
                          <FileText size={15} className="mt-0.5 shrink-0 text-indigo-500" aria-hidden="true" />
                          {doc?.name[lang] ?? docId}
                        </p>
                        {doc && <span className="pill">{doc.office}</span>}
                      </div>
                      {doc?.note && (
                        <p className={`mt-1.5 pl-[23px] text-xs text-muted ${lang === 'kn' ? 'font-kannada' : ''}`}>
                          {doc.note[lang]}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>

              <h2 className="field-label mt-6">{s.applicationSteps}</h2>
              <ol className="space-y-3">
                {scheme.application_steps.map((step, index) => (
                  <li key={`${step.en}-${index}`} className="flex gap-3">
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-[11px] font-bold text-indigo-700 dark:text-indigo-300"
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <span className={lang === 'kn' ? 'font-kannada' : ''}>{step[lang]}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {tab === 'renewal' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-400/20 dark:bg-indigo-400/[0.06]">
                <h2 className="field-label flex items-center gap-1.5">
                  <RefreshCw size={13} aria-hidden="true" />{s.renewalRules}
                </h2>
                <p>{scheme.renewal_rules}</p>
              </div>
              <div>
                <h2 className="field-label flex items-center gap-1.5">
                  <AlertTriangle size={13} aria-hidden="true" />{s.rejectionReasons}
                </h2>
                <ul className="space-y-2">
                  {scheme.common_rejection_reasons.map((reason) => (
                    <li key={reason} className="flex gap-2">
                      <span className="text-amber-500" aria-hidden="true">•</span>{reason}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-xs text-muted">{t(lang, 'disclaimer')}</p>
            </div>
          )}
        </motion.div>
      </Card>

      <Card className="mt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="section-title">{s.askAboutScheme}</h2>
            <p className="mt-1 text-xs text-muted">{s.askAboutSchemeHint}</p>
          </div>
          {answers.length > 0 && (
            <button
              type="button"
              onClick={() => setAnswers([])}
              className="btn-ghost !py-1.5 !text-xs"
              aria-label={t(lang, 'clearChat')}
            >
              <Trash2 size={14} aria-hidden="true" />{t(lang, 'clearChat')}
            </button>
          )}
        </div>

        <div
          className="mt-4 flex flex-wrap gap-2"
          role="group"
          aria-label={lang === 'kn' ? 'ಸೂಚಿಸಲಾದ ಪ್ರಶ್ನೆಗಳು' : 'Suggested questions'}
        >
          {suggested.map((sample) => (
            <button key={sample} type="button" onClick={() => ask(sample)} className="chip !text-[11px]">
              {sample}
            </button>
          ))}
        </div>

        <form
          className="mt-4 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            ask(question);
          }}
        >
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={s.askPlaceholder}
            className="input-base"
            aria-label={s.askAboutScheme}
          />
          <button type="submit" className="btn-primary !px-3" aria-label={s.send} disabled={!question.trim()}>
            <Send size={16} aria-hidden="true" />
          </button>
        </form>

        <div className="mt-4 space-y-3" aria-live="polite">
          {answers.map(({ q, reply }, index) => (
            <div key={`${q}-${index}`} className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
              <p className="font-semibold text-main">{q}</p>
              {reply.confidence === 'unavailable' && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:bg-rose-400/10 dark:text-rose-300">
                  <AlertTriangle size={13} aria-hidden="true" />{t(lang, 'notAvailable')}
                </p>
              )}
              <p className="mt-2 whitespace-pre-line leading-relaxed text-muted">{reply.text}</p>
              {reply.citations.length > 0 && (
                <div className="mt-3 border-t border-slate-200 pt-3 dark:border-white/10">
                  <p className="field-label">{t(lang, 'sources')}</p>
                  <ul className="space-y-1.5">
                    {reply.citations.map((citation) => (
                      <li key={citation.schemeId} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
                        <BadgeCheck size={13} className="shrink-0 text-emerald-500" aria-hidden="true" />
                        <span className="font-semibold text-main">{citation.name}</span>
                        <span>· {t(lang, 'lastVerified')}: {citation.lastVerifiedAt}</span>
                        <a
                          href={citation.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
                        >
                          {t(lang, 'officialSource')}<ExternalLink size={11} aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>

        <p className="mt-4 flex items-start gap-1.5 text-[11px] text-muted">
          <ShieldCheck size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
          {t(lang, 'assistantDisclaimer')}
        </p>
      </Card>
    </motion.section>
  );
}
