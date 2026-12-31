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

export interface SmsAlertLog {
  id: string;
  ownerId: string;
  healthRecordId: string;
  cattleId: string;
  cattleTag: string;
  cattleName?: string;
  vaccineTitle: string;
  dueDate: string;
  phoneNumber: string;
  message: string;
  sentAt: string;
  trigger: 'auto_24h' | 'manual_test';
  status: 'delivered_simulated';
}

export interface SmsReminderSettings {
  enabled: boolean;
  phoneNumber: string;
  leadHours: 24;
}

export interface MilkProductionLog {
  id: string;
  ownerId: string;
  cattleId: string;
  cattleTag: string;
  cattleName?: string;
  date: string;
  morningLiters: number;
  eveningLiters: number;
  totalLiters: number;
  notes?: string;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  type: 'feed' | 'equipment';
  name: string;
  category: string;
  currentQty: number;
  reorderLevel: number;
  unit: string;
  supplierName?: string;
  alertDismissed?: boolean;
  lastRestockedAt?: string;
  updatedAt: string;
}

export type FarmTaskCategory = 'feeding' | 'cleaning' | 'milking' | 'other';
export type FarmTaskTimeSlot = 'morning' | 'afternoon' | 'evening' | 'anytime';

export interface FarmTask {
  id: string;
  ownerId: string;
  title: string;
  category: FarmTaskCategory;
  timeSlot: FarmTaskTimeSlot;
  scheduledTime?: string;
  assignedTo?: string;
  notes?: string;
  lastCompletedDate?: string;
  completedAt?: string;
  createdAt: string;
}

export type FeedbackCategory = 'appreciation' | 'issue' | 'feature_request' | 'upgrade';
export type FeedbackStatus = 'submitted' | 'reviewed' | 'planned';

export interface UserFeedback {
  id: string;
  ownerId: string;
  userName?: string;
  contact?: string;
  rating: number;
  category: FeedbackCategory;
  message: string;
  pagePath?: string;
  status: FeedbackStatus;
  createdAt: string;
}

export const SMS_PHONE_REGEX = /^[0-9+\-\s()]{6,25}$/;
export const SMS_DEFAULT_DEMO_PHONE = '01711-000000';

const LOCAL_KEYS = {
  cattle: 'ekhamari_cattle_v1',
  ledger: 'ekhamari_ledger_v1',
  rationLogs: 'ekhamari_ration_logs_v1',
  healthRecords: 'ekhamari_health_records_v1',
  smsLogs: 'ekhamari_sms_logs_v1',
  smsSettings: 'ekhamari_sms_settings_v1',
  milkLogs: 'ekhamari_milk_logs_v1',
  inventoryItems: 'ekhamari_inventory_items_v1',
  farmTasks: 'ekhamari_farm_tasks_v1',
  userFeedbacks: 'ekhamari_user_feedbacks_v1',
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

export async function updateCattle(
  ownerId: string | null,
  id: string,
  updates: Partial<Omit<CattleProfile, 'id' | 'ownerId' | 'createdAt'>>,
  currentList: CattleProfile[]
): Promise<CattleProfile[]> {
  const nextList = currentList.map((item) =>
    item.id === id ? { ...item, ...updates } : item
  );
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(LOCAL_KEYS.cattle, nextList);
    return nextList;
  }

  const path = `cattle/${id}`;
  try {
    await updateDoc(doc(db, 'cattle', id), stripUndefinedFields(updates));
    return nextList;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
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

// ---------------- Simulated SMS Reminder Settings & Logs ----------------

export function readSmsSettings(defaultPhone = ''): SmsReminderSettings {
  const fallback: SmsReminderSettings = {
    enabled: true,
    phoneNumber: defaultPhone || SMS_DEFAULT_DEMO_PHONE,
    leadHours: 24,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(LOCAL_KEYS.smsSettings);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SmsReminderSettings>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      phoneNumber:
        typeof parsed.phoneNumber === 'string' && parsed.phoneNumber.trim()
          ? parsed.phoneNumber.trim().slice(0, 25)
          : fallback.phoneNumber,
      leadHours: 24,
    };
  } catch {
    return fallback;
  }
}

export function writeSmsSettings(settings: SmsReminderSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_KEYS.smsSettings, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export async function listSmsLogs(ownerId: string | null): Promise<SmsAlertLog[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<SmsAlertLog>(LOCAL_KEYS.smsLogs, []).sort((a, b) =>
      b.sentAt > a.sentAt ? 1 : -1
    );
  }

  const path = 'smsLogs';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ ...(d.data() as SmsAlertLog), id: d.id }));
    return items.sort((a, b) => (b.sentAt > a.sentAt ? 1 : -1));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createSmsLog(
  ownerId: string | null,
  log: Omit<SmsAlertLog, 'id'>,
  currentList: SmsAlertLog[]
): Promise<SmsAlertLog> {
  const sanitized = stripUndefinedFields({
    ...log,
    cattleTag: log.cattleTag.slice(0, 60),
    cattleName: log.cattleName ? log.cattleName.slice(0, 100) : undefined,
    vaccineTitle: log.vaccineTitle.slice(0, 200),
    phoneNumber: log.phoneNumber.trim().slice(0, 25),
    message: log.message.slice(0, 600),
  });

  const db = getFirebaseDb();
  if (!db || !ownerId) {
    const item: SmsAlertLog = {
      ...sanitized,
      id: `sms_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    };
    writeLocal(LOCAL_KEYS.smsLogs, [item, ...currentList].slice(0, 100));
    return item;
  }

  const path = 'smsLogs';
  try {
    const payload = stripUndefinedFields({ ...sanitized, ownerId });
    const ref = await addDoc(collection(db, path), payload);
    return { ...payload, id: ref.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeSmsLog(
  ownerId: string | null,
  id: string,
  currentList: SmsAlertLog[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(
      LOCAL_KEYS.smsLogs,
      currentList.filter((item) => item.id !== id)
    );
    return;
  }

  const path = `smsLogs/${id}`;
  try {
    await deleteDoc(doc(db, 'smsLogs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Daily Milk Production Logs ----------------

export async function listMilkLogs(
  ownerId: string | null,
  fallback: MilkProductionLog[]
): Promise<MilkProductionLog[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<MilkProductionLog>(LOCAL_KEYS.milkLogs, fallback).sort((a, b) =>
      b.date > a.date ? 1 : b.date < a.date ? -1 : 0
    );
  }

  const path = 'milkLogs';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ ...(d.data() as MilkProductionLog), id: d.id }));
    return items.sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createMilkLog(
  ownerId: string | null,
  log: Omit<MilkProductionLog, 'id'>,
  currentList: MilkProductionLog[]
): Promise<MilkProductionLog> {
  const morning = Math.max(0, Math.min(100, Number(log.morningLiters.toFixed(1))));
  const evening = Math.max(0, Math.min(100, Number(log.eveningLiters.toFixed(1))));
  const total = Math.max(0, Math.min(200, Number((morning + evening).toFixed(1))));

  const sanitized = stripUndefinedFields({
    ...log,
    cattleTag: log.cattleTag.slice(0, 60),
    cattleName: log.cattleName ? log.cattleName.slice(0, 100) : undefined,
    morningLiters: morning,
    eveningLiters: evening,
    totalLiters: total,
    notes: log.notes ? log.notes.trim().slice(0, 300) : undefined,
  });

  const db = getFirebaseDb();
  if (!db || !ownerId) {
    const item: MilkProductionLog = {
      ...sanitized,
      id: `milk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    };
    const nextList = [item, ...currentList]
      .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0))
      .slice(0, 200);
    writeLocal(LOCAL_KEYS.milkLogs, nextList);
    return item;
  }

  const path = 'milkLogs';
  try {
    const payload = stripUndefinedFields({ ...sanitized, ownerId });
    const ref = await addDoc(collection(db, path), payload);
    return { ...payload, id: ref.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeMilkLog(
  ownerId: string | null,
  id: string,
  currentList: MilkProductionLog[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(
      LOCAL_KEYS.milkLogs,
      currentList.filter((item) => item.id !== id)
    );
    return;
  }

  const path = `milkLogs/${id}`;
  try {
    await deleteDoc(doc(db, 'milkLogs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Feed & Equipment Inventory Items ----------------

export async function listInventoryItems(
  ownerId: string | null,
  fallback: InventoryItem[]
): Promise<InventoryItem[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<InventoryItem>(LOCAL_KEYS.inventoryItems, fallback);
  }

  const path = 'inventoryItems';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ ...(d.data() as InventoryItem), id: d.id }));
    return items.sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createInventoryItem(
  ownerId: string | null,
  item: Omit<InventoryItem, 'id'>,
  currentList: InventoryItem[]
): Promise<InventoryItem> {
  const sanitized = stripUndefinedFields({
    ...item,
    name: item.name.trim().slice(0, 140),
    category: item.category.trim().slice(0, 60),
    unit: item.unit.trim().slice(0, 40),
    currentQty: Math.max(0, Math.min(100000, Number(item.currentQty) || 0)),
    reorderLevel: Math.max(0, Math.min(100000, Number(item.reorderLevel) || 0)),
    supplierName: item.supplierName ? item.supplierName.trim().slice(0, 120) : undefined,
  });

  const db = getFirebaseDb();
  if (!db || !ownerId) {
    const created: InventoryItem = {
      ...sanitized,
      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    };
    writeLocal(LOCAL_KEYS.inventoryItems, [created, ...currentList]);
    return created;
  }

  const path = 'inventoryItems';
  try {
    const payload = stripUndefinedFields({ ...sanitized, ownerId });
    const ref = await addDoc(collection(db, path), payload);
    return { ...payload, id: ref.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInventoryItem(
  ownerId: string | null,
  id: string,
  updates: Partial<Omit<InventoryItem, 'id' | 'ownerId'>>,
  currentList: InventoryItem[]
): Promise<InventoryItem[]> {
  const nextList = currentList.map((item) =>
    item.id === id ? { ...item, ...updates } : item
  );
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(LOCAL_KEYS.inventoryItems, nextList);
    return nextList;
  }

  const path = `inventoryItems/${id}`;
  try {
    const sanitized = stripUndefinedFields({
      ...updates,
      ...(updates.currentQty !== undefined
        ? { currentQty: Math.max(0, Math.min(100000, Number(updates.currentQty) || 0)) }
        : {}),
      ...(updates.reorderLevel !== undefined
        ? { reorderLevel: Math.max(0, Math.min(100000, Number(updates.reorderLevel) || 0)) }
        : {}),
      ...(updates.name !== undefined ? { name: updates.name.trim().slice(0, 140) } : {}),
      ...(updates.unit !== undefined ? { unit: updates.unit.trim().slice(0, 40) } : {}),
      ...(updates.category !== undefined
        ? { category: updates.category.trim().slice(0, 60) }
        : {}),
      ...(updates.supplierName !== undefined
        ? { supplierName: updates.supplierName.trim().slice(0, 120) }
        : {}),
    });
    await updateDoc(doc(db, 'inventoryItems', id), sanitized);
    return nextList;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeInventoryItem(
  ownerId: string | null,
  id: string,
  currentList: InventoryItem[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(
      LOCAL_KEYS.inventoryItems,
      currentList.filter((item) => item.id !== id)
    );
    return;
  }

  const path = `inventoryItems/${id}`;
  try {
    await deleteDoc(doc(db, 'inventoryItems', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Daily Farm Task Checklist ----------------

function stripUndefinedOnly<T extends Record<string, unknown>>(obj: T): T {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      cleaned[k] = v;
    }
  }
  return cleaned as T;
}

export async function listFarmTasks(
  ownerId: string | null,
  fallback: FarmTask[]
): Promise<FarmTask[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<FarmTask>(LOCAL_KEYS.farmTasks, fallback);
  }

  const path = 'farmTasks';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as FarmTask), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFarmTask(
  ownerId: string | null,
  task: Omit<FarmTask, 'id'>,
  currentList: FarmTask[]
): Promise<FarmTask> {
  const sanitized = stripUndefinedFields({
    ...task,
    title: task.title.trim().slice(0, 140),
    scheduledTime: task.scheduledTime ? task.scheduledTime.trim().slice(0, 10) : undefined,
    assignedTo: task.assignedTo ? task.assignedTo.trim().slice(0, 80) : undefined,
    notes: task.notes ? task.notes.trim().slice(0, 240) : undefined,
    lastCompletedDate: task.lastCompletedDate ? task.lastCompletedDate.slice(0, 40) : undefined,
    completedAt: task.completedAt ? task.completedAt.slice(0, 40) : undefined,
  });

  const db = getFirebaseDb();
  if (!db || !ownerId) {
    const created: FarmTask = {
      ...sanitized,
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    };
    writeLocal(LOCAL_KEYS.farmTasks, [...currentList, created]);
    return created;
  }

  const path = 'farmTasks';
  try {
    const payload = stripUndefinedFields({ ...sanitized, ownerId });
    const ref = await addDoc(collection(db, path), payload);
    return { ...payload, id: ref.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFarmTask(
  ownerId: string | null,
  id: string,
  updates: Partial<Omit<FarmTask, 'id' | 'ownerId' | 'createdAt'>>,
  currentList: FarmTask[]
): Promise<FarmTask[]> {
  const nextList = currentList.map((task) =>
    task.id === id ? { ...task, ...updates } : task
  );
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(LOCAL_KEYS.farmTasks, nextList);
    return nextList;
  }

  const path = `farmTasks/${id}`;
  try {
    const sanitized = stripUndefinedOnly({
      ...updates,
      ...(updates.title !== undefined ? { title: updates.title.trim().slice(0, 140) } : {}),
      ...(updates.scheduledTime !== undefined
        ? { scheduledTime: updates.scheduledTime.trim().slice(0, 10) }
        : {}),
      ...(updates.assignedTo !== undefined
        ? { assignedTo: updates.assignedTo.trim().slice(0, 80) }
        : {}),
      ...(updates.notes !== undefined ? { notes: updates.notes.trim().slice(0, 240) } : {}),
      ...(updates.lastCompletedDate !== undefined
        ? { lastCompletedDate: updates.lastCompletedDate.slice(0, 40) }
        : {}),
      ...(updates.completedAt !== undefined
        ? { completedAt: updates.completedAt.slice(0, 40) }
        : {}),
    });
    await updateDoc(doc(db, 'farmTasks', id), sanitized);
    return nextList;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeFarmTask(
  ownerId: string | null,
  id: string,
  currentList: FarmTask[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(
      LOCAL_KEYS.farmTasks,
      currentList.filter((task) => task.id !== id)
    );
    return;
  }

  const path = `farmTasks/${id}`;
  try {
    await deleteDoc(doc(db, 'farmTasks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------- Farmer Reviews & Upgrade Feedback ----------------

export async function listUserFeedbacks(ownerId: string | null): Promise<UserFeedback[]> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    return readLocal<UserFeedback>(LOCAL_KEYS.userFeedbacks, []).sort((a, b) =>
      b.createdAt > a.createdAt ? 1 : -1
    );
  }

  const path = 'userFeedbacks';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', ownerId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as UserFeedback), id: d.id }))
      .sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserFeedback(
  ownerId: string | null,
  feedback: Omit<UserFeedback, 'id'>,
  currentList: UserFeedback[]
): Promise<UserFeedback> {
  const rating = Math.max(1, Math.min(5, Math.round(Number(feedback.rating) || 5)));
  const sanitized = stripUndefinedFields({
    ...feedback,
    rating,
    status: 'submitted' as FeedbackStatus,
    userName: feedback.userName ? feedback.userName.trim().slice(0, 100) : undefined,
    contact: feedback.contact ? feedback.contact.trim().slice(0, 80) : undefined,
    message: feedback.message.trim().slice(0, 1200),
    pagePath: feedback.pagePath ? feedback.pagePath.trim().slice(0, 120) : undefined,
  });

  const db = getFirebaseDb();
  if (!db || !ownerId) {
    const created: UserFeedback = {
      ...sanitized,
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    };
    writeLocal(LOCAL_KEYS.userFeedbacks, [created, ...currentList].slice(0, 50));
    return created;
  }

  const path = 'userFeedbacks';
  try {
    const payload = stripUndefinedFields({ ...sanitized, ownerId });
    const ref = await addDoc(collection(db, path), payload);
    return { ...payload, id: ref.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeUserFeedback(
  ownerId: string | null,
  id: string,
  currentList: UserFeedback[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || !ownerId) {
    writeLocal(
      LOCAL_KEYS.userFeedbacks,
      currentList.filter((item) => item.id !== id)
    );
    return;
  }

  const path = `userFeedbacks/${id}`;
  try {
    await deleteDoc(doc(db, 'userFeedbacks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

