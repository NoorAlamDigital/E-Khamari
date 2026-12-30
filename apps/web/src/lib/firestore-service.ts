import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import type { CattleProfile, LedgerEntry, RationInput, RationResult } from '@ekhamari/shared';
import { getFirebaseDb } from './firebase';

export interface SavedRationLog {
  id: string;
  ownerId: string;
  cattleTag?: string;
  input: RationInput;
  result: RationResult;
  createdAt: string;
}

const LOCAL_KEYS = {
  cattle: 'ekhamari_cattle_v1',
  ledger: 'ekhamari_ledger_v1',
  rationLogs: 'ekhamari_ration_logs_v1',
};

function readLocal<T>(key: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, data: T[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

// ---------------- Cattle ----------------

export async function listCattle(ownerId: string | null, fallback: CattleProfile[]): Promise<CattleProfile[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<CattleProfile>(LOCAL_KEYS.cattle, fallback);
  }

  const q = query(
    collection(db, 'cattle'),
    where('ownerId', '==', ownerId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as CattleProfile), id: d.id }));
}

export async function createCattle(
  ownerId: string | null,
  cattle: Omit<CattleProfile, 'id'>,
  currentList: CattleProfile[]
): Promise<CattleProfile> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    const item: CattleProfile = { ...cattle, id: `local_${Date.now()}` };
    writeLocal(LOCAL_KEYS.cattle, [item, ...currentList]);
    return item;
  }

  const payload = { ...cattle, ownerId };
  const ref = await addDoc(collection(db, 'cattle'), payload);
  return { ...payload, id: ref.id };
}

export async function removeCattle(
  ownerId: string | null,
  id: string,
  currentList: CattleProfile[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(
      LOCAL_KEYS.cattle,
      currentList.filter((item) => item.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, 'cattle', id));
}

// ---------------- Ledger ----------------

export async function listLedger(ownerId: string | null, fallback: LedgerEntry[]): Promise<LedgerEntry[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<LedgerEntry>(LOCAL_KEYS.ledger, fallback);
  }

  const q = query(
    collection(db, 'ledger'),
    where('ownerId', '==', ownerId),
    orderBy('date', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as LedgerEntry), id: d.id }));
}

export async function createLedgerEntry(
  ownerId: string | null,
  entry: Omit<LedgerEntry, 'id'>,
  currentList: LedgerEntry[]
): Promise<LedgerEntry> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    const item: LedgerEntry = { ...entry, id: `local_${Date.now()}` };
    writeLocal(LOCAL_KEYS.ledger, [item, ...currentList]);
    return item;
  }

  const payload = { ...entry, ownerId };
  const ref = await addDoc(collection(db, 'ledger'), payload);
  return { ...payload, id: ref.id };
}

export async function removeLedgerEntry(
  ownerId: string | null,
  id: string,
  currentList: LedgerEntry[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(
      LOCAL_KEYS.ledger,
      currentList.filter((item) => item.id !== id)
    );
    return;
  }
  await deleteDoc(doc(db, 'ledger', id));
}

// ---------------- Ration Logs ----------------

export async function listRationLogs(ownerId: string | null): Promise<SavedRationLog[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<SavedRationLog>(LOCAL_KEYS.rationLogs, []);
  }

  const q = query(
    collection(db, 'rationLogs'),
    where('ownerId', '==', ownerId),
    orderBy('createdAt', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ ...(d.data() as SavedRationLog), id: d.id }));
}

export async function saveRationLog(
  ownerId: string | null,
  log: Omit<SavedRationLog, 'id'>,
  currentList: SavedRationLog[]
): Promise<SavedRationLog> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    const item: SavedRationLog = { ...log, id: `local_${Date.now()}` };
    writeLocal(LOCAL_KEYS.rationLogs, [item, ...currentList]);
    return item;
  }

  const payload = { ...log, ownerId };
  const ref = await addDoc(collection(db, 'rationLogs'), payload);
  return { ...payload, id: ref.id };
}
