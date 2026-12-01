import Dexie, { type Table } from 'dexie';
import { useEffect, useState } from 'react';

interface StateRow {
  key: string;
  value: unknown;
}

class RightScholarDB extends Dexie {
  state!: Table<StateRow, string>;

  constructor() {
    super('RightScholarDB');
    this.version(1).stores({ state: 'key' });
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
