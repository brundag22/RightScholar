import { useMemo, useState, type FormEvent } from 'react';
import { Bell, CalendarClock, Check, CheckCheck, Clock, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { daysUntil, deadlineStatus } from '../engine/matcher';
import { t } from '../i18n/ui';
import type { Lang, NotificationRecord } from '../types';
import { Badge, Card, EmptyState, PageHeader, SampleNote, SectionTitle, StatCard, Tabs } from './ui';

type TabKey = 'all' | 'unread' | 'deadline' | 'reminder';

function dueLabel(dueDate: string | undefined, lang: Lang): string | null {
  if (!dueDate) return null;
  const days = daysUntil(dueDate);
  if (days < 0) return t(lang, 'overdue');
  if (days === 0) return lang === 'kn' ? 'ಇಂದು ಗಡುವು' : 'Due today';
  return `${days} ${t(lang, 'daysLeft')}`;
}

function kindLabel(kind: NotificationRecord['kind'], lang: Lang): string {
  if (kind === 'deadline') return t(lang, 'deadline');
  if (kind === 'reminder') return lang === 'kn' ? 'ಜ್ಞಾಪನೆ' : 'Reminder';
  if (kind === 'application') return lang === 'kn' ? 'ಅರ್ಜಿ' : 'Application';
  return lang === 'kn' ? 'ವ್ಯವಸ್ಥೆ' : 'System';
}

function kindTone(kind: NotificationRecord['kind']): 'amber' | 'indigo' | 'emerald' | 'slate' {
  if (kind === 'deadline') return 'amber';
  if (kind === 'reminder') return 'indigo';
  if (kind === 'application') return 'emerald';
  return 'slate';
}

export function Notifications() {
  const {
    lang, schemes, savedIds, applications, getScheme, notifications,
    markNotificationRead, markAllRead, dismissNotification, clearNotifications, addReminder,
  } = useApp();

  const [tab, setTab] = useState<TabKey>('all');
  const [schemeId, setSchemeId] = useState<string>(() => savedIds[0] ?? schemes[0]?.id ?? '');
  const [days, setDays] = useState('7');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const c = {
    unread: lang === 'kn' ? 'ಓದಲಾಗದವು' : 'Unread',
    deadlines: lang === 'kn' ? 'ಗಡುವುಗಳು' : 'Deadlines',
    reminders: lang === 'kn' ? 'ಜ್ಞಾಪನೆಗಳು' : 'Reminders',
    markRead: lang === 'kn' ? 'ಓದಲಾಗಿದೆ ಎಂದು ಗುರುತಿಸಿ' : 'Mark as read',
    dismiss: lang === 'kn' ? 'ತೆಗೆದುಹಾಕಿ' : 'Dismiss',
    unreadNotifications: lang === 'kn' ? 'ಓದಲಾಗದ ಅಧಿಸೂಚನೆಗಳು' : 'Unread notifications',
    newReminder: lang === 'kn' ? 'ಹೊಸ ಜ್ಞಾಪನೆ' : 'New reminder',
    chooseScheme: lang === 'kn' ? 'ಯೋಜನೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.' : 'Choose a scheme first.',
    badDays: lang === 'kn' ? '1 ರಿಂದ 60 ದಿನಗಳ ನಡುವಿನ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.' : 'Enter a whole number between 1 and 60.',
    autoNote: lang === 'kn'
      ? 'ಉಳಿಸಿದ ಯೋಜನೆಗಳು ಮತ್ತು ಅರ್ಜಿಗಳ ಗಡುವಿನ 30 ದಿನಗಳೊಳಗೆ ಗಡುವು ಎಚ್ಚರಿಕೆಗಳು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ರಚಿಸಲ್ಪಡುತ್ತವ.'
      : 'Deadline alerts are generated automatically within 30 days of a deadline for saved schemes and applications.',
    nothingInTab: lang === 'kn' ? 'ಈ ವಿಭಾಗದಲ್ಲಿ ಅಧಿಸೂಚನೆಗಳಿಲ್ಲ.' : 'No notifications in this tab.',
    savedTag: t(lang, 'bookmarked'),
  };

  const unreadCount = notifications.filter((note) => !note.read).length;
  const deadlineCount = notifications.filter((note) => note.kind === 'deadline').length;
  const reminderCount = notifications.filter((note) => note.kind === 'reminder').length;

  const visible = useMemo(() => {
    const filtered = notifications.filter((note) => {
      if (tab === 'unread') return !note.read;
      if (tab === 'deadline') return note.kind === 'deadline';
      if (tab === 'reminder') return note.kind === 'reminder';
      return true;
    });
    return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [notifications, tab]);

  const savedSchemeIds = new Set(savedIds);

  const reminderSchemes = useMemo(() => {
    const saved = savedIds.flatMap((id) => {
      const scheme = getScheme(id);
      return scheme ? [scheme] : [];
    });
    const seen = new Set(saved.map((scheme) => scheme.id));
    return [...saved, ...schemes.filter((scheme) => !seen.has(scheme.id))];
  }, [savedIds, schemes, getScheme]);

  /** Upcoming deadlines derived locally from saved schemes and applications. */
  const upcoming = useMemo(() => {
    const ids = new Set<string>([...savedIds, ...applications.map((item) => item.schemeId)]);
    return Array.from(ids)
      .flatMap((id) => {
        const scheme = getScheme(id);
        if (!scheme) return [];
        const days = daysUntil(scheme.deadline);
        if (days < 0) return [];
        return [{ scheme, days }];
      })
      .sort((a, b) => a.days - b.days)
      .slice(0, 6);
  }, [savedIds, applications, getScheme]);

  function submitReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(days);
    if (!schemeId) {
      setError(c.chooseScheme);
      setConfirmation('');
      return;
    }
    if (!Number.isInteger(value) || value < 1 || value > 60) {
      setError(c.badDays);
      setConfirmation('');
      return;
    }
    const name = getScheme(schemeId)?.name ?? schemeId;
    addReminder(schemeId, value);
    setError('');
    setConfirmation(lang === 'kn'
      ? `${name}: ${value} ದಿನಗಳ ಮೊದಲು ಜ್ಞಾಪನೆ ಸೇರಿಸಲಾಗಿದೆ.`
      : `${name}: reminder set ${value} day${value === 1 ? '' : 's'} before the deadline.`);
  }

  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: 'all', label: t(lang, 'all'), count: notifications.length },
    { key: 'unread', label: c.unread, count: unreadCount },
    { key: 'deadline', label: c.deadlines, count: deadlineCount },
    { key: 'reminder', label: c.reminders, count: reminderCount },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <PageHeader
        title={t(lang, 'notificationsTitle')}
        subtitle={t(lang, 'notificationsSubtitle')}
        action={(
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={markAllRead}
              disabled={unreadCount === 0}
              className="btn-ghost"
            >
              <CheckCheck size={15} /> {t(lang, 'markAllRead')}
            </button>
            <button
              type="button"
              onClick={clearNotifications}
              disabled={notifications.length === 0}
              className="btn-ghost"
            >
              <Trash2 size={15} /> {t(lang, 'clearAll')}
            </button>
          </div>
        )}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label={c.unreadNotifications} value={unreadCount} icon={<Bell size={18} />} tone="indigo" />
        <StatCard label={t(lang, 'deadline')} value={deadlineCount} icon={<CalendarClock size={18} />} tone="amber" />
        <StatCard label={c.reminders} value={reminderCount} icon={<Clock size={18} />} tone="emerald" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <div className="min-w-0">
          <Tabs<TabKey> items={tabs} value={tab} onChange={setTab} />

          {notifications.length === 0 ? (
            <EmptyState
              lang={lang}
              title={t(lang, 'noNotifications')}
              action={<Link to="/schemes" className="btn-primary">{t(lang, 'navSchemes')}</Link>}
            />
          ) : visible.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted">{c.nothingInTab}</Card>
          ) : (
            <div className="space-y-3">
              {visible.map((note) => {
                const scheme = note.schemeId ? getScheme(note.schemeId) : undefined;
                const due = dueLabel(note.dueDate, lang);
                return (
                  <Card key={note.id} className={note.read ? '' : 'border-indigo-300 dark:border-indigo-400/30'}>
                    <div className="flex flex-wrap items-start gap-3">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        note.kind === 'deadline'
                          ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300'
                          : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                      }`}>
                        {note.kind === 'deadline' ? <CalendarClock size={17} /> : <Bell size={17} />}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-main">{note.title}</h3>
                          <Badge tone={kindTone(note.kind)}>{kindLabel(note.kind, lang)}</Badge>
                          {!note.read && <Badge tone="indigo">{c.unread}</Badge>}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-muted">{note.body}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                          {note.dueDate && (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock size={12} />
                              {note.dueDate} · {due}
                            </span>
                          )}
                          {scheme && (
                            <Link
                              to={`/schemes/${scheme.id}`}
                              className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline dark:text-emerald-300"
                            >
                              {t(lang, 'viewDetails')} <ExternalLink size={12} />
                            </Link>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {!note.read && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(note.id)}
                            aria-label={`${c.markRead}: ${note.title}`}
                            className="btn-ghost !px-2 !py-1.5 !text-xs"
                          >
                            <Check size={13} /> {c.markRead}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => dismissNotification(note.id)}
                          aria-label={`${c.dismiss}: ${note.title}`}
                          className="btn-ghost !px-2 !py-1.5 !text-xs"
                        >
                          <Trash2 size={13} />
                          <span className="sr-only">{c.dismiss}</span>
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <SectionTitle title={t(lang, 'addReminder')} subtitle={c.newReminder} />
            <form onSubmit={submitReminder} noValidate className="space-y-4">
              <div>
                <label className="field-label" htmlFor="reminder-scheme">{t(lang, 'selectScheme')}</label>
                <select
                  id="reminder-scheme"
                  value={schemeId}
                  onChange={(event) => {
                    setSchemeId(event.target.value);
                    setConfirmation('');
                    setError('');
                  }}
                  className="input-base"
                >
                  <option value="">{t(lang, 'selectScheme')}</option>
                  {reminderSchemes.map((scheme) => (
                    <option key={scheme.id} value={scheme.id}>
                      {lang === 'kn' ? scheme.name_kn : scheme.name}
                      {savedSchemeIds.has(scheme.id) ? ` · ${c.savedTag}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="reminder-days">{t(lang, 'reminderDays')}</label>
                <input
                  id="reminder-days"
                  type="number"
                  min={1}
                  max={60}
                  step={1}
                  value={days}
                  onChange={(event) => {
                    setDays(event.target.value);
                    setConfirmation('');
                    setError('');
                  }}
                  className="input-base"
                />
              </div>
              {error && <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-300">{error}</p>}
              {confirmation && (
                <p role="status" aria-live="polite" className="flex items-start gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-300">
                  <Check size={13} className="mt-0.5 shrink-0" /> {confirmation}
                </p>
              )}
              <button type="submit" className="btn-primary w-full sm:w-auto">
                <Plus size={15} /> {t(lang, 'addReminder')}
              </button>
            </form>
          </Card>

          <Card>
            <SectionTitle title={t(lang, 'upcomingDeadlines')} subtitle={c.autoNote} />
            {upcoming.length === 0 ? (
              <p className="text-xs text-muted">{t(lang, 'noDeadlines')}</p>
            ) : (
              <ul className="space-y-2">
                {upcoming.map(({ scheme, days: remaining }) => (
                  <li key={scheme.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-2.5 dark:border-white/10">
                    <Link
                      to={`/schemes/${scheme.id}`}
                      className="min-w-0 flex-1 truncate text-xs font-semibold text-main hover:text-emerald-600 hover:underline dark:hover:text-emerald-300"
                    >
                      {lang === 'kn' ? scheme.name_kn : scheme.name}
                    </Link>
                    <Badge tone={deadlineStatus(scheme.deadline) === 'CLOSED'
                      ? 'slate'
                      : deadlineStatus(scheme.deadline) === 'CLOSING SOON' ? 'amber' : 'emerald'}>
                      {scheme.deadline}
                    </Badge>
                    <span className="text-[11px] text-muted">
                      {remaining === 0 ? (lang === 'kn' ? 'ಇಂದು' : 'today') : `${remaining} ${t(lang, 'daysLeft')}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <SampleNote lang={lang} />
        </div>
      </div>
    </section>
  );
}
