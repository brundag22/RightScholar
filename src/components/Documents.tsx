import { useMemo, useState } from 'react';
import { Building2, Check, FileText, Info, Paperclip, Printer, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { buildChecklist } from '../engine/checklist';
import { t } from '../i18n/ui';
import type { DocOffice, DocRecord, DocumentStatus, Lang } from '../types';
import { Badge, Card, EmptyState, PageHeader, ProgressBar, SampleNote, SectionTitle, StatCard } from './ui';

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Generic, non-authoritative guidance — never claims a government rule. */
function officeGuidance(office: DocOffice, lang: Lang): string {
  if (lang === 'kn') {
    return `${office} ನಲ್ಲಿ ವಿನಂತಿಸಿ; ಗುರುತಿನ ಪುರಾವೆ ಮತ್ತು ಯೋಜನೆಯ ಅರ್ಜಿ ಉಲ್ಲೇಖವನ್ನು ತೆಗೆದುಕೊಂಡು ಹೋಗಿ. ನಿಖರವಾದ ಪ್ರಕ್ರಿಯೆಯನ್ನು ಅಧಿಕೃತ ಪೋರ್ಟಲ್‍ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.`;
  }
  return `Request at ${office}; carry identity proof and scheme application reference. Confirm the exact process on the official portal.`;
}

export function Documents() {
  const { lang, schemes, savedIds, getScheme, documents, setDocument, attachDocument, removeAttachment } = useApp();

  const [selectedIds, setSelectedIds] = useState<string[]>(() => [...savedIds]);
  const [query, setQuery] = useState('');
  const [uploadError, setUploadError] = useState('');

  const c = {
    selectedSchemes: lang === 'kn' ? 'ಆಯ್ಕೆಮಾಡಿದ ಯೋಜನೆಗಳು' : 'Selected schemes',
    addScheme: lang === 'kn' ? 'ಯೋಜನೆ ಸೇರಿಸಿ' : 'Add a scheme',
    clearSelection: lang === 'kn' ? 'ಆಯ್ಕೆ ತೆಗೆದುಹಾಕಿ' : 'Clear selection',
    noSchemesYet: lang === 'kn'
      ? 'ಮೊದಲು ಯೋಜನೆಯನ್ನು ಉಳಿಸಿ ಅಥವಾ ಕೆಳಗಿನ ಪಟ್ಟಿಯಿಂದ ಆಯ್ಕೆಮಾಡಿ.'
      : 'Save a scheme first, or choose one from the list below.',
    ready: lang === 'kn' ? 'ಸಿದ್ಧವಾದವು' : 'Ready documents',
    total: lang === 'kn' ? 'ಒಟ್ಟು ದಾಖಲೆಗಳು' : 'Total documents',
    complete: lang === 'kn' ? 'ಪೂರ್ಣ' : 'Complete',
    readyHint: lang === 'kn'
      ? '"ಲಭ್ಯವಿದೆ" ಅಥವಾ "ಅಪ್‍ಲೋಡ್ ಆಗಿದೆ" ಸ್ಥಿತಿಯ ದಾಖಲೆಗಳು ಸಿದ್ಧವೆಂದು ಎಣಿಸಲಾಗುತ್ತದೆ.'
      : 'Documents marked Available or Uploaded count as ready.',
    attached: lang === 'kn' ? 'ಲಗತ್ತಾದ ಫೈಲ್' : 'Attached file',
    uploadFailed: lang === 'kn'
      ? 'ಫೈಲ್ ಲಗತ್ತಿಸಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
      : 'Could not attach this file. Please try again.',
    emptyDescription: lang === 'kn'
      ? 'ದಾಖಲೆ ಪಟ್ಟಿ ರಚಿಸಲು ಯೋಜನೆಗಳನ್ನು ಉಳಿಸಿ ಅಥವಾ ಮೇಲಿನ ಹುಡುಕಾಟದಿಂದ ಯೋಜನೆಯನ್ನು ಸೇರಿಸಿ.'
      : 'Save schemes or add one from the search above to build a document checklist.',
  };

  const groups = useMemo(() => buildChecklist(selectedIds, schemes), [selectedIds, schemes]);

  const docById = useMemo(
    () => new Map<string, DocRecord>(documents.map((doc) => [doc.docId, doc] as const)),
    [documents],
  );

  const savedSchemes = useMemo(
    () => savedIds.flatMap((id) => {
      const scheme = getScheme(id);
      return scheme ? [scheme] : [];
    }),
    [savedIds, getScheme],
  );

  const searchable = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return schemes.filter((scheme) =>
      !needle ||
      scheme.name.toLowerCase().includes(needle) ||
      scheme.name_kn.includes(needle) ||
      scheme.ministry_or_department.toLowerCase().includes(needle) ||
      scheme.portal_name.toLowerCase().includes(needle));
  }, [schemes, query]);

  const allDocs = groups.flatMap((group) => group.documents);
  const done = allDocs.filter((doc) => {
    const status = docById.get(doc.id)?.status ?? 'not_started';
    return status === 'available' || status === 'uploaded';
  }).length;
  const total = allDocs.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  function toggleScheme(id: string) {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title={t(lang, 'documentsTitle')}
        subtitle={t(lang, 'documentsSubtitle')}
        action={(
          <button type="button" onClick={() => window.print()} className="btn-ghost no-print">
            <Printer size={15} /> {t(lang, 'print')}
          </button>
        )}
      />

      <Card className="mb-6">
        <SectionTitle title={t(lang, 'schemeChecklist')} subtitle={c.selectedSchemes} />
        <div className="flex flex-wrap gap-2" aria-label={c.selectedSchemes}>
          {savedSchemes.length === 0 && <p className="text-xs text-muted">{c.noSchemesYet}</p>}
          {savedSchemes.map((scheme) => {
            const active = selectedIds.includes(scheme.id);
            return (
              <button
                key={scheme.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleScheme(scheme.id)}
                className={`chip ${active ? '!border-emerald-400 !bg-emerald-50 !text-emerald-800 dark:!bg-emerald-400/10 dark:!text-emerald-200' : 'opacity-80'}`}
              >
                {active && <Check size={12} />}
                {lang === 'kn' ? scheme.name_kn : scheme.name}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-white/10 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t(lang, 'schemesSearch')}
              aria-label={t(lang, 'schemesSearch')}
              className="input-base !pl-9"
            />
          </div>
          <select
            value=""
            aria-label={c.addScheme}
            onChange={(event) => {
              const id = event.target.value;
              if (id) {
                setUploadError('');
                setSelectedIds((prev) => prev.includes(id) ? prev : [...prev, id]);
              }
            }}
            className="input-base sm:w-64"
          >
            <option value="" disabled>{c.addScheme}</option>
            {searchable.filter((scheme) => !selectedIds.includes(scheme.id)).map((scheme) => (
              <option key={scheme.id} value={scheme.id}>
                {lang === 'kn' ? scheme.name_kn : scheme.name}
              </option>
            ))}
          </select>
        </div>

        {selectedIds.length > 0 && (
          <button type="button" onClick={() => setSelectedIds([])} className="btn-ghost no-print mt-3 !py-1.5 !text-xs">
            {t(lang, 'clearAll')} · {c.clearSelection}
          </button>
        )}
      </Card>

      {uploadError && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-400/20 dark:bg-rose-400/5 dark:text-rose-200">
          {uploadError}
        </p>
      )}

      <Card className="mb-6">
        <SectionTitle title={t(lang, 'readiness')} subtitle={c.readyHint} />
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label={c.ready} value={done} tone="emerald" />
          <StatCard label={c.total} value={total} tone="indigo" />
          <StatCard label={c.complete} value={`${percent}%`} tone="navy" />
        </div>
        <ProgressBar value={percent} tone="emerald" className="mt-5" />
      </Card>

      {groups.length === 0 ? (
        <EmptyState
          lang={lang}
          title={t(lang, 'noDocumentsSelected')}
          description={c.emptyDescription}
          action={<Link to="/schemes" className="btn-primary">{t(lang, 'navSchemes')}</Link>}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {groups.map((group) => (
            <Card key={group.office} className="flex flex-col">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <Building2 size={15} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-main">{group.office}</h2>
                  <p className="text-[11px] text-muted">{t(lang, 'issuingOffice')}</p>
                </div>
                <Badge className="ml-auto">{group.documents.length}</Badge>
              </div>

              <ul className="space-y-3">
                {group.documents.map((doc) => {
                  const record = docById.get(doc.id);
                  const status: DocumentStatus = record?.status ?? 'not_started';
                  const isReady = status === 'available' || status === 'uploaded';
                  return (
                    <li key={doc.id} className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-sm font-semibold text-main">
                            <FileText size={14} className="shrink-0 text-indigo-500" />
                            {doc.name[lang]}
                          </p>
                          {doc.note && <p className="mt-1 text-[11px] leading-relaxed text-muted">{doc.note[lang]}</p>}
                        </div>
                        {isReady && (
                          <Badge tone="emerald">
                            {status === 'uploaded' ? t(lang, 'docUploaded') : t(lang, 'docAvailable')}
                          </Badge>
                        )}
                      </div>

                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        <div>
                          <label className="field-label !mb-1" htmlFor={`status-${doc.id}`}>
                            {t(lang, 'documentStatus')}
                          </label>
                          <select
                            id={`status-${doc.id}`}
                            value={status}
                            onChange={(event) => setDocument(doc.id, { status: event.target.value as DocumentStatus })}
                            className="input-base no-print py-1.5 text-xs"
                          >
                            <option value="not_started">{t(lang, 'docNotStarted')}</option>
                            <option value="available">{t(lang, 'docAvailable')}</option>
                            <option value="uploaded">{t(lang, 'docUploaded')}</option>
                          </select>
                        </div>
                        <div>
                          <label className="field-label !mb-1" htmlFor={`file-${doc.id}`}>
                            {t(lang, 'chooseFile')}
                          </label>
                          <input
                            id={`file-${doc.id}`}
                            type="file"
                            aria-label={`${t(lang, 'chooseFile')} — ${doc.name[lang]}`}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (!file) return;
                              setUploadError('');
                              void attachDocument(doc.id, file).catch(() => setUploadError(c.uploadFailed));
                              event.target.value = '';
                            }}
                            className="input-base no-print w-full px-2 py-1.5 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 dark:file:bg-indigo-500/15 dark:file:text-indigo-200"
                          />
                        </div>
                      </div>

                      {record?.fileName && (
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                          <Paperclip size={12} className="shrink-0" />
                          <span className="font-medium text-muted">{c.attached}:</span>
                          <span className="max-w-full truncate font-medium text-main">{record.fileName}</span>
                          {record.fileSize !== undefined && <span>{formatSize(record.fileSize)}</span>}
                          <button
                            type="button"
                            onClick={() => removeAttachment(doc.id)}
                            aria-label={`${t(lang, 'removeFile')} — ${doc.name[lang]}`}
                            className="btn-ghost no-print !px-2 !py-1 !text-[11px]"
                          >
                            <Trash2 size={12} /> {t(lang, 'removeFile')}
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>

              <details className="mt-4 border-t border-slate-200 pt-3 dark:border-white/10">
                <summary className="cursor-pointer text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                  {t(lang, 'documentInstructions')}
                </summary>
                <div className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-muted">
                  <p>{officeGuidance(group.office, lang)}</p>
                  {group.documents.filter((doc) => doc.note).map((doc) => (
                    <p key={doc.id}>
                      <span className="font-semibold text-main">{doc.name[lang]}:</span> {doc.note?.[lang]}
                    </p>
                  ))}
                </div>
              </details>
            </Card>
          ))}
        </div>
      )}

      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        <p className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white/60 px-3 py-2.5 text-[11px] leading-relaxed text-muted dark:border-white/10 dark:bg-white/[0.03]">
          <Info size={14} className="mt-0.5 shrink-0" />
          {t(lang, 'localFileNote')}
        </p>
        <SampleNote lang={lang} />
      </div>
    </section>
  );
}
