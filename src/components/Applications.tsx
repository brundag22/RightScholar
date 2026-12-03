import { ArrowUpDown, ExternalLink, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { daysUntil } from '../engine/matcher';
import { t } from '../i18n/ui';
import {
  APPLICATION_STATUSES,
  type ApplicationRecord,
  type ApplicationStatus,
  type Lang,
  type Scheme,
} from '../types';
import {
  Badge,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  SampleNote,
  StatCard,
  Tabs,
} from './ui';

type FilterKey = 'All' | ApplicationStatus;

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
  const days = daysUntil(deadline);
  return days < 0 ? 'slate' : days <= 14 ? 'amber' : 'emerald';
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

export function Applications() {
  const {
    lang,
    schemes,
    getScheme,
    applications,
    addApplication,
    updateApplication,
    removeApplication,
    recordView,
    logAudit,
  } = useApp();

  const [filter, setFilter] = useState<FilterKey>('All');
  const [sort, setSort] = useState<'updated' | 'deadline'>('updated');
  const [query, setQuery] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [newSchemeId, setNewSchemeId] = useState('');
  const [newReference, setNewReference] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [addError, setAddError] = useState('');

  const [editTarget, setEditTarget] = useState<ApplicationRecord | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editReference, setEditReference] = useState('');
  const [removeTarget, setRemoveTarget] = useState<ApplicationRecord | null>(null);

  const rows = useMemo(() => applications
    .map((application) => ({ application, scheme: getScheme(application.schemeId) }))
    .filter((row): row is { application: ApplicationRecord; scheme: Scheme } => Boolean(row.scheme)),
  [applications, getScheme]);

  const counts = useMemo(() => {
    const result = { All: rows.length } as Record<FilterKey, number>;
    APPLICATION_STATUSES.forEach((status) => { result[status] = 0; });
    rows.forEach(({ application }) => { result[application.status] = (result[application.status] ?? 0) + 1; });
    return result;
  }, [rows]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows
      .filter(({ application }) => filter === 'All' || application.status === filter)
      .filter(({ application, scheme }) => !needle
        || schemeTitle(scheme, lang).toLowerCase().includes(needle)
        || (application.referenceNumber ?? '').toLowerCase().includes(needle))
      .sort((a, b) => sort === 'updated'
        ? new Date(b.application.updatedAt).getTime() - new Date(a.application.updatedAt).getTime()
        : daysUntil(a.scheme.deadline) - daysUntil(b.scheme.deadline));
  }, [rows, filter, query, sort, lang]);

  const availableSchemes = useMemo(() => schemes.filter(
    (scheme) => !applications.some((item) => item.schemeId === scheme.id),
  ), [schemes, applications]);

  const tabItems: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: 'All', label: t(lang, 'all'), count: counts.All },
    ...APPLICATION_STATUSES.map((status) => ({
      key: status as FilterKey,
      label: statusLabel(lang, status),
      count: counts[status],
    })),
  ];

  const openAdd = () => {
    setNewSchemeId(availableSchemes[0]?.id ?? '');
    setNewReference('');
    setNewNotes('');
    setAddError('');
    setAddOpen(true);
  };

  const submitAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newSchemeId) {
      setAddError(t(lang, 'selectScheme'));
      return;
    }
    const record = addApplication(newSchemeId);
    if (!record) {
      setAddError(lang === 'kn'
        ? 'ಈ ಅರ್ಜಿ ಈಗಾಗಲೇ ಟ್ರ್ಯಾಕರ್‍ನಲ್ಲಿದೆ.'
        : 'This application is already in your tracker.');
      return;
    }
    const patch: Partial<ApplicationRecord> = { notes: newNotes.trim() };
    if (newReference.trim()) patch.referenceNumber = newReference.trim();
    updateApplication(record.id, patch);
    logAudit('Added application', getScheme(newSchemeId)?.name ?? newSchemeId);
    setAddOpen(false);
  };

  const openEdit = (record: ApplicationRecord) => {
    setEditTarget(record);
    setEditNotes(record.notes);
    setEditReference(record.referenceNumber ?? '');
  };

  const submitEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editTarget) return;
    updateApplication(editTarget.id, {
      notes: editNotes.trim(),
      referenceNumber: editReference.trim() || undefined,
    });
    logAudit('Edited application', getScheme(editTarget.schemeId)?.name ?? editTarget.schemeId);
    setEditTarget(null);
  };

  const confirmRemove = () => {
    if (!removeTarget) return;
    removeApplication(removeTarget.id);
    logAudit('Removed application', getScheme(removeTarget.schemeId)?.name ?? removeTarget.schemeId);
    setRemoveTarget(null);
  };

  const changeStatus = (record: ApplicationRecord, status: ApplicationStatus) => {
    updateApplication(record.id, { status });
    logAudit('Updated application status', `${getScheme(record.schemeId)?.name ?? record.schemeId}: ${status}`);
  };

  const statusControl = (record: ApplicationRecord, scheme: Scheme) => (
    <select
      value={record.status}
      onChange={(event) => changeStatus(record, event.target.value as ApplicationStatus)}
      className="input-base !w-auto !py-1.5 !text-xs"
      aria-label={`${t(lang, 'updateStatus')} — ${schemeTitle(scheme, lang)}`}
    >
      {APPLICATION_STATUSES.map((status) => (
        <option key={status} value={status}>{statusLabel(lang, status)}</option>
      ))}
    </select>
  );

  const rowActions = (record: ApplicationRecord, scheme: Scheme) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => openEdit(record)}
        className="btn-ghost !px-2 !py-1.5 !text-[11px]"
        aria-label={`${t(lang, 'edit')} — ${schemeTitle(scheme, lang)}`}
      >
        <Pencil size={13} />
      </button>
      <button
        type="button"
        onClick={() => setRemoveTarget(record)}
        className="btn-ghost !px-2 !py-1.5 !text-[11px] hover:!border-rose-300 hover:!text-rose-600"
        aria-label={`${t(lang, 'remove')} — ${schemeTitle(scheme, lang)}`}
      >
        <Trash2 size={13} />
      </button>
      <a
        href={scheme.officialUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-ghost !px-2 !py-1.5 !text-[11px]"
        aria-label={`${t(lang, 'applyNow')} — ${schemeTitle(scheme, lang)}`}
      >
        <ExternalLink size={13} />
      </a>
    </div>
  );

  const openDetails = (scheme: Scheme) => recordView(scheme.id);

  const schemeName = (id: string) => {
    const scheme = getScheme(id);
    return scheme ? schemeTitle(scheme, lang) : id;
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title={t(lang, 'applicationsTitle')}
        subtitle={t(lang, 'applicationsSubtitle')}
        action={(
          <button type="button" onClick={openAdd} className="btn-primary" disabled={availableSchemes.length === 0}>
            <Plus size={16} /> {t(lang, 'newApplication')}
          </button>
        )}
      />

      <SampleNote lang={lang} className="mb-6" />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {APPLICATION_STATUSES.map((status) => (
          <StatCard
            key={status}
            label={statusLabel(lang, status)}
            value={counts[status]}
            tone={STATUS_TONES[status]}
          />
        ))}
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            className="input-base !pl-9"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`${t(lang, 'search')}…`}
            aria-label={t(lang, 'search')}
          />
        </div>
        <div className="flex items-center gap-2">
          <ArrowUpDown size={15} className="text-muted" />
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as 'updated' | 'deadline')}
            className="input-base !w-auto !py-2 !text-xs"
            aria-label={t(lang, 'sort')}
          >
            <option value="updated">{lang === 'kn' ? 'ನವೀಕರಣ' : 'Updated'}</option>
            <option value="deadline">{t(lang, 'sortDeadline')}</option>
          </select>
        </div>
      </div>

      <Tabs items={tabItems} value={filter} onChange={setFilter} />

      {visible.length === 0 ? (
        <EmptyState
          lang={lang}
          title={applications.length === 0 ? t(lang, 'applicationsTitle') : t(lang, 'noResults')}
          description={applications.length === 0 ? t(lang, 'noApplications') : undefined}
          action={applications.length === 0 ? (
            <button type="button" onClick={openAdd} className="btn-primary">
              <Plus size={15} /> {t(lang, 'newApplication')}
            </button>
          ) : undefined}
        />
      ) : (
        <>
          <div className="glass-card hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-muted dark:border-white/10">
                <tr>
                  <th className="p-4">{lang === 'kn' ? 'ಯೋಜನೆ' : 'Scheme'}</th>
                  <th className="p-4">{t(lang, 'benefit')}</th>
                  <th className="p-4">{t(lang, 'deadline')}</th>
                  <th className="p-4">{t(lang, 'status')}</th>
                  <th className="p-4">{t(lang, 'applicationNotes')} / {t(lang, 'referenceNumber')}</th>
                  <th className="p-4">{lang === 'kn' ? 'ದಿನಾಂಕಗಳು' : 'Dates'}</th>
                  <th className="p-4">{t(lang, 'actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {visible.map(({ application, scheme }) => (
                  <tr key={application.id} className="align-top hover:bg-slate-50/70 dark:hover:bg-white/[0.03]">
                    <td className="p-4">
                      <Link
                        to={`/schemes/${scheme.id}`}
                        onClick={() => openDetails(scheme)}
                        className={`font-semibold text-main hover:text-indigo-600 dark:hover:text-indigo-300 ${lang === 'kn' ? 'font-kannada' : ''}`}
                      >
                        {schemeTitle(scheme, lang)}
                      </Link>
                      <p className="mt-1 text-[11px] text-muted">{scheme.provider}</p>
                    </td>
                    <td className="p-4"><Badge tone="indigo">{scheme.benefitLabel[lang]}</Badge></td>
                    <td className="p-4">
                      <span className="text-xs text-main">{scheme.deadline}</span>
                      <p className="mt-1 text-[11px] text-muted">
                        {daysUntil(scheme.deadline) < 0 ? t(lang, 'overdue') : `${daysUntil(scheme.deadline)} ${t(lang, 'daysLeft')}`}
                      </p>
                    </td>
                    <td className="p-4">
                      <div className="space-y-2">
                        <Badge tone={STATUS_TONES[application.status]}>{statusLabel(lang, application.status)}</Badge>
                        <div>{statusControl(application, scheme)}</div>
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="max-w-[220px] text-xs text-muted">{application.notes || '—'}</p>
                      {application.referenceNumber && (
                        <p className="mt-1 text-[11px] font-semibold text-main">{application.referenceNumber}</p>
                      )}
                    </td>
                    <td className="p-4">
                      <p className="text-[11px] text-muted">{t(lang, 'startedOn')}: {formatDate(application.startedAt, lang)}</p>
                      <p className="mt-1 text-[11px] text-muted">{t(lang, 'updatedOn')}: {formatDate(application.updatedAt, lang)}</p>
                      {application.submittedAt && (
                        <p className="mt-1 text-[11px] text-muted">
                          {lang === 'kn' ? 'ಸಲ್ಲಿಕೆ' : 'Submitted'}: {formatDate(application.submittedAt, lang)}
                        </p>
                      )}
                    </td>
                    <td className="p-4">{rowActions(application, scheme)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {visible.map(({ application, scheme }) => (
              <Card key={application.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={`/schemes/${scheme.id}`}
                      onClick={() => openDetails(scheme)}
                      className={`text-sm font-bold text-main hover:text-indigo-600 dark:hover:text-indigo-300 ${lang === 'kn' ? 'font-kannada' : ''}`}
                    >
                      {schemeTitle(scheme, lang)}
                    </Link>
                    <p className="mt-1 text-[11px] text-muted">{scheme.provider}</p>
                  </div>
                  <Badge tone={STATUS_TONES[application.status]}>{statusLabel(lang, application.status)}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="indigo">{t(lang, 'benefit')}: {scheme.benefitLabel[lang]}</Badge>
                  <Badge tone={deadlineTone(scheme.deadline)}>
                    {t(lang, 'deadline')}: {scheme.deadline}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-main">{t(lang, 'applicationNotes')}: </span>
                    <span className="text-muted">{application.notes || '—'}</span>
                  </div>
                  {application.referenceNumber && (
                    <div>
                      <span className="font-semibold text-main">{t(lang, 'referenceNumber')}: </span>
                      <span className="text-muted">{application.referenceNumber}</span>
                    </div>
                  )}
                  <div className="text-[11px] text-muted">
                    {t(lang, 'startedOn')}: {formatDate(application.startedAt, lang)} · {t(lang, 'updatedOn')}: {formatDate(application.updatedAt, lang)}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {statusControl(application, scheme)}
                  {rowActions(application, scheme)}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title={t(lang, 'newApplication')}
        footer={(
          <>
            <button type="button" onClick={() => setAddOpen(false)} className="btn-ghost">{t(lang, 'cancel')}</button>
            <button type="submit" form="add-application-form" className="btn-primary">{t(lang, 'save')}</button>
          </>
        )}
      >
        <form id="add-application-form" onSubmit={submitAdd} className="space-y-4" noValidate>
          <div>
            <label className="field-label" htmlFor="add-application-scheme">{t(lang, 'selectScheme')}</label>
            <select
              id="add-application-scheme"
              className="input-base"
              value={newSchemeId}
              onChange={(event) => setNewSchemeId(event.target.value)}
            >
              <option value="">{t(lang, 'selectScheme')}</option>
              {availableSchemes.map((scheme) => (
                <option key={scheme.id} value={scheme.id}>{schemeTitle(scheme, lang)}</option>
              ))}
            </select>
            {availableSchemes.length === 0 && (
              <p className="mt-1 text-[11px] text-muted">
                {lang === 'kn' ? 'ಎಲ್ಲ ಸಕ್ರಿಯ ಯೋಜನೆಗಳನ್ನು ಈಗಾಗಲೇ ಟ್ರ್ಯಾಕ್ ಮಾಡಲಾಗಿದೆ.' : 'All active schemes are already tracked.'}
              </p>
            )}
          </div>
          <div>
            <label className="field-label" htmlFor="add-application-reference">{t(lang, 'referenceNumber')}</label>
            <input
              id="add-application-reference"
              className="input-base"
              value={newReference}
              onChange={(event) => setNewReference(event.target.value)}
              placeholder="NSP2026-000000"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="add-application-notes">{t(lang, 'applicationNotes')}</label>
            <textarea
              id="add-application-notes"
              className="input-base min-h-[100px]"
              value={newNotes}
              onChange={(event) => setNewNotes(event.target.value)}
              placeholder={t(lang, 'applicationNotesPlaceholder')}
            />
          </div>
          {addError && <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-300">{addError}</p>}
          <SampleNote lang={lang} />
        </form>
      </Modal>

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`${t(lang, 'edit')} — ${editTarget ? schemeName(editTarget.schemeId) : ''}`}
        footer={(
          <>
            <button type="button" onClick={() => setEditTarget(null)} className="btn-ghost">{t(lang, 'cancel')}</button>
            <button type="submit" form="edit-application-form" className="btn-primary">{t(lang, 'save')}</button>
          </>
        )}
      >
        <form id="edit-application-form" onSubmit={submitEdit} className="space-y-4" noValidate>
          <div>
            <label className="field-label" htmlFor="edit-application-reference">{t(lang, 'referenceNumber')}</label>
            <input
              id="edit-application-reference"
              className="input-base"
              value={editReference}
              onChange={(event) => setEditReference(event.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="edit-application-notes">{t(lang, 'applicationNotes')}</label>
            <textarea
              id="edit-application-notes"
              className="input-base min-h-[120px]"
              value={editNotes}
              onChange={(event) => setEditNotes(event.target.value)}
              placeholder={t(lang, 'applicationNotesPlaceholder')}
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        title={t(lang, 'remove')}
        footer={(
          <>
            <button type="button" onClick={() => setRemoveTarget(null)} className="btn-ghost">{t(lang, 'cancel')}</button>
            <button type="button" onClick={confirmRemove} className="btn-primary !bg-rose-600 hover:!bg-rose-700">
              <Trash2 size={14} /> {t(lang, 'remove')}
            </button>
          </>
        )}
      >
        <p className="text-sm text-muted">{t(lang, 'confirmRemove')}</p>
        {removeTarget && (
          <p className="mt-2 text-sm font-semibold text-main">
            {schemeName(removeTarget.schemeId)}
          </p>
        )}
      </Modal>
    </section>
  );
}
