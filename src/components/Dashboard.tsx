import {
  ArrowRight,
  Bell,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  ExternalLink,
  Eye,
  FileText,
  Send,
  Target,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { assessAll, groupAssessments } from '../engine/eligibility';
import { deadlineStatus, daysUntil } from '../engine/matcher';
import { t } from '../i18n/ui';
import {
  APPLICATION_STATUSES,
  type ApplicationRecord,
  type ApplicationStatus,
  type EligibilityAssessment,
  type Lang,
  type Scheme,
} from '../types';
import { SchemeTile } from './SchemeTile';
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  SampleNote,
  SectionTitle,
  StatCard,
} from './ui';

const STATUS_KEYS: Record<ApplicationStatus, string> = {
  'Not Applied': 'statusNotApplied',
  'Preparing Documents': 'statusPreparing',
  Submitted: 'statusSubmitted',
  'Under Verification': 'statusVerification',
  Approved: 'statusApproved',
  Rejected: 'statusRejected',
};

const STATUS_TONES: Record<ApplicationStatus, 'slate' | 'indigo' | 'amber' | 'emerald' | 'rose'> = {
  'Not Applied': 'slate',
  'Preparing Documents': 'indigo',
  Submitted: 'amber',
  'Under Verification': 'indigo',
  Approved: 'emerald',
  Rejected: 'rose',
};

const statusLabel = (lang: Lang, status: ApplicationStatus) => t(lang, STATUS_KEYS[status]);

const schemeTitle = (scheme: Scheme, lang: Lang) => (lang === 'kn' ? scheme.name_kn : scheme.name);

const deadlineTone = (deadline: string): 'emerald' | 'amber' | 'slate' => {
  const status = deadlineStatus(deadline);
  return status === 'OPEN' ? 'emerald' : status === 'CLOSING SOON' ? 'amber' : 'slate';
};

const formatDate = (iso: string, lang: Lang) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === 'kn' ? 'kn-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export function Dashboard() {
  const {
    lang,
    profile,
    profileComplete,
    schemes,
    getScheme,
    isVerified,
    savedIds,
    toggleSave,
    applications,
    updateApplication,
    addReminder,
    recent,
    recordView,
    clearRecent,
    user,
    tickets,
    addTicket,
    logAudit,
  } = useApp();
  const navigate = useNavigate();

  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [supportSent, setSupportSent] = useState(false);
  const [supportError, setSupportError] = useState('');
  const [remindedIds, setRemindedIds] = useState<string[]>([]);

  const eligibleAll = useMemo(() => {
    if (!profileComplete) return [];
    const groups = groupAssessments(assessAll(schemes, profile));
    return [...groups.eligible].sort((a, b) => b.score - a.score);
  }, [profileComplete, schemes, profile]);

  const matched = useMemo(() => eligibleAll
    .map((assessment) => ({ assessment, scheme: getScheme(assessment.schemeId) }))
    .filter((item): item is { assessment: EligibilityAssessment; scheme: Scheme } => Boolean(item.scheme))
    .slice(0, 3), [eligibleAll, getScheme]);

  const savedSchemes = useMemo(() => savedIds
    .map((id) => getScheme(id))
    .filter((scheme): scheme is Scheme => Boolean(scheme)), [savedIds, getScheme]);

  const deadlines = useMemo(() => {
    const ids = new Set<string>([...savedIds, ...applications.map((item) => item.schemeId)]);
    return [...ids]
      .map((id) => getScheme(id))
      .filter((scheme): scheme is Scheme => Boolean(scheme))
      .map((scheme) => ({ scheme, days: daysUntil(scheme.deadline) }))
      .filter((item) => item.days >= 0 && item.days <= 30)
      .sort((a, b) => a.days - b.days);
  }, [savedIds, applications, getScheme]);

  const recentSchemes = useMemo(() => recent
    .map((item) => getScheme(item.schemeId))
    .filter((scheme): scheme is Scheme => Boolean(scheme))
    .slice(0, 6), [recent, getScheme]);

  const activeApplications = applications.filter(
    (item) => item.status !== 'Approved' && item.status !== 'Rejected',
  ).length;

  const openScheme = (scheme: Scheme) => {
    recordView(scheme.id);
    navigate(`/schemes/${scheme.id}`);
  };

  const setReminder = (scheme: Scheme) => {
    addReminder(scheme.id, 7);
    setRemindedIds((prev) => (prev.includes(scheme.id) ? prev : [...prev, scheme.id]));
  };

  const submitSupport = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();
    if (!cleanSubject || !cleanMessage) {
      setSupportError(lang === 'kn'
        ? 'ವಿಷಯ ಮತ್ತು ಸಂದೇಶ ಎರಡನ್ನೂ ನಮೂದಿಸಿ.'
        : 'Please enter both a subject and a message.');
      return;
    }
    addTicket(cleanSubject, cleanMessage);
    logAudit('Support request', cleanSubject);
    setSubject('');
    setMessage('');
    setSupportError('');
    setSupportSent(true);
  };

  const who = user?.name?.trim() || (lang === 'kn' ? 'ವಿದ್ಯಾರ್ಥಿ' : 'student');

  const recommendations = [
    { key: 'rec1', to: '/eligibility', Icon: ClipboardCheck },
    { key: 'rec2', to: '/documents', Icon: FileText },
    { key: 'rec3', to: '/notifications', Icon: Bell },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title={t(lang, 'dashboardTitle')}
        subtitle={t(lang, 'dashboardSubtitle')}
        action={(
          <button type="button" onClick={() => navigate('/applications')} className="btn-primary">
            <ClipboardList size={16} />
            {t(lang, 'newApplication')}
          </button>
        )}
      >
        <p className="mt-2 text-sm font-semibold text-indigo-600 dark:text-indigo-300">
          {t(lang, 'greeting')}, {who}
        </p>
      </PageHeader>

      <SampleNote lang={lang} className="mb-6" />

      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={t(lang, 'matchedForYou')}
          value={eligibleAll.length}
          hint={profileComplete ? undefined : t(lang, 'noProfile')}
          icon={<Target size={19} />}
          tone="emerald"
        />
        <StatCard
          label={t(lang, 'savedSchemes')}
          value={savedSchemes.length}
          icon={<Bookmark size={19} />}
          tone="indigo"
        />
        <StatCard
          label={t(lang, 'applicationProgress')}
          value={activeApplications}
          hint={`${applications.length} ${t(lang, 'applicationsTitle')}`}
          icon={<ClipboardList size={19} />}
          tone="navy"
        />
        <StatCard
          label={t(lang, 'upcomingDeadlines')}
          value={deadlines.length ? `${deadlines[0].days} ${t(lang, 'daysLeft')}` : '—'}
          hint={deadlines[0] ? schemeTitle(deadlines[0].scheme, lang) : t(lang, 'noDeadlines')}
          icon={<CalendarClock size={19} />}
          tone="amber"
        />
      </div>

      {!profileComplete && (
        <div className="mb-8">
          <EmptyState
            lang={lang}
            title={t(lang, 'noProfile')}
            action={(
              <button type="button" onClick={() => navigate('/eligibility')} className="btn-primary">
                {t(lang, 'navEligibility')} <ArrowRight size={14} />
              </button>
            )}
          />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-10 lg:col-span-7 xl:col-span-8">
          <section>
            <SectionTitle
              title={t(lang, 'matchedForYou')}
              subtitle={lang === 'kn'
                ? 'ನೀವು ನೀಡಿದ ಮಾಹಿತಿಯಿಂದ ಅರ್ಹವೆಂದು ಕಂಡುಬಂದ ಯೋಜನೆಗಳು'
                : 'Eligible from the details you provided'}
              action={(
                <button type="button" onClick={() => navigate('/eligibility')} className="btn-ghost !py-2 !text-xs">
                  {t(lang, 'viewAll')} <ArrowRight size={13} />
                </button>
              )}
            />
            {!profileComplete ? (
              <EmptyState
                lang={lang}
                title={t(lang, 'noProfile')}
                action={(
                  <button type="button" onClick={() => navigate('/eligibility')} className="btn-primary">
                    {t(lang, 'navEligibility')}
                  </button>
                )}
              />
            ) : matched.length === 0 ? (
              <EmptyState
                lang={lang}
                title={t(lang, 'eligibleCount')}
                description={lang === 'kn'
                  ? 'ಪ್ರಸ್ತುತ ಮಾಹಿತಿಯಿಂದ ಯಾವುದೇ ಯೋಜನೆಗೆ ಅರ್ಹತೆ ದೃಢಪಡಿಸಲಾಗಿಲ್ಲ.'
                  : 'No scheme is confirmed eligible with the information provided so far.'}
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {matched.map(({ scheme, assessment }) => (
                  <SchemeTile
                    key={scheme.id}
                    scheme={scheme}
                    lang={lang}
                    assessment={assessment}
                    saved={savedIds.includes(scheme.id)}
                    onToggleSave={toggleSave}
                    compact
                    verified={isVerified(scheme.id)}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionTitle
              title={t(lang, 'savedSchemes')}
              action={savedSchemes.length > 0 ? (
                <button type="button" onClick={() => navigate('/schemes')} className="btn-ghost !py-2 !text-xs">
                  {t(lang, 'viewAll')} <ArrowRight size={13} />
                </button>
              ) : undefined}
            />
            {savedSchemes.length === 0 ? (
              <EmptyState
                lang={lang}
                title={t(lang, 'savedSchemes')}
                description={lang === 'kn' ? 'ಯೋಜನೆಗಳನ್ನು ಉಳಿಸಿ ಇಲ್ಲಿ ನೋಡಿ.' : 'Save schemes from the directory to see them here.'}
                action={(
                  <button type="button" onClick={() => navigate('/schemes')} className="btn-primary">
                    {t(lang, 'navSchemes')}
                  </button>
                )}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {savedSchemes.map((scheme) => (
                  <Card key={scheme.id} className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openScheme(scheme)}
                        className={`text-left text-sm font-bold text-main hover:text-indigo-600 dark:hover:text-indigo-300 ${lang === 'kn' ? 'font-kannada' : ''}`}
                      >
                        {schemeTitle(scheme, lang)}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSave(scheme.id)}
                        className="btn-ghost !px-2 !py-1"
                        aria-label={`${t(lang, 'remove')} — ${schemeTitle(scheme, lang)}`}
                      >
                        <Bookmark size={14} fill="currentColor" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="indigo">{scheme.benefitLabel[lang]}</Badge>
                      <Badge tone={deadlineTone(scheme.deadline)}>
                        <CalendarClock size={11} /> {t(lang, 'deadline')}: {scheme.deadline}
                      </Badge>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionTitle
              title={t(lang, 'recentlyViewed')}
              action={recentSchemes.length > 0 ? (
                <button type="button" onClick={clearRecent} className="btn-ghost !py-2 !text-xs">
                  <Eye size={13} /> {t(lang, 'clearRecent')}
                </button>
              ) : undefined}
            />
            {recentSchemes.length === 0 ? (
              <EmptyState lang={lang} title={t(lang, 'recentlyViewed')} description={t(lang, 'noRecent')} />
            ) : (
              <div className="space-y-2">
                {recentSchemes.map((scheme) => {
                  const viewed = recent.find((item) => item.schemeId === scheme.id);
                  return (
                    <Card key={scheme.id} className="flex flex-wrap items-center gap-3 !p-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                        <Eye size={16} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => openScheme(scheme)}
                          className={`block truncate text-left text-sm font-semibold text-main hover:text-indigo-600 dark:hover:text-indigo-300 ${lang === 'kn' ? 'font-kannada' : ''}`}
                        >
                          {schemeTitle(scheme, lang)}
                        </button>
                        <p className="text-[11px] text-muted">
                          {viewed ? formatDate(viewed.viewedAt, lang) : scheme.provider}
                        </p>
                      </div>
                      <button type="button" onClick={() => openScheme(scheme)} className="btn-ghost !px-2.5 !py-1.5 !text-[11px]">
                        {t(lang, 'viewDetails')} <ArrowRight size={12} />
                      </button>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-10 lg:col-span-5 xl:col-span-4">
          <section>
            <SectionTitle title={t(lang, 'upcomingDeadlines')} />
            {deadlines.length === 0 ? (
              <EmptyState lang={lang} title={t(lang, 'upcomingDeadlines')} description={t(lang, 'noDeadlines')} />
            ) : (
              <div className="space-y-3">
                {deadlines.map(({ scheme, days }) => (
                  <Card key={scheme.id} className="flex flex-wrap items-center gap-3 !p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
                      <CalendarClock size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => openScheme(scheme)}
                        className={`block truncate text-left text-sm font-semibold text-main hover:text-indigo-600 dark:hover:text-indigo-300 ${lang === 'kn' ? 'font-kannada' : ''}`}
                      >
                        {schemeTitle(scheme, lang)}
                      </button>
                      <p className="text-[11px] text-muted">
                        {scheme.deadline} · {t(lang, 'benefit')} {scheme.benefitLabel[lang]}
                      </p>
                    </div>
                    <Badge tone={deadlineTone(scheme.deadline)}>
                      {days === 0 ? (lang === 'kn' ? 'ಇಂದು' : 'Today') : `${days} ${t(lang, 'daysLeft')}`}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => setReminder(scheme)}
                      className="btn-ghost !px-2.5 !py-1.5 !text-[11px]"
                      aria-label={`${t(lang, 'addReminder')} — ${schemeTitle(scheme, lang)}`}
                    >
                      {remindedIds.includes(scheme.id)
                        ? <><CheckCircle2 size={13} /> {lang === 'kn' ? 'ಜ್ಞಾಪನೆ ಹೊಂದಿಸಲಾಗಿದೆ' : 'Reminder set'}</>
                        : <><Bell size={13} /> {t(lang, 'addReminder')}</>}
                    </button>
                    <a
                      href={scheme.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ghost !px-2 !py-1.5"
                      aria-label={`${t(lang, 'applyNow')} — ${schemeTitle(scheme, lang)}`}
                    >
                      <ExternalLink size={13} />
                    </a>
                  </Card>
                ))}
              </div>
            )}
            <SampleNote lang={lang} className="mt-3" />
          </section>

          <section>
            <SectionTitle
              title={t(lang, 'applicationProgress')}
              action={applications.length > 0 ? (
                <button type="button" onClick={() => navigate('/applications')} className="btn-ghost !py-2 !text-xs">
                  {t(lang, 'viewAll')} <ArrowRight size={13} />
                </button>
              ) : undefined}
            />
            {applications.length === 0 ? (
              <EmptyState
                lang={lang}
                title={t(lang, 'applicationProgress')}
                description={t(lang, 'noApplications')}
                action={(
                  <button type="button" onClick={() => navigate('/applications')} className="btn-primary">
                    {t(lang, 'newApplication')}
                  </button>
                )}
              />
            ) : (
              <div className="space-y-3">
                {applications.slice(0, 5).map((application: ApplicationRecord) => {
                  const scheme = getScheme(application.schemeId);
                  const step = APPLICATION_STATUSES.indexOf(application.status);
                  return (
                    <Card key={application.id} className="!p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => { if (scheme) openScheme(scheme); }}
                          className={`text-left text-sm font-semibold text-main hover:text-indigo-600 dark:hover:text-indigo-300 ${lang === 'kn' ? 'font-kannada' : ''}`}
                        >
                          {scheme ? schemeTitle(scheme, lang) : application.schemeId}
                        </button>
                        <Badge tone={STATUS_TONES[application.status]}>{statusLabel(lang, application.status)}</Badge>
                      </div>
                      <ProgressBar
                        value={((step + 1) / APPLICATION_STATUSES.length) * 100}
                        tone={application.status === 'Rejected' ? 'indigo' : 'emerald'}
                        className="my-3"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="sr-only" htmlFor={`dash-status-${application.id}`}>
                          {t(lang, 'updateStatus')}
                        </label>
                        <select
                          id={`dash-status-${application.id}`}
                          value={application.status}
                          onChange={(event) => updateApplication(application.id, { status: event.target.value as ApplicationStatus })}
                          className="input-base !w-auto !py-1.5 !text-xs"
                          aria-label={t(lang, 'updateStatus')}
                        >
                          {APPLICATION_STATUSES.map((status) => (
                            <option key={status} value={status}>{statusLabel(lang, status)}</option>
                          ))}
                        </select>
                        <span className="text-[11px] text-muted">
                          {t(lang, 'updatedOn')}: {formatDate(application.updatedAt, lang)}
                        </span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <SectionTitle
              title={t(lang, 'recommendations')}
              subtitle={lang === 'kn'
                ? 'ಮುಂದಿನ ಹಂತಗಳು ನಿಮ್ಮ ದಾಖಲೆಗಳಿಂದ ಸೂಚಿಸಲಾಗಿವೆ'
                : 'Next steps based on your saved progress'}
            />
            <Card className="space-y-3">
              {recommendations.map(({ key, to, Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigate(to)}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-white/10 dark:hover:border-indigo-400/50 dark:hover:bg-indigo-400/5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                    <Icon size={16} />
                  </span>
                  <span className="flex-1 text-xs font-semibold text-main">{t(lang, key)}</span>
                  <ArrowRight size={14} className="shrink-0 text-muted" />
                </button>
              ))}
            </Card>
          </section>

          <section>
            <SectionTitle title={t(lang, 'navHelpdesk')} />
            <Card>
              {supportSent && (
                <p role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200">
                  <CheckCircle2 size={15} /> {t(lang, 'requestSent')}
                </p>
              )}
              <form onSubmit={submitSupport} className="space-y-3" noValidate>
                <div>
                  <label className="field-label" htmlFor="dashboard-support-subject">{t(lang, 'supportSubject')}</label>
                  <input
                    id="dashboard-support-subject"
                    className="input-base"
                    value={subject}
                    onChange={(event) => { setSubject(event.target.value); setSupportSent(false); }}
                    placeholder={t(lang, 'supportSubject')}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="dashboard-support-message">{t(lang, 'supportMessage')}</label>
                  <textarea
                    id="dashboard-support-message"
                    className="input-base min-h-[100px]"
                    value={message}
                    onChange={(event) => { setMessage(event.target.value); setSupportSent(false); }}
                    placeholder={t(lang, 'supportMessage')}
                  />
                </div>
                {supportError && <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300">{supportError}</p>}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {tickets.length > 0 && (
                    <span className="text-[11px] text-muted">
                      {tickets.length} {lang === 'kn' ? 'ವಿನಂತಿಗಳು' : 'requests'}
                    </span>
                  )}
                  <button type="submit" className="btn-primary ml-auto !py-2 !text-xs">
                    <Send size={14} /> {t(lang, 'sendRequest')}
                  </button>
                </div>
              </form>
            </Card>
          </section>
        </div>
      </div>
    </section>
  );
}
