import Dexie, { type Table } from 'dexie';
import { useEffect, useState } from 'react';
import type {
  ApplicationRecord,
  AuditRecord,
  DocRecord,
  NotificationRecord,
  RecentRecord,
  SchemeOverride,
  StudentProfile,
  SupportTicket,
} from '../types';

interface StateRow {
  key: string;
  value: unknown;
}

class RightScholarDB extends Dexie {
  state!: Table<StateRow, string>;
  applications!: Table<ApplicationRecord, string>;
  documents!: Table<DocRecord, string>;
  notifications!: Table<NotificationRecord, string>;
  recent!: Table<RecentRecord, string>;
  support!: Table<SupportTicket, string>;
  audit!: Table<AuditRecord, string>;
  overrides!: Table<SchemeOverride, string>;

  constructor() {
    super('RightScholarDB');
    this.version(2).stores({
      state: 'key',
      applications: 'id, schemeId, status, updatedAt',
      documents: 'id, docId, status',
      notifications: 'id, kind, read, dueDate',
      recent: 'schemeId, viewedAt',
      support: 'id, userId, status, createdAt',
      audit: 'id, createdAt',
      overrides: 'id, updatedAt',
    });
  }
}

export const db = new RightScholarDB();

export async function getStored<T>(key: string, fallback: T): Promise<T> {
  try {
    const row = await db.state.get(key);
    return row ? (row.value as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function setStored<T>(key: string, value: T): Promise<void> {
  try {
    await db.state.put({ key, value });
  } catch {
    /* Private browsing / storage disabled — the app still works in-memory. */
  }
}

/** Local-first state hook backed by IndexedDB. */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void getStored<T>(key, initial).then((stored) => {
      if (alive) {
        setValue(stored);
        setReady(true);
      }
    });
    return () => {
      alive = false;
    };
    // `initial` is intentionally read once — it is the hydration fallback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (ready) void setStored(key, value);
  }, [key, value, ready]);

  return [value, setValue, ready] as const;
}

export interface UserSnapshot {
  profile: StudentProfile;
  savedIds: string[];
  applications: ApplicationRecord[];
  documents: DocRecord[];
  notifications: NotificationRecord[];
  recent: RecentRecord[];
  updatedAt: string;
}

export async function loadSnapshot(): Promise<UserSnapshot> {
  const [profile, savedIds, applications, documents, notifications, recent] = await Promise.all([
    getStored<StudentProfile>('profile', {}),
    getStored<string[]>('selected-schemes', []),
    db.applications.toArray(),
    db.documents.toArray(),
    db.notifications.toArray(),
    db.recent.toArray(),
  ]);
  return { profile, savedIds, applications, documents, notifications, recent, updatedAt: new Date().toISOString() };
}

export async function saveSnapshot(snapshot: UserSnapshot): Promise<void> {
  await Promise.all([
    setStored('profile', snapshot.profile),
    setStored('selected-schemes', snapshot.savedIds),
    db.applications.bulkPut(snapshot.applications),
    db.documents.bulkPut(snapshot.documents.map(({ previewUrl: _previewUrl, ...rest }) => rest)),
    db.notifications.bulkPut(snapshot.notifications),
    db.recent.bulkPut(snapshot.recent),
  ]);
}
