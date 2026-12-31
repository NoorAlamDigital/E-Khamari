import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  CattleProfile,
  HealthRecord,
  LedgerEntry,
  RationInput,
  RationResult,
} from '@ekhamari/shared';
import { getFirebaseDb } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';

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
  healthRecords: 'ekhamari_health_records_v1',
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

function stripUndefinedFields<T extends Record<string, unknown>>(obj: T): T {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== '') {
      cleaned[k] = v;
    }
  }
  return cleaned as T;
}

// ---------------- Cattle ----------------

export async function listCattle(
  ownerId: string | null,
  fallback: CattleProfile[]
): Promise<CattleProfile[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<CattleProfile>(LOCAL_KEYS.cattle, fallback);
  }

  const path = 'cattle';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as CattleProfile), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCattle(
  ownerId: string | null,
  cattle: Omit<CattleProfile, 'id'>,
  currentList: CattleProfile[]
): Promise<CattleProfile> {
  const db = getFirebaseDb();
  const sanitized = stripUndefinedFields(cattle);
  if (!db || !ownerId) {
    const item: CattleProfile = { ...sanitized, id: `local_${Date.now()}` };
    writeLocal(LOCAL_KEYS.cattle, [item, ...currentList]);
    return item;
  }

  const path = 'cattle';
  try {
    const payload = stripUndefinedFields({ ...sanitized, ownerId });
    const ref = await addDoc(collection(db, path), payload);
    return { ...payload, id: ref.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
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

  const path = `cattle/${id}`;
  try {
    await deleteDoc(doc(db, 'cattle', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Ledger ----------------

export async function listLedger(
  ownerId: string | null,
  fallback: LedgerEntry[]
): Promise<LedgerEntry[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<LedgerEntry>(LOCAL_KEYS.ledger, fallback);
  }

  const path = 'ledger';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      orderBy('date', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as LedgerEntry), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createLedgerEntry(
  ownerId: string | null,
  entry: Omit<LedgerEntry, 'id'>,
  currentList: LedgerEntry[]
): Promise<LedgerEntry> {
  const db = getFirebaseDb();
  const sanitized = stripUndefinedFields(entry);
  if (!db || !ownerId) {
    const item: LedgerEntry = { ...sanitized, id: `local_${Date.now()}` };
    writeLocal(LOCAL_KEYS.ledger, [item, ...currentList]);
    return item;
  }

  const path = 'ledger';
  try {
    const payload = stripUndefinedFields({ ...sanitized, ownerId });
    const ref = await addDoc(collection(db, path), payload);
    return { ...payload, id: ref.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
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

  const path = `ledger/${id}`;
  try {
    await deleteDoc(doc(db, 'ledger', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Ration Logs ----------------

export async function listRationLogs(ownerId: string | null): Promise<SavedRationLog[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<SavedRationLog>(LOCAL_KEYS.rationLogs, []);
  }

  const path = 'rationLogs';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as SavedRationLog), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveRationLog(
  ownerId: string | null,
  log: Omit<SavedRationLog, 'id'>,
  currentList: SavedRationLog[]
): Promise<SavedRationLog> {
  const db = getFirebaseDb();
  const sanitized = stripUndefinedFields(log);
  if (!db || !ownerId) {
    const item: SavedRationLog = { ...sanitized, id: `local_${Date.now()}` };
    writeLocal(LOCAL_KEYS.rationLogs, [item, ...currentList]);
    return item;
  }

  const path = 'rationLogs';
  try {
    const payload = stripUndefinedFields({ ...sanitized, ownerId });
    const ref = await addDoc(collection(db, path), payload);
    return { ...payload, id: ref.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------------- Health & Vaccination Records ----------------

export async function listHealthRecords(
  ownerId: string | null,
  fallback: HealthRecord[]
): Promise<HealthRecord[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<HealthRecord>(LOCAL_KEYS.healthRecords, fallback);
  }

  const path = 'healthRecords';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ ...(d.data() as HealthRecord), id: d.id }));
    return items.sort((a, b) => (b.date > a.date ? 1 : -1));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createHealthRecord(
  ownerId: string | null,
  record: Omit<HealthRecord, 'id'>,
  currentList: HealthRecord[]
): Promise<HealthRecord> {
  const db = getFirebaseDb();
  const sanitized = stripUndefinedFields(record);
  if (!db || !ownerId) {
    const item: HealthRecord = { ...sanitized, id: `local_${Date.now()}` };
    writeLocal(LOCAL_KEYS.healthRecords, [item, ...currentList]);
    return item;
  }

  const path = 'healthRecords';
  try {
    const payload = stripUndefinedFields({ ...sanitized, ownerId });
    const ref = await addDoc(collection(db, path), payload);
    return { ...payload, id: ref.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHealthRecord(
  ownerId: string | null,
  id: string,
  updates: Partial<Omit<HealthRecord, 'id' | 'ownerId'>>,
  currentList: HealthRecord[]
): Promise<HealthRecord[]> {
  const nextList = currentList.map((item) =>
    item.id === id ? { ...item, ...updates } : item
  );
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(LOCAL_KEYS.healthRecords, nextList);
    return nextList;
  }

  const path = `healthRecords/${id}`;
  try {
    await updateDoc(doc(db, 'healthRecords', id), stripUndefinedFields(updates));
    return nextList;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeHealthRecord(
  ownerId: string | null,
  id: string,
  currentList: HealthRecord[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(
      LOCAL_KEYS.healthRecords,
      currentList.filter((item) => item.id !== id)
    );
    return;
  }

  const path = `healthRecords/${id}`;
  try {
    await deleteDoc(doc(db, 'healthRecords', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
