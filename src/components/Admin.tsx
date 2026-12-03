import {
  AlertCircle,
  Archive,
  BadgeCheck,
  Bookmark,
  ClipboardList,
  ExternalLink,
  FileClock,
  FileText,
  Inbox,
  LayoutDashboard,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { isOfficialDomain } from '../data/helpers';
import { SCHEMES } from '../data/schemes';
import { deadlineStatus } from '../engine/matcher';
import { t } from '../i18n/ui';
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  type Lang,
  type Provider,
  type Scheme,
  type SchemeStatus,
  type SupportTicket,
} from '../types';
import {
  Badge,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  ProgressBar,
  SampleNote,
  SectionTitle,
  StatCard,
  Tabs,
} from './ui';

type TabKey = 'overview' | 'schemes' | 'support' | 'audit';
type ArchiveFilter = 'all' | 'active' | 'archived';

interface SchemeFormState {
  name: string;
  nameKn: string;
  provider: Provider;
  benefit: string;
  benefitSummary: string;
  benefitSummaryKn: string;
  about: string;
  aboutKn: string;
  deadline: string;
  officialUrl: string;
  ministry: string;
  portal: string;
}

const PROVIDERS: Provider[] = ['State', 'Central', 'AICTE', 'UGC'];

const STATUS_KEYS: Record<ApplicationStatus, string> = {
  'Not Applied': 'statusNotApplied',
  'Preparing Documents': 'statusPreparing',
  Submitted: 'statusSubmitted',
  'Under Verification': 'statusVerification',
  Approved: 'statusApproved',
  Rejected: 'statusRejected',
};

const sayFor = (lang: Lang, en: string, kn: string) => (lang === 'kn' ? kn : en);
const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;

function formatDate(value: string, lang: Lang): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(lang === 'kn' ? 'kn-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function deadlineLabel(status: SchemeStatus, lang: Lang): string {
  if (status === 'OPEN') return t(lang, 'open');
  if (status === 'CLOSING SOON') return t(lang, 'closingSoonPill');
  return t(lang, 'closed');
}

function deadlineTone(status: SchemeStatus): 'emerald' | 'amber' | 'slate' {
  if (status === 'OPEN') return 'emerald';
  if (status === 'CLOSING SOON') return 'amber';
  return 'slate';
}

const formFromScheme = (scheme: Scheme): SchemeFormState => ({
  name: scheme.name,
  nameKn: scheme.name_kn,
  provider: scheme.provider,
  benefit: String(scheme.benefit_amount),
  benefitSummary: scheme.benefit_summary,
  benefitSummaryKn: scheme.benefit_summary_kn,
  about: scheme.summary.en,
  aboutKn: scheme.summary.kn,
  deadline: scheme.deadline,
  officialUrl: scheme.official_url,
  ministry: scheme.ministry_or_department,
  portal: scheme.portal_name,
});

const blankForm = (): SchemeFormState => ({
  name: '',
  nameKn: '',
  provider: 'State',
  benefit: '',
  benefitSummary: '',
  benefitSummaryKn: '',
  about: '',
  aboutKn: '',
  deadline: '',
  officialUrl: '',
  ministry: '',
  portal: '',
});

/** All form fields as a partial scheme, including the legacy aliases. */
function schemeFields(values: SchemeFormState): Partial<Scheme> {
  const amount = Number(values.benefit);
  const name = values.name.trim();
  const nameKn = values.nameKn.trim();
  const benefitSummary = values.benefitSummary.trim();
  const benefitSummaryKn = values.benefitSummaryKn.trim();
  const about = values.about.trim();
  const aboutKn = values.aboutKn.trim();
  const officialUrl = values.officialUrl.trim();
  return {
    name,
    name_kn: nameKn,
    provider: values.provider,
    benefit_amount: amount,
    benefit: amount,
    benefit_summary: benefitSummary,
    benefit_summary_kn: benefitSummaryKn,
    benefitLabel: { en: benefitSummary, kn: benefitSummaryKn },
    title: { en: name, kn: nameKn },
    summary: { en: about, kn: aboutKn },
    deadline: values.deadline,
    status: deadlineStatus(values.deadline),
    official_url: officialUrl,
    officialUrl,
    ministry_or_department: values.ministry.trim(),
    portal_name: values.portal.trim(),
  };
}

/** Stable, locally generated id — no network call and no fabricated source. */
function nextCustomId(existing: Scheme[]): string {
  const used = new Set(existing.map((scheme) => scheme.id));
  let index = 1;
  while (used.has(`custom-scheme-${index}`)) index += 1;
  return `custom-scheme-${index}`;
}

function BarList({ rows, tone = 'indigo' }: {
  rows: Array<{ label: string; value: number }>;
  tone?: 'indigo' | 'emerald';
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.label}>
          <div className="mb-1 flex items-center justify-between gap-3 text-xs text-muted">
            <span className="truncate">{row.label}</span>
            <span className="font-semibold text-main">{row.value}</span>
          </div>
          <ProgressBar value={(row.value / max) * 100} tone={tone} />
        </div>
      ))}
    </div>
  );
}

function Field({ label, htmlFor, children, wide = false }: {
  label: string;
  htmlFor: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label className="field-label" htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  );
}

function SchemeEditor({ initial, isNew, lang, onCancel, onSave }: {
  initial: Scheme;
  isNew: boolean;
  lang: Lang;
  onCancel: () => void;
  onSave: (values: SchemeFormState) => void;
}) {
  const [values, setValues] = useState<SchemeFormState>(() => (isNew ? blankForm() : formFromScheme(initial)));
  const [error, setError] = useState<string | null>(null);
  const say = (en: string, kn: string) => sayFor(lang, en, kn);

  const set = <K extends keyof SchemeFormState>(key: K, value: SchemeFormState[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!values.name.trim()) {
      setError(say('Enter the scheme name in English.', 'ಯೋಜನೆಯ ಹೆಸರನ್ನು ಇಂಗ್ಲಿಷ್‍ನಲ್ಲಿ ನಮೂದಿಸಿ.'));
      return;
    }
    const amount = Number(values.benefit);
    if (values.benefit.trim() === '' || !Number.isFinite(amount) || amount < 0) {
      setError(say('Enter a valid, non-negative benefit amount.', 'ಮಾನ್ಯವಾದ, ಋಣಾತ್ಮಕವಲ್ಲದ ಪ್ರಯೋಜನ ಮೊತ್ತ ನಮೂದಿಸಿ.'));
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.deadline)) {
      setError(say('Choose a valid deadline date.', 'ಮಾನ್ಯವಾದ ಗಡುವು ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ.'));
      return;
    }
    let validUrl = false;
    try {
      const parsed = new URL(values.officialUrl.trim());
      validUrl = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      validUrl = false;
    }
    if (!validUrl) {
      setError(say('Enter a valid official source URL starting with https://', 'https:// ನಿಂದ ಪ್ರಾರಂಭವಾಗುವ ಮಾನ್ಯ ಅಧಿಕೃತ ಮೂಲ URL ನಮೂದಿಸಿ.'));
      return;
    }
    onSave(values);
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t(lang, 'schemeName')} htmlFor="scheme-name">
          <input id="scheme-name" className="input-base" value={values.name} onChange={(event) => set('name', event.target.value)} />
        </Field>
        <Field label={t(lang, 'schemeNameKn')} htmlFor="scheme-name-kn">
          <input id="scheme-name-kn" className="input-base" value={values.nameKn} onChange={(event) => set('nameKn', event.target.value)} />
        </Field>
        <Field label={t(lang, 'provider')} htmlFor="scheme-provider">
          <select id="scheme-provider" className="input-base" value={values.provider} onChange={(event) => set('provider', event.target.value as Provider)}>
            {PROVIDERS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </Field>
        <Field label={t(lang, 'amount')} htmlFor="scheme-amount">
          <input id="scheme-amount" className="input-base" type="number" min="0" step="1" value={values.benefit} onChange={(event) => set('benefit', event.target.value)} />
        </Field>
        <Field label={t(lang, 'benefitSummary')} htmlFor="scheme-benefit-en" wide>
          <input id="scheme-benefit-en" className="input-base" value={values.benefitSummary} onChange={(event) => set('benefitSummary', event.target.value)} />
        </Field>
        <Field label={say('Benefit summary (Kannada)', 'ಪ್ರಯೋಜನ ಸಾರಾಂಶ (ಕನ್ನಡ)')} htmlFor="scheme-benefit-kn" wide>
          <input id="scheme-benefit-kn" className="input-base" value={values.benefitSummaryKn} onChange={(event) => set('benefitSummaryKn', event.target.value)} />
        </Field>
        <Field label={t(lang, 'about')} htmlFor="scheme-about-en" wide>
          <textarea id="scheme-about-en" className="input-base min-h-[80px]" rows={2} value={values.about} onChange={(event) => set('about', event.target.value)} />
        </Field>
        <Field label={t(lang, 'aboutKn')} htmlFor="scheme-about-kn" wide>
          <textarea id="scheme-about-kn" className="input-base min-h-[80px]" rows={2} value={values.aboutKn} onChange={(event) => set('aboutKn', event.target.value)} />
        </Field>
        <Field label={t(lang, 'deadline')} htmlFor="scheme-deadline">
          <input id="scheme-deadline" className="input-base" type="date" value={values.deadline} onChange={(event) => set('deadline', event.target.value)} />
        </Field>
        <Field label={t(lang, 'sourceUrl')} htmlFor="scheme-url">
          <input id="scheme-url" className="input-base" type="url" value={values.officialUrl} onChange={(event) => set('officialUrl', event.target.value)} placeholder="https://" />
        </Field>
        {!isOfficialDomain(values.officialUrl) && (
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-amber-700 sm:col-span-2 dark:text-amber-200">
            <AlertCircle size={13} className="mt-0.5 shrink-0" />
            {say('A gov.in, nic.in or ac.in domain is required before this source can be marked verified.', 'ಈ ಮೂಲವನ್ನು ಪರಿಶೀಲಿಸಲಾಗಿದೆ ಎಂದು ಗುರುತಿಸಲು gov.in, nic.in ಅಥವಾ ac.in ಡೊಮೈನ್ ಅಗತ್ಯ.')}
          </p>
        )}
        <Field label={t(lang, 'ministry')} htmlFor="scheme-ministry">
          <input id="scheme-ministry" className="input-base" value={values.ministry} onChange={(event) => set('ministry', event.target.value)} />
        </Field>
        <Field label={t(lang, 'portal')} htmlFor="scheme-portal">
          <input id="scheme-portal" className="input-base" value={values.portal} onChange={(event) => set('portal', event.target.value)} />
        </Field>
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-200">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4 dark:border-white/10">
        <button type="button" className="btn-ghost" onClick={onCancel}>{t(lang, 'cancel')}</button>
        <button type="submit" className="btn-primary"><FileText size={15} />{t(lang, 'save')}</button>
      </div>
    </form>
  );
}

export function Admin() {
  const {
    lang, mode, user, syncError, schemes, allSchemes, overrides, applications,
    savedIds, tickets, audit, isArchived, isVerified, saveSchemeOverride,
    archiveScheme, resetOverrides, updateTicket, logAudit,
  } = useApp();
  const say = (en: string, kn: string) => sayFor(lang, en, kn);

  const [tab, setTab] = useState<TabKey>('overview');
  const [query, setQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState<Provider | 'All'>('All');
  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilter>('all');
  const [editing, setEditing] = useState<Scheme | null>(null);
  const [creating, setCreating] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, string>>({});

  // allSchemes merges overrides onto the base catalogue. Locally created
  // schemes live only in overrides, so append any ids the catalogue lacks.
  const tableSchemes = useMemo(() => {
    const baseIds = new Set(allSchemes.map((scheme) => scheme.id));
    const added = overrides
      .filter((override) => !baseIds.has(override.id))
      .map((override) => override.scheme);
    return [...allSchemes, ...added];
  }, [allSchemes, overrides]);

  const filteredSchemes = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tableSchemes.filter((scheme) => {
      if (archiveFilter === 'active' && isArchived(scheme.id)) return false;
      if (archiveFilter === 'archived' && !isArchived(scheme.id)) return false;
      if (providerFilter !== 'All' && scheme.provider !== providerFilter) return false;
      if (!needle) return true;
      return [scheme.name, scheme.name_kn, scheme.official_url, scheme.ministry_or_department, scheme.portal_name, scheme.benefit_summary]
        .some((value) => value.toLowerCase().includes(needle));
    });
  }, [tableSchemes, query, providerFilter, archiveFilter, isArchived]);

  const lastChange = useMemo(() => {
    const times = [...overrides.map((item) => item.updatedAt), ...audit.map((item) => item.createdAt)].sort();
    return times.length ? times[times.length - 1] : '';
  }, [overrides, audit]);

  const providerRows = PROVIDERS.map((provider) => ({
    label: provider,
    value: schemes.filter((scheme) => scheme.provider === provider).length,
  }));
  const statusRows = APPLICATION_STATUSES.map((status) => ({
    label: t(lang, STATUS_KEYS[status]),
    value: applications.filter((application) => application.status === status).length,
  }));

  const tabItems: Array<{ key: TabKey; label: string; count?: number }> = [
    { key: 'overview', label: t(lang, 'adminOverview') },
    { key: 'schemes', label: t(lang, 'adminSchemes'), count: tableSchemes.length },
    { key: 'support', label: t(lang, 'adminSupport'), count: tickets.length },
    { key: 'audit', label: t(lang, 'adminAudit'), count: audit.length },
  ];

  // Defence in depth: the router already gates this page, but never render
  // administrative data for a non-admin session.
  if (!user || user.role !== 'admin') {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <EmptyState
          lang={lang}
          title={t(lang, 'adminOnly')}
          description={say('Sign in with an administrator account to open this console.', 'ಈ ಕನ್ಸೋಲ್‍ನ್ನು ತೆರೆಯಲು ನಿರ್ವಾಹಕ ಖಾತೆಯಿಂದ ಸೈನ್ ಇನ್ ಮಾಡಿ.')}
          action={
            <Link to="/login?admin=1" className="btn-primary">
              <ShieldCheck size={15} />{t(lang, 'signIn')}
            </Link>
          }
        />
      </section>
    );
  }

  const markVerified = (scheme: Scheme) => {
    setActionError(null);
    if (!isOfficialDomain(scheme.official_url)) {
      setActionError(say(
        'Mark a source verified only when its URL is an official government or academic domain (gov.in, nic.in or ac.in).',
        'URL ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಅಥವಾ ಶೈಕ್ಷಣಿಕ ಡೊಮೈನ್‍ನದಾಗ ಮಾತ್ರ (gov.in, nic.in ಅಥವಾ ac.in) ಮೂಲವನ್ನು ಪರಿಶೀಲಿಸಲಾಗಿದೆ ಎಂದು ಗುರುತಿಸಿ.',
      ));
      return;
    }
    saveSchemeOverride(scheme, { verified: true, archived: isArchived(scheme.id) });
  };

  const setArchived = (scheme: Scheme, archived: boolean) => {
    setActionError(null);
    // archiveScheme updates an existing override only; seed one first when the
    // scheme has never been edited, then apply the archive flag.
    if (!overrides.some((item) => item.id === scheme.id)) {
      saveSchemeOverride(scheme, { verified: isVerified(scheme.id), archived });
    }
    archiveScheme(scheme.id, archived);
  };

  const saveForm = (values: SchemeFormState) => {
    setActionError(null);
    if (editing) {
      saveSchemeOverride(
        { ...editing, ...schemeFields(values) },
        { verified: isVerified(editing.id), archived: isArchived(editing.id) },
      );
    } else {
      // Clone only the shape of the template. Rules, documents and any claim
      // of verification are cleared so the new record cannot imply eligibility.
      const next: Scheme = {
        ...SCHEMES[0],
        ...schemeFields(values),
        id: nextCustomId(tableSchemes),
        year_launched: 0,
        portal_overview: '',
        renewal_rules: '',
        common_rejection_reasons: [],
        rules: [],
        criteria: [],
        required_document_ids: [],
        documents: [],
        application_steps: [],
        steps: [],
        tags: [],
        last_verified_at: '',
        verifiedOn: '',
      };
      saveSchemeOverride(next, { verified: false, archived: false });
    }
    setEditing(null);
    setCreating(false);
  };

  const sendReply = (ticket: SupportTicket, resolve: boolean) => {
    const reply = (replies[ticket.id] ?? '').trim();
    if (!reply && !resolve) {
      setActionError(say('Write a reply before sending.', 'ಕಳುಹಿಸುವ ಮೊದಲು ಉತ್ತರವನ್ನು ಬರೆಯಿರಿ.'));
      return;
    }
    setActionError(null);
    updateTicket(ticket.id, { status: resolve ? 'resolved' : 'in_progress', reply: reply || ticket.reply });
    logAudit(resolve ? 'Resolved support request' : 'Replied to support request', ticket.subject);
    setReplies((prev) => ({ ...prev, [ticket.id]: '' }));
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title={t(lang, 'adminTitle')}
        subtitle={t(lang, 'adminSubtitle')}
        action={<Badge tone="navy"><ShieldCheck size={13} />{user.email}</Badge>}
      />

      <Tabs items={tabItems} value={tab} onChange={setTab} />

      {actionError && (
        <p role="alert" className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-200">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{actionError}</span>
        </p>
      )}

      {tab === 'overview' && (
        <div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={t(lang, 'totalSchemes')} value={schemes.length} icon={<FileText size={18} />} tone="indigo" />
            <StatCard label={t(lang, 'totalSaved')} value={savedIds.length} icon={<Bookmark size={18} />} tone="navy" />
            <StatCard label={t(lang, 'totalApplications')} value={applications.length} icon={<ClipboardList size={18} />} tone="amber" />
            <StatCard label={t(lang, 'totalTickets')} value={tickets.length} icon={<Inbox size={18} />} tone="emerald" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card>
              <SectionTitle title={t(lang, 'byProvider')} subtitle={say('Active schemes only', 'ಸಕ್ರಿಯ ಯೋಜನೆಗಳು ಮಾತ್ರ')} />
              <BarList rows={providerRows} />
            </Card>
            <Card>
              <SectionTitle title={t(lang, 'byStatus')} subtitle={say('Tracked applications', 'ಟ್ರ್ಯಾಕ್ ಮಾಡಲಾದ ಅರ್ಜಿಗಳು')} />
              <BarList rows={statusRows} tone="emerald" />
            </Card>
          </div>

          <Card className="mt-6">
            <h2 className="section-title mb-4 flex items-center gap-2">
              <LayoutDashboard size={18} />{say('Sync & local data', 'ಸಿಂಕ್ ಮತ್ತು ಸ್ಥಳೀಯ ಡೇಟಾ')}
            </h2>
            <div className="space-y-2 text-xs text-muted">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-main">{say('Mode', 'ಮೋಡ್')}:</span>
                <Badge tone={mode === 'cloud' ? 'emerald' : 'amber'}>{t(lang, mode === 'cloud' ? 'cloudMode' : 'demoMode')}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <FileClock size={14} />
                <span className="font-semibold text-main">{say('Last recorded change', 'ಕೊನೆಯ ದಾಖಲಾದ ಬದಲಾವಣೆ')}:</span>
                <span>{formatDate(lastChange, lang)}</span>
              </div>
            </div>
            {syncError && (
              <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-xs text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-100">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />{syncError}
              </p>
            )}
            <SampleNote lang={lang} className="mt-4" />
          </Card>
        </div>
      )}

      {tab === 'schemes' && (
        <div>
          <SectionTitle
            title={t(lang, 'adminSchemes')}
            subtitle={say('Archived schemes remain in the table so they can be restored.', 'ಪುನಃಸ್ಥಾಪಿಸಲು ಆರ್ಕೈವ್ ಮಾಡಿದ ಯೋಜನೆಗಳೂ ಪಟ್ಟಿಯಲ್ಲಿ ಉಳಿಯುತ್ತವೆ.')}
            action={
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-primary !py-2 !text-xs" onClick={() => { setCreating(true); setEditing(null); setActionError(null); }}>
                  <Plus size={14} />{t(lang, 'adminCreate')}
                </button>
                <button type="button" className="btn-ghost !py-2 !text-xs" onClick={() => setResetOpen(true)}>
                  <RotateCcw size={14} />{t(lang, 'resetOverrides')}
                </button>
              </div>
            }
          />

          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_180px_180px]">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                className="input-base !pl-9"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t(lang, 'schemesSearch')}
                aria-label={t(lang, 'search')}
              />
            </div>
            <select className="input-base" value={providerFilter} onChange={(event) => setProviderFilter(event.target.value as Provider | 'All')} aria-label={t(lang, 'provider')}>
              <option value="All">{t(lang, 'all')}</option>
              {PROVIDERS.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
            <select className="input-base" value={archiveFilter} onChange={(event) => setArchiveFilter(event.target.value as ArchiveFilter)} aria-label={say('Archive status', 'ಆರ್ಕೈವ್ ಸ್ಥಿತಿ')}>
              <option value="all">{t(lang, 'all')}</option>
              <option value="active">{say('Active', 'ಸಕ್ರಿಯ')}</option>
              <option value="archived">{say('Archived', 'ಆರ್ಕೈವ್')}</option>
            </select>
          </div>

          {filteredSchemes.length === 0 ? (
            <EmptyState lang={lang} title={t(lang, 'noResults')} />
          ) : (
            <Card className="overflow-hidden !p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1120px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-semibold">{t(lang, 'schemeName')}</th>
                      <th className="px-4 py-3 font-semibold">{t(lang, 'provider')}</th>
                      <th className="px-4 py-3 font-semibold">{t(lang, 'amount')}</th>
                      <th className="px-4 py-3 font-semibold">{t(lang, 'deadline')}</th>
                      <th className="px-4 py-3 font-semibold">{t(lang, 'status')}</th>
                      <th className="px-4 py-3 font-semibold">{t(lang, 'lastVerified')}</th>
                      <th className="px-4 py-3 font-semibold">{say('Source verified', 'ಮೂಲ ಪರಿಶೀಲನೆ')}</th>
                      <th className="px-4 py-3 font-semibold">{say('Archived', 'ಆರ್ಕೈವ್')}</th>
                      <th className="px-4 py-3 font-semibold">{t(lang, 'actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {filteredSchemes.map((scheme) => {
                      const archived = isArchived(scheme.id);
                      const verified = isVerified(scheme.id);
                      const status = deadlineStatus(scheme.deadline);
                      return (
                        <tr key={scheme.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                          <td className="px-4 py-3">
                            <div className="max-w-[240px] truncate font-semibold text-main">{scheme.name}</div>
                            <div className="max-w-[240px] truncate text-[11px] text-muted">{scheme.name_kn}</div>
                          </td>
                          <td className="px-4 py-3"><Badge tone="navy">{scheme.provider}</Badge></td>
                          <td className="px-4 py-3 font-semibold text-main">{money(scheme.benefit_amount)}</td>
                          <td className="px-4 py-3 text-muted">{scheme.deadline || '—'}</td>
                          <td className="px-4 py-3"><Badge tone={deadlineTone(status)}>{deadlineLabel(status, lang)}</Badge></td>
                          <td className="px-4 py-3 text-muted">{scheme.last_verified_at || '—'}</td>
                          <td className="px-4 py-3"><Badge tone={verified ? 'emerald' : 'slate'}>{t(lang, verified ? 'verified' : 'unverified')}</Badge></td>
                          <td className="px-4 py-3"><Badge tone={archived ? 'rose' : 'slate'}>{archived ? say('Archived', 'ಆರ್ಕೈವ್') : say('Active', 'ಸಕ್ರಿಯ')}</Badge></td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                className="btn-ghost !px-2 !py-1.5 !text-[11px]"
                                onClick={() => { setEditing(scheme); setCreating(false); setActionError(null); }}
                              >
                                {t(lang, 'edit')}
                              </button>
                              <button type="button" className="btn-ghost !px-2 !py-1.5 !text-[11px]" onClick={() => setArchived(scheme, !archived)}>
                                {archived ? <RotateCcw size={12} /> : <Archive size={12} />}
                                {archived ? t(lang, 'restore') : t(lang, 'archive')}
                              </button>
                              <button
                                type="button"
                                className="btn-ghost !px-2 !py-1.5 !text-[11px]"
                                disabled={verified}
                                onClick={() => markVerified(scheme)}
                              >
                                <BadgeCheck size={12} />{t(lang, 'markVerified')}
                              </button>
                              <a
                                className="btn-ghost !px-2 !py-1.5 !text-[11px]"
                                href={scheme.official_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${t(lang, 'officialSource')}: ${scheme.name}`}
                              >
                                <ExternalLink size={12} />
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
          <SampleNote lang={lang} className="mt-4" />
        </div>
      )}

      {tab === 'support' && (
        <div>
          <SectionTitle title={t(lang, 'adminSupport')} subtitle={say('Reply to student requests and mark them resolved.', 'ವಿದ್ಯಾರ್ಥಿ ವಿನಂತಿಗಳಿಗೆ ಉತ್ತರಿಸಿ ಪರಿಹರಿಸಲಾಗಿದೆ ಎಂದು ಗುರುತಿಸಿ.')} />
          {tickets.length === 0 ? (
            <EmptyState lang={lang} title={t(lang, 'adminSupportEmpty')} />
          ) : (
            <div className="space-y-4">
              {tickets.map((ticket) => {
                const statusTone = ticket.status === 'resolved' ? 'emerald' : ticket.status === 'in_progress' ? 'indigo' : 'amber';
                const statusText = ticket.status === 'resolved'
                  ? say('Resolved', 'ಪರಿಹರಿಸಲಾಗಿದೆ')
                  : ticket.status === 'in_progress'
                    ? say('In progress', 'ಪ್ರಗತಿಯಲ್ಲಿದೆ')
                    : say('Open', 'ತೆರೆದಿದೆ');
                return (
                  <Card key={ticket.id}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-main">{ticket.subject}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{ticket.message}</p>
                      </div>
                      <Badge tone={statusTone}>{statusText}</Badge>
                    </div>
                    <p className="mt-2 text-[11px] text-muted">
                      {formatDate(ticket.createdAt, lang)} · {ticket.userId}
                    </p>
                    {ticket.reply && (
                      <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/60 px-3 py-2.5 dark:border-indigo-400/20 dark:bg-indigo-400/10">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-200">{t(lang, 'replyToTicket')}</p>
                        <p className="mt-1 text-xs leading-relaxed text-main">{ticket.reply}</p>
                      </div>
                    )}
                    <label className="field-label mt-4" htmlFor={`reply-${ticket.id}`}>{t(lang, 'replyToTicket')}</label>
                    <textarea
                      id={`reply-${ticket.id}`}
                      className="input-base min-h-[72px]"
                      rows={2}
                      value={replies[ticket.id] ?? ''}
                      onChange={(event) => setReplies((prev) => ({ ...prev, [ticket.id]: event.target.value }))}
                      placeholder={say('Write a clear, verifiable reply…', 'ಸ್ಪಷ್ಟ ಮತ್ತು ಪರಿಶೀಲಿಸಬಹುದಾದ ಉತ್ತರ ಬರೆಯಿರಿ…')}
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" className="btn-ghost !py-2 !text-xs" onClick={() => sendReply(ticket, false)}>
                        <BadgeCheck size={14} />{t(lang, 'replyToTicket')}
                      </button>
                      <button type="button" className="btn-primary !py-2 !text-xs" onClick={() => sendReply(ticket, true)}>
                        {t(lang, 'resolveTicket')}
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'audit' && (
        <div>
          <SectionTitle title={t(lang, 'adminAudit')} subtitle={say('Local and cloud administrator actions recorded by this app.', 'ಈ ಆ್ಯಪ್ ದಾಖಲಿಸಿದ ಸ್ಥಳೀಯ ಮತ್ತು ಕ್ಲೌಡ್ ನಿರ್ವಾಹಕ ಕ್ರಿಯೆಗಳು.')} />
          {audit.length === 0 ? (
            <EmptyState lang={lang} title={t(lang, 'adminAuditEmpty')} />
          ) : (
            <Card className="overflow-hidden !p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-semibold">{say('Actor', 'ಕ್ರಿಯಾಕಾರಿ')}</th>
                      <th className="px-4 py-3 font-semibold">{say('Action', 'ಕ್ರಿಯೆ')}</th>
                      <th className="px-4 py-3 font-semibold">{say('Target', 'ಗುರಿ')}</th>
                      <th className="px-4 py-3 font-semibold">{say('Time', 'ಸಮಯ')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {audit.map((record) => (
                      <tr key={record.id} className="hover:bg-slate-50/70 dark:hover:bg-white/5">
                        <td className="max-w-[220px] truncate px-4 py-3 text-main">{record.actor}</td>
                        <td className="px-4 py-3"><Badge tone="indigo">{record.action}</Badge></td>
                        <td className="max-w-[280px] truncate px-4 py-3 text-muted">{record.target}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(record.createdAt, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      <Modal
        open={Boolean(editing || creating)}
        onClose={() => { setEditing(null); setCreating(false); }}
        title={t(lang, editing ? 'adminEdit' : 'adminCreate')}
      >
        <SchemeEditor
          key={editing?.id ?? 'new'}
          initial={editing ?? SCHEMES[0]}
          isNew={creating && !editing}
          lang={lang}
          onCancel={() => { setEditing(null); setCreating(false); }}
          onSave={saveForm}
        />
      </Modal>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title={t(lang, 'resetOverrides')}
        footer={
          <>
            <button type="button" className="btn-ghost" onClick={() => setResetOpen(false)}>{t(lang, 'cancel')}</button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => { resetOverrides(); setResetOpen(false); setActionError(null); }}
            >
              <RotateCcw size={14} />{t(lang, 'resetOverrides')}
            </button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          {say(
            'This removes every local scheme edit, archived flag and verification flag, restoring the curated catalogue. This cannot be undone.',
            'ಇದು ಎಲ್ಲ ಸ್ಥಳೀಯ ಯೋಜನಾ ಸಂಪಾದನೆಗಳು, ಆರ್ಕೈವ್ ಮತ್ತು ಪರಿಶೀಲನೆ ಗುರುತುಗಳನ್ನು ತೆಗೆದುಹಾಕಿ ಸಂಗ್ರಹಿಸಿದ ಪಟ್ಟಿಯನ್ನು ಪುನಃಸ್ಥಾಪಿಸುತ್ತದೆ. ಇದನ್ನು ರದ್ದುಮಾಡಲಾಗುವುದಿಲ್ಲ.',
          )}
        </p>
      </Modal>
    </section>
  );
}
