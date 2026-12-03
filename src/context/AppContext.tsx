import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { SCHEMES } from '../data/schemes';
import { daysUntil } from '../engine/matcher';
import {
  cloudEnabled,
  cloudPullOverrides,
  cloudPullSnapshot,
  cloudPullTickets,
  cloudPushOverride,
  cloudPushSnapshot,
  cloudPushTicket,
  cloudRemoveDocument,
  cloudSession,
  cloudSignIn,
  cloudSignOut,
  cloudSignUp,
  cloudUploadDocument,
  type CloudUser,
} from '../db/cloud';
import { db, getStored, setStored } from '../db/persistence';
import { t } from '../i18n/ui';
import type {
  ApplicationRecord,
  AuditRecord,
  DocRecord,
  Lang,
  NotificationRecord,
  RecentRecord,
  Scheme,
  SchemeOverride,
  StudentProfile,
  SupportTicket,
} from '../types';

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;

export interface AppUser extends CloudUser {}

interface AppContextValue {
  ready: boolean;
  mode: 'demo' | 'cloud';
  lang: Lang;
  setLang: (lang: Lang) => void;
  isDark: boolean;
  toggleTheme: () => void;

  user: AppUser | null;
  authLoading: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signInDemo: (role: 'student' | 'admin') => void;
  signOut: () => Promise<void>;
  syncError: string | null;

  profile: StudentProfile;
  setProfile: (next: StudentProfile | ((prev: StudentProfile) => StudentProfile)) => void;
  profileComplete: boolean;

  schemes: Scheme[];
  allSchemes: Scheme[];
  getScheme: (id: string) => Scheme | undefined;
  isArchived: (id: string) => boolean;
  isVerified: (id: string) => boolean;

  savedIds: string[];
  toggleSave: (id: string) => void;

  applications: ApplicationRecord[];
  addApplication: (schemeId: string) => ApplicationRecord | null;
  updateApplication: (id: string, patch: Partial<ApplicationRecord>) => void;
  removeApplication: (id: string) => void;

  documents: DocRecord[];
  setDocument: (docId: string, patch: Partial<DocRecord>) => void;
  attachDocument: (docId: string, file: File) => Promise<void>;
  removeAttachment: (docId: string) => void;

  notifications: NotificationRecord[];
  markNotificationRead: (id: string) => void;
  markAllRead: () => void;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;
  addReminder: (schemeId: string, daysBefore: number) => void;

  recent: RecentRecord[];
  recordView: (schemeId: string) => void;
  clearRecent: () => void;

  tickets: SupportTicket[];
  addTicket: (subject: string, message: string) => void;
  updateTicket: (id: string, patch: Partial<SupportTicket>) => void;

  overrides: SchemeOverride[];
  saveSchemeOverride: (scheme: Scheme, options?: { archived?: boolean; verified?: boolean }) => void;
  archiveScheme: (id: string, archived: boolean) => void;
  resetOverrides: () => void;
  audit: AuditRecord[];
  logAudit: (action: string, target: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState<Lang>('en');
  const [isDark, setIsDark] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [profile, setProfileState] = useState<StudentProfile>({});
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [documents, setDocuments] = useState<DocRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [recent, setRecent] = useState<RecentRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [overrides, setOverrides] = useState<SchemeOverride[]>([]);
  const [audit, setAudit] = useState<AuditRecord[]>([]);
  const hydrated = useRef(false);
  const pushTimer = useRef<number | null>(null);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    void setStored('lang', next);
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((value) => {
      void setStored('dark', !value);
      return !value;
    });
  }, []);

  const setProfile = useCallback((next: StudentProfile | ((prev: StudentProfile) => StudentProfile)) => {
    setProfileState((prev) => (typeof next === 'function' ? next(prev) : next));
  }, []);

  // ---------------------------------------------------------------- hydration
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [storedLang, storedDark, storedProfile, storedSaved, apps, docs, notes, viewed, savedTickets, savedOverrides, savedAudit] =
          await Promise.all([
            getStored<Lang>('lang', 'en'),
            getStored<boolean>('dark', false),
            getStored<StudentProfile>('profile', {}),
            getStored<string[]>('selected-schemes', []),
            db.applications.toArray(),
            db.documents.toArray(),
            db.notifications.toArray(),
            db.recent.toArray(),
            db.support.toArray(),
            db.overrides.toArray(),
            db.audit.toArray(),
          ]);
        if (!alive) return;
        setLangState(storedLang);
        setIsDark(storedDark);
        setProfileState(storedProfile);
        setSavedIds(storedSaved);
        setApplications(apps);
        setDocuments(docs);
        setNotifications(notes);
        setRecent(viewed);
        setTickets(savedTickets);
        setOverrides(savedOverrides);
        setAudit(savedAudit);

        const session = await cloudSession();
        if (!alive) return;
        setUser(session);
        setAuthError(null);
        if (session) {
          const [snapshot, cloudOverrides, cloudTickets] = await Promise.all([
            cloudPullSnapshot(session.id),
            session.role === 'admin' ? cloudPullOverrides() : Promise.resolve([]),
            cloudPullTickets(session.id, session.role === 'admin'),
          ]);
          if (!alive) return;
          if (snapshot) {
            if (snapshot.profile && Object.keys(snapshot.profile).length) setProfileState(snapshot.profile);
            if (Array.isArray(snapshot.savedIds)) setSavedIds(snapshot.savedIds);
            if (Array.isArray(snapshot.applications)) setApplications(snapshot.applications);
            if (Array.isArray(snapshot.documents)) setDocuments(snapshot.documents);
            if (Array.isArray(snapshot.notifications)) setNotifications(snapshot.notifications);
            if (Array.isArray(snapshot.recent)) setRecent(snapshot.recent);
          }
          if (cloudOverrides.length) setOverrides(cloudOverrides);
          if (cloudTickets.length) setTickets((prev) => {
            const ids = new Set(cloudTickets.map((item: SupportTicket) => item.id));
            return [...cloudTickets, ...prev.filter((item: SupportTicket) => !ids.has(item.id))];
          });
        }
      } catch {
        if (alive) setSyncError('Local storage is unavailable — changes will last for this session only.');
      } finally {
        if (alive) {
          setReady(true);
          hydrated.current = true;
          setAuthLoading(false);
        }
      }
    };
    void load();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.lang = lang;
  }, [isDark, lang]);

  // ------------------------------------------------------------ local writes
  useEffect(() => { if (hydrated.current) void setStored('profile', profile); }, [profile]);
  useEffect(() => { if (hydrated.current) void setStored('selected-schemes', savedIds); }, [savedIds]);
  useEffect(() => { if (hydrated.current) void db.applications.bulkPut(applications).catch(() => undefined); }, [applications]);
  useEffect(() => { if (hydrated.current) void db.notifications.bulkPut(notifications).catch(() => undefined); }, [notifications]);
  useEffect(() => { if (hydrated.current) void db.recent.bulkPut(recent).catch(() => undefined); }, [recent]);
  useEffect(() => { if (hydrated.current) void db.support.bulkPut(tickets).catch(() => undefined); }, [tickets]);
  useEffect(() => { if (hydrated.current) void db.overrides.bulkPut(overrides).catch(() => undefined); }, [overrides]);
  useEffect(() => { if (hydrated.current) void db.audit.bulkPut(audit).catch(() => undefined); }, [audit]);
  useEffect(() => {
    if (!hydrated.current) return;
    void db.documents.clear().then(() => db.documents.bulkPut(
      documents.map((doc) => ({
        id: doc.id,
        docId: doc.docId,
        status: doc.status,
        fileName: doc.fileName,
        fileSize: doc.fileSize,
        mimeType: doc.mimeType,
        uploadedAt: doc.uploadedAt,
        note: doc.note,
      })),
    )).catch(() => undefined);
  }, [documents]);

  // ------------------------------------------------------------------ schemes
  const allSchemes = useMemo(() => {
    const overridesById = new Map(overrides.map((item) => [item.id, item]));
    const base = SCHEMES.map((scheme) => {
      const override = overridesById.get(scheme.id);
      if (!override) return scheme;
      return { ...scheme, ...override.scheme, last_verified_at: override.scheme.last_verified_at, verifiedOn: override.scheme.last_verified_at };
    });
    // Administrator-created schemes live only as overrides and must be visible
    // to students too (while respecting the archived flag below).
    const additions = overrides
      .filter((item) => !SCHEMES.some((scheme) => scheme.id === item.id))
      .map((item) => item.scheme);
    return [...base, ...additions];
  }, [overrides]);

  const schemes = useMemo(() => {
    const archived = new Set(overrides.filter((item) => item.archived).map((item) => item.id));
    return allSchemes.filter((scheme) => !archived.has(scheme.id));
  }, [allSchemes, overrides]);

  const getScheme = useCallback((id: string) => schemes.find((scheme) => scheme.id === id) ?? allSchemes.find((scheme) => scheme.id === id), [schemes, allSchemes]);
  const isArchived = useCallback((id: string) => Boolean(overrides.find((item) => item.id === id)?.archived), [overrides]);
  const isVerified = useCallback((id: string) => Boolean(overrides.find((item) => item.id === id)?.verified), [overrides]);

  // --------------------------------------------------------------- auth flows
  const signInDemo = useCallback((role: 'student' | 'admin') => {
    setAuthError(null);
    setUser({
      id: role === 'admin' ? 'demo-admin' : 'demo-student',
      email: role === 'admin' ? 'admin@demo.rightscholar.local' : 'student@demo.rightscholar.local',
      role,
      name: role === 'admin' ? 'Demo Administrator' : 'Demo Student',
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    if (!cloudEnabled) throw new Error(t(lang, 'cloudUnavailable'));
    try {
      setAuthLoading(true);
      const next = await cloudSignIn(email, password);
      setUser(next);
      const [snapshot, cloudOverrides, cloudTickets] = await Promise.all([
        cloudPullSnapshot(next.id),
        next.role === 'admin' ? cloudPullOverrides() : Promise.resolve([]),
        cloudPullTickets(next.id, next.role === 'admin'),
      ]);
      if (snapshot) {
        if (snapshot.profile) setProfileState(snapshot.profile);
        if (snapshot.savedIds) setSavedIds(snapshot.savedIds);
        if (snapshot.applications) setApplications(snapshot.applications);
        if (snapshot.documents) setDocuments(snapshot.documents);
        if (snapshot.notifications) setNotifications(snapshot.notifications);
        if (snapshot.recent) setRecent(snapshot.recent);
      }
      if (cloudOverrides.length) setOverrides(cloudOverrides);
      if (cloudTickets.length) setTickets(cloudTickets);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Sign-in failed.');
      throw error;
    } finally {
      setAuthLoading(false);
    }
  }, [lang]);

  const signUp = useCallback(async (email: string, password: string, name: string) => {
    setAuthError(null);
    if (!cloudEnabled) throw new Error(t(lang, 'cloudUnavailable'));
    try {
      setAuthLoading(true);
      const next = await cloudSignUp(email, password, name);
      setUser(next);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Sign-up failed.');
      throw error;
    } finally {
      setAuthLoading(false);
    }
  }, [lang]);

  const signOut = useCallback(async () => {
    await cloudSignOut().catch(() => undefined);
    setUser(null);
  }, []);

  // ------------------------------------------------------------- cloud writes
  useEffect(() => {
    if (!hydrated.current || !user || user.id.startsWith('demo-') || !cloudEnabled) return;
    if (pushTimer.current) window.clearTimeout(pushTimer.current);
    pushTimer.current = window.setTimeout(() => {
      const snapshot = {
        profile,
        savedIds,
        applications,
        documents: documents.map((doc) => ({
          ...doc,
          previewUrl: undefined,
          fileSize: doc.fileSize ?? 0,
        })),
        notifications,
        recent,
        updatedAt: new Date().toISOString(),
      };
      void cloudPushSnapshot(user.id, snapshot).then(() => setSyncError(null)).catch(() => setSyncError('Cloud sync failed. Your changes are still saved on this device.'));
    }, 1200);
    return () => { if (pushTimer.current) window.clearTimeout(pushTimer.current); };
  }, [user, profile, savedIds, applications, documents, notifications, recent]);

  // --------------------------------------------------------------- saved schemes
  const toggleSave = useCallback((id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }, []);

  // --------------------------------------------------------------- applications
  const addApplication = useCallback((schemeId: string) => {
    if (applications.some((item) => item.schemeId === schemeId)) return null;
    const now = new Date().toISOString();
    const record: ApplicationRecord = {
      id: uid(),
      schemeId,
      status: 'Not Applied',
      notes: '',
      startedAt: now,
      updatedAt: now,
    };
    setApplications((prev) => [...prev, record]);
    return record;
  }, [applications]);

  const updateApplication = useCallback((id: string, patch: Partial<ApplicationRecord>) => {
    setApplications((prev) => prev.map((item) => item.id === id
      ? {
          ...item,
          ...patch,
          updatedAt: new Date().toISOString(),
          submittedAt: patch.status === 'Submitted' ? (patch.submittedAt ?? new Date().toISOString()) : item.submittedAt,
        }
      : item));
  }, []);

  const removeApplication = useCallback((id: string) => {
    setApplications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // ------------------------------------------------------------------ documents
  const setDocument = useCallback((docId: string, patch: Partial<DocRecord>) => {
    setDocuments((prev) => {
      const existing = prev.find((item) => item.docId === docId);
      const record: DocRecord = {
        id: existing?.id ?? uid(),
        docId,
        status: existing?.status ?? 'not_started',
        ...patch,
      };
      return existing ? prev.map((item) => (item.docId === docId ? record : item)) : [...prev, record];
    });
  }, []);

  const attachDocument = useCallback(async (docId: string, file: File) => {
    let remotePath: string | undefined;
    if (user && !user.id.startsWith('demo-') && cloudEnabled) {
      remotePath = await cloudUploadDocument(user.id, docId, file) ?? undefined;
    }
    const previewUrl = URL.createObjectURL(file);
    setDocument(docId, {
      status: 'uploaded',
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      uploadedAt: new Date().toISOString(),
      previewUrl,
      note: remotePath ? `cloud:${remotePath}` : undefined,
    });
  }, [user, setDocument]);

  const removeAttachment = useCallback((docId: string) => {
    const record = documents.find((item) => item.docId === docId);
    if (record?.note?.startsWith('cloud:')) void cloudRemoveDocument(record.note.slice(6)).catch(() => undefined);
    if (record?.previewUrl) URL.revokeObjectURL(record.previewUrl);
    setDocument(docId, { status: 'available', fileName: undefined, fileSize: undefined, mimeType: undefined, uploadedAt: undefined, previewUrl: undefined, note: undefined });
  }, [documents, setDocument]);

  // -------------------------------------------------------------- notifications
  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((item) => item.id === id ? { ...item, read: true } : item));
  }, []);
  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);
  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);
  const clearNotifications = useCallback(() => setNotifications([]), []);
  const addReminder = useCallback((schemeId: string, daysBefore: number) => {
    const scheme = getScheme(schemeId);
    if (!scheme) return;
    setNotifications((prev) => {
      if (prev.some((item) => item.id === `${schemeId}-custom`)) return prev;
      return [...prev, {
        id: `${schemeId}-custom`,
        kind: 'reminder',
        title: `${scheme.name} reminder`,
        body: `Reminder set ${daysBefore} days before the deadline (${scheme.deadline}).`,
        schemeId,
        dueDate: scheme.deadline,
        createdAt: new Date().toISOString(),
        read: false,
      }];
    });
  }, [getScheme]);

  /** Deterministic deadline reminders from saved schemes and active applications. */
  useEffect(() => {
    if (!hydrated.current) return;
    const relevant = new Set<string>([...savedIds, ...applications.map((item) => item.schemeId)]);
    setNotifications((prev) => {
      let changed = false;
      const next = [...prev];
      relevant.forEach((id) => {
        const scheme = getScheme(id);
        if (!scheme) return;
        const days = daysUntil(scheme.deadline);
        if (days < 0 || days > 30) return;
        const noteId = `${id}-deadline`;
        if (!next.some((item) => item.id === noteId)) {
          next.push({
            id: noteId,
            kind: 'deadline',
            title: `${scheme.name}: deadline in ${days} day${days === 1 ? '' : 's'}`,
            body: `Application deadline ${scheme.deadline}. Confirm the date on the official portal before applying.`,
            schemeId: id,
            dueDate: scheme.deadline,
            createdAt: new Date().toISOString(),
            read: false,
          });
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [savedIds, applications, getScheme]);

  // -------------------------------------------------------------------- recent
  const recordView = useCallback((schemeId: string) => {
    setRecent((prev) => [{ schemeId, viewedAt: new Date().toISOString() }, ...prev.filter((item) => item.schemeId !== schemeId)].slice(0, 12));
  }, []);
  const clearRecent = useCallback(() => setRecent([]), []);

  // ------------------------------------------------------------------- support
  const addTicket = useCallback((subject: string, message: string) => {
    const now = new Date().toISOString();
    const ticket: SupportTicket = {
      id: uid(),
      userId: user?.id ?? 'guest',
      subject,
      message,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    };
    setTickets((prev) => [ticket, ...prev]);
    if (user && !user.id.startsWith('demo-') && cloudEnabled) void cloudPushTicket(ticket).catch(() => undefined);
  }, [user]);

  const updateTicket = useCallback((id: string, patch: Partial<SupportTicket>) => {
    setTickets((prev) => prev.map((item) => item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item));
    const next = tickets.find((item) => item.id === id);
    if (next && user && cloudEnabled) void cloudPushTicket({ ...next, ...patch }).catch(() => undefined);
  }, [tickets, user]);

  // -------------------------------------------------------------------- admin
  const logAudit = useCallback((action: string, target: string) => {
    setAudit((prev) => [{ id: uid(), actor: user?.email ?? 'guest', action, target, createdAt: new Date().toISOString() }, ...prev].slice(0, 200));
  }, [user]);

  const saveSchemeOverride = useCallback((scheme: Scheme, options?: { archived?: boolean; verified?: boolean }) => {
    const existing = overrides.find((item) => item.id === scheme.id);
    const override: SchemeOverride = {
      id: scheme.id,
      scheme,
      archived: options?.archived ?? existing?.archived ?? false,
      verified: options?.verified ?? existing?.verified ?? false,
      updatedAt: new Date().toISOString(),
    };
    setOverrides((prev) => prev.some((item) => item.id === scheme.id)
      ? prev.map((item) => (item.id === scheme.id ? override : item))
      : [...prev, override]);
    logAudit(existing ? 'Edited scheme' : 'Created scheme', scheme.name);
    if (user?.role === 'admin' && cloudEnabled) void cloudPushOverride(override).catch(() => setSyncError('Scheme change could not be synced to the cloud.'));
  }, [overrides, user, logAudit]);

  const archiveScheme = useCallback((id: string, archived: boolean) => {
    setOverrides((prev) => prev.map((item) => item.id === id ? { ...item, archived, updatedAt: new Date().toISOString() } : item));
    logAudit(archived ? 'Archived scheme' : 'Restored scheme', id);
  }, [logAudit]);

  const resetOverrides = useCallback(() => {
    setOverrides([]);
    logAudit('Reset local scheme edits', 'all schemes');
  }, [logAudit]);

  const profileComplete = Boolean(profile.annualIncome !== undefined && profile.category && profile.educationLevel);

  const value: AppContextValue = {
    ready, mode: cloudEnabled ? 'cloud' : 'demo',
    lang, setLang, isDark, toggleTheme,
    user, authLoading, authError, signIn, signUp, signInDemo, signOut, syncError,
    profile, setProfile, profileComplete,
    schemes, allSchemes, getScheme, isArchived, isVerified,
    savedIds, toggleSave,
    applications, addApplication, updateApplication, removeApplication,
    documents, setDocument, attachDocument, removeAttachment,
    notifications, markNotificationRead, markAllRead, dismissNotification, clearNotifications, addReminder,
    recent, recordView, clearRecent,
    tickets, addTicket, updateTicket,
    overrides, saveSchemeOverride, archiveScheme, resetOverrides, audit, logAudit,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
