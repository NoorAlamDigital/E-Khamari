'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from '@/lib/auth-context';
import {
  createInventoryItem,
  listInventoryItems,
  removeInventoryItem,
  updateInventoryItem,
  type InventoryItem,
} from '@/lib/firestore-service';

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function buildStarterInventory(ownerId: string): Omit<InventoryItem, 'id'>[] {
  const today = getTodayStr();
  return [
    {
      ownerId,
      type: 'feed',
      name: 'প্রিমিয়াম ডেইরি ফিড (২৫ কেজি বস্তা)',
      category: 'concentrate',
      currentQty: 3,
      reorderLevel: 8,
      unit: 'বস্তা',
      supplierName: 'সুবাহ এগ্রো ফিডস',
      alertDismissed: false,
      lastRestockedAt: today,
      updatedAt: today,
    },
    {
      ownerId,
      type: 'feed',
      name: 'ক্যালসিয়াম ও মিনারেল প্রিমিক্স (৫ কেজি)',
      category: 'mineral',
      currentQty: 2,
      reorderLevel: 5,
      unit: 'প্যাকেট',
      supplierName: 'SFAS Agro Products',
      alertDismissed: false,
      lastRestockedAt: today,
      updatedAt: today,
    },
    {
      ownerId,
      type: 'feed',
      name: 'উন্নত সাইলেজ বেল (৪০ কেজি)',
      category: 'fodder',
      currentQty: 18,
      reorderLevel: 10,
      unit: 'বেল',
      supplierName: 'গ্রিন ভ্যালি ফডার',
      alertDismissed: false,
      lastRestockedAt: today,
      updatedAt: today,
    },
    {
      ownerId,
      type: 'equipment',
      name: 'মিল্কিং মেশিন টিট লাইনার (সেট)',
      category: 'milking',
      currentQty: 0,
      reorderLevel: 2,
      unit: 'সেট',
      supplierName: 'অ্যাগ্রো টেক বাংলাদেশ',
      alertDismissed: false,
      lastRestockedAt: today,
      updatedAt: today,
    },
    {
      ownerId,
      type: 'equipment',
      name: 'রাবার ক্যাটল ম্যাট (৬ × ৪ ফুট)',
      category: 'mat',
      currentQty: 2,
      reorderLevel: 4,
      unit: 'পিস',
      supplierName: 'সেফ ফার্ম সাপ্লাই',
      alertDismissed: false,
      lastRestockedAt: today,
      updatedAt: today,
    },
    {
      ownerId,
      type: 'equipment',
      name: 'চাফ কাটার স্পেয়ার ব্লেড',
      category: 'chaff_cutter',
      currentQty: 6,
      reorderLevel: 3,
      unit: 'পিস',
      supplierName: 'কৃষি যন্ত্র ভান্ডার',
      alertDismissed: false,
      lastRestockedAt: today,
      updatedAt: today,
    },
  ];
}

const LOCAL_STARTER_INVENTORY: InventoryItem[] = buildStarterInventory('local').map(
  (item, idx) => ({ ...item, id: `inv_demo_${idx + 1}` })
);

export type StockSeverity = 'out_of_stock' | 'low_stock' | 'healthy';

export function getStockSeverity(item: InventoryItem): StockSeverity {
  if (item.currentQty <= 0) return 'out_of_stock';
  if (item.currentQty <= item.reorderLevel) return 'low_stock';
  return 'healthy';
}

export function sortInventoryByUrgency(list: InventoryItem[]): InventoryItem[] {
  const rank: Record<StockSeverity, number> = {
    out_of_stock: 0,
    low_stock: 1,
    healthy: 2,
  };
  return [...list].sort((a, b) => {
    const diff = rank[getStockSeverity(a)] - rank[getStockSeverity(b)];
    if (diff !== 0) return diff;
    if (getStockSeverity(a) !== 'healthy') {
      return a.currentQty - b.currentQty;
    }
    return a.name.localeCompare(b.name);
  });
}

function getFriendlyError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) {
    if (err.message.includes('permission') || err.message.includes('PERMISSION_DENIED')) {
      return 'ডাটাবেসে তথ্য সংরক্ষণের অনুমতি নেই। অনুগ্রহ করে পুনরায় লগইন করুন।';
    }
    return err.message;
  }
  return fallback;
}

interface InventoryContextValue {
  items: InventoryItem[];
  loading: boolean;
  error: string;
  clearError: () => void;
  isSignedIn: boolean;
  isBusy: (id: string) => boolean;
  lowStockAlerts: InventoryItem[];
  dismissedAlerts: InventoryItem[];
  feedLowCount: number;
  equipmentLowCount: number;
  outOfStockCount: number;
  addItem: (
    item: Omit<InventoryItem, 'id' | 'ownerId' | 'updatedAt'>
  ) => Promise<InventoryItem>;
  adjustStock: (id: string, delta: number) => Promise<boolean>;
  restockItem: (id: string, qtyToAdd: number) => Promise<boolean>;
  updateReorderLevel: (id: string, nextLevel: number) => Promise<boolean>;
  dismissAlert: (id: string) => Promise<boolean>;
  restoreAlert: (id: string) => Promise<boolean>;
  removeItem: (id: string) => Promise<boolean>;
  restockMatchingName: (
    type: 'feed' | 'equipment',
    name: string,
    qtyToAdd: number
  ) => Promise<boolean>;
  restockMatchingBatch: (
    type: 'feed' | 'equipment',
    entries: Array<{ name: string; qty: number }>
  ) => Promise<{ matchedCount: number; totalQty: number }>;
  seedStarterInventory: (scope?: 'feed' | 'equipment') => Promise<number>;
}

const InventoryAlertContext = createContext<InventoryContextValue | null>(null);

export function InventoryAlertProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const ownerId = user?.uid ?? null;
  const [items, setItems] = useState<InventoryItem[]>([]);
  const itemsRef = useRef<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set());
  const busyRef = useRef<Set<string>>(new Set());

  const commitItems = useCallback((next: InventoryItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  const setItemBusy = useCallback((id: string, busy: boolean) => {
    const next = new Set(busyRef.current);
    if (busy) next.add(id);
    else next.delete(id);
    busyRef.current = next;
    setBusyIds(next);
  }, []);

  const isBusy = useCallback((id: string) => busyIds.has(id), [busyIds]);
  const clearError = useCallback(() => setError(''), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    listInventoryItems(ownerId, ownerId ? [] : LOCAL_STARTER_INVENTORY)
      .then((loaded) => {
        if (!active) return;
        commitItems(loaded);
      })
      .catch((err) => {
        if (!active) return;
        setError(getFriendlyError(err, 'ইনভেন্টরি তথ্য লোড করতে সমস্যা হয়েছে।'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ownerId, commitItems]);

  const lowStockAlerts = useMemo(
    () =>
      sortInventoryByUrgency(
        items.filter((item) => getStockSeverity(item) !== 'healthy' && !item.alertDismissed)
      ),
    [items]
  );

  const dismissedAlerts = useMemo(
    () =>
      sortInventoryByUrgency(
        items.filter((item) => getStockSeverity(item) !== 'healthy' && Boolean(item.alertDismissed))
      ),
    [items]
  );

  const feedLowCount = useMemo(
    () => lowStockAlerts.filter((i) => i.type === 'feed').length,
    [lowStockAlerts]
  );

  const equipmentLowCount = useMemo(
    () => lowStockAlerts.filter((i) => i.type === 'equipment').length,
    [lowStockAlerts]
  );

  const outOfStockCount = useMemo(
    () => lowStockAlerts.filter((i) => getStockSeverity(i) === 'out_of_stock').length,
    [lowStockAlerts]
  );

  const addItem = useCallback(
    async (draft: Omit<InventoryItem, 'id' | 'ownerId' | 'updatedAt'>) => {
      const normalized = normalizeName(draft.name);
      if (!normalized) {
        const msg = 'আইটেমের নাম দেওয়া আবশ্যক।';
        setError(msg);
        throw new Error(msg);
      }
      const duplicate = itemsRef.current.some(
        (i) => i.type === draft.type && normalizeName(i.name) === normalized
      );
      if (duplicate) {
        const msg = `"${draft.name.trim()}" ইতিমধ্যেই এই তালিকায় রয়েছে।`;
        setError(msg);
        throw new Error(msg);
      }

      setError('');
      const today = getTodayStr();
      const qty = Math.max(0, Math.min(100000, Number(Number(draft.currentQty).toFixed(1)) || 0));
      const level = Math.max(0, Math.min(100000, Number(Number(draft.reorderLevel).toFixed(1)) || 0));
      try {
        const created = await createInventoryItem(
          ownerId,
          {
            ...draft,
            name: draft.name.trim(),
            unit: draft.unit.trim(),
            currentQty: qty,
            reorderLevel: level,
            ownerId: ownerId ?? 'local',
            alertDismissed: false,
            lastRestockedAt: qty > 0 ? today : undefined,
            updatedAt: today,
          },
          itemsRef.current
        );
        commitItems([created, ...itemsRef.current]);
        return created;
      } catch (err) {
        const msg = getFriendlyError(err, 'নতুন আইটেম সংরক্ষণ করতে ব্যর্থ হয়েছে।');
        setError(msg);
        throw new Error(msg);
      }
    },
    [ownerId, commitItems]
  );

  const adjustStock = useCallback(
    async (id: string, delta: number): Promise<boolean> => {
      if (!Number.isFinite(delta) || delta === 0) return false;
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target) return false;

      const nextQty = Math.max(0, Math.min(100000, Number((target.currentQty + delta).toFixed(1))));
      if (nextQty === target.currentQty) return false;

      const prevSeverity = getStockSeverity(target);
      const nextSeverity = getStockSeverity({ ...target, currentQty: nextQty });
      const severityRank: Record<StockSeverity, number> = {
        healthy: 0,
        low_stock: 1,
        out_of_stock: 2,
      };
      // Clear mute when recovered to healthy OR when stock severity escalates (e.g. healthy->low or low->out)
      const shouldResetDismiss =
        nextSeverity === 'healthy' || severityRank[nextSeverity] > severityRank[prevSeverity];

      const today = getTodayStr();
      const updates: Partial<Omit<InventoryItem, 'id' | 'ownerId'>> = {
        currentQty: nextQty,
        updatedAt: today,
        ...(delta > 0 ? { lastRestockedAt: today } : {}),
        ...(shouldResetDismiss ? { alertDismissed: false } : {}),
      };

      setError('');
      setItemBusy(id, true);
      try {
        const nextList = await updateInventoryItem(ownerId, id, updates, itemsRef.current);
        commitItems(nextList);
        return true;
      } catch (err) {
        setError(getFriendlyError(err, 'মজুত আপডেট করতে সমস্যা হয়েছে।'));
        return false;
      } finally {
        setItemBusy(id, false);
      }
    },
    [ownerId, commitItems, setItemBusy]
  );

  const restockItem = useCallback(
    async (id: string, qtyToAdd: number) => {
      if (qtyToAdd <= 0) return false;
      return adjustStock(id, qtyToAdd);
    },
    [adjustStock]
  );

  const updateReorderLevel = useCallback(
    async (id: string, nextLevel: number): Promise<boolean> => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target) return false;

      const clamped = Math.max(0, Math.min(100000, Number((Number(nextLevel) || 0).toFixed(1))));
      const prevSeverity = getStockSeverity(target);
      const nextSeverity = getStockSeverity({ ...target, reorderLevel: clamped });
      const shouldResetDismiss = nextSeverity !== prevSeverity;

      const today = getTodayStr();
      const updates: Partial<Omit<InventoryItem, 'id' | 'ownerId'>> = {
        reorderLevel: clamped,
        updatedAt: today,
        ...(shouldResetDismiss ? { alertDismissed: false } : {}),
      };

      setError('');
      setItemBusy(id, true);
      try {
        const nextList = await updateInventoryItem(ownerId, id, updates, itemsRef.current);
        commitItems(nextList);
        return true;
      } catch (err) {
        setError(getFriendlyError(err, 'সতর্কতা সীমা হালনাগাদ করতে সমস্যা হয়েছে।'));
        return false;
      } finally {
        setItemBusy(id, false);
      }
    },
    [ownerId, commitItems, setItemBusy]
  );

  const dismissAlert = useCallback(
    async (id: string): Promise<boolean> => {
      setError('');
      setItemBusy(id, true);
      try {
        const today = getTodayStr();
        const nextList = await updateInventoryItem(
          ownerId,
          id,
          { alertDismissed: true, updatedAt: today },
          itemsRef.current
        );
        commitItems(nextList);
        return true;
      } catch (err) {
        setError(getFriendlyError(err, 'সতর্কতা নীরব করতে সমস্যা হয়েছে।'));
        return false;
      } finally {
        setItemBusy(id, false);
      }
    },
    [ownerId, commitItems, setItemBusy]
  );

  const restoreAlert = useCallback(
    async (id: string): Promise<boolean> => {
      setError('');
      setItemBusy(id, true);
      try {
        const today = getTodayStr();
        const nextList = await updateInventoryItem(
          ownerId,
          id,
          { alertDismissed: false, updatedAt: today },
          itemsRef.current
        );
        commitItems(nextList);
        return true;
      } catch (err) {
        setError(getFriendlyError(err, 'সতর্কতা পুনরায় চালু করতে সমস্যা হয়েছে।'));
        return false;
      } finally {
        setItemBusy(id, false);
      }
    },
    [ownerId, commitItems, setItemBusy]
  );

  const removeItem = useCallback(
    async (id: string): Promise<boolean> => {
      setError('');
      setItemBusy(id, true);
      try {
        await removeInventoryItem(ownerId, id, itemsRef.current);
        commitItems(itemsRef.current.filter((i) => i.id !== id));
        return true;
      } catch (err) {
        setError(getFriendlyError(err, 'আইটেম মুছে ফেলতে সমস্যা হয়েছে।'));
        return false;
      } finally {
        setItemBusy(id, false);
      }
    },
    [ownerId, commitItems, setItemBusy]
  );

  const restockMatchingName = useCallback(
    async (type: 'feed' | 'equipment', name: string, qtyToAdd: number) => {
      if (qtyToAdd <= 0) return false;
      const needle = normalizeName(name);
      const matched = itemsRef.current.find(
        (i) => i.type === type && normalizeName(i.name) === needle
      );
      if (!matched) return false;
      return adjustStock(matched.id, qtyToAdd);
    },
    [adjustStock]
  );

  const restockMatchingBatch = useCallback(
    async (
      type: 'feed' | 'equipment',
      entries: Array<{ name: string; qty: number }>
    ): Promise<{ matchedCount: number; totalQty: number }> => {
      let matchedCount = 0;
      let totalQty = 0;
      for (const entry of entries) {
        if (entry.qty <= 0) continue;
        const ok = await restockMatchingName(type, entry.name, entry.qty);
        if (ok) {
          matchedCount += 1;
          totalQty += entry.qty;
        }
      }
      return { matchedCount, totalQty };
    },
    [restockMatchingName]
  );

  const seedStarterInventory = useCallback(
    async (scope?: 'feed' | 'equipment'): Promise<number> => {
      const existingKeys = new Set(
        itemsRef.current.map((i) => `${i.type}::${normalizeName(i.name)}`)
      );
      const drafts = buildStarterInventory(ownerId ?? 'local').filter((draft) => {
        if (scope && draft.type !== scope) return false;
        return !existingKeys.has(`${draft.type}::${normalizeName(draft.name)}`);
      });
      if (drafts.length === 0) return 0;

      setError('');
      let addedCount = 0;
      try {
        for (const draft of drafts) {
          const created = await createInventoryItem(ownerId, draft, itemsRef.current);
          commitItems([...itemsRef.current, created]);
          addedCount += 1;
        }
        return addedCount;
      } catch (err) {
        setError(getFriendlyError(err, 'নমুনা ইনভেন্টরি লোড করতে সমস্যা হয়েছে।'));
        return addedCount;
      }
    },
    [ownerId, commitItems]
  );

  const value = useMemo<InventoryContextValue>(
    () => ({
      items,
      loading,
      error,
      clearError,
      isSignedIn: Boolean(ownerId),
      isBusy,
      lowStockAlerts,
      dismissedAlerts,
      feedLowCount,
      equipmentLowCount,
      outOfStockCount,
      addItem,
      adjustStock,
      restockItem,
      updateReorderLevel,
      dismissAlert,
      restoreAlert,
      removeItem,
      restockMatchingName,
      restockMatchingBatch,
      seedStarterInventory,
    }),
    [
      items,
      loading,
      error,
      clearError,
      ownerId,
      isBusy,
      lowStockAlerts,
      dismissedAlerts,
      feedLowCount,
      equipmentLowCount,
      outOfStockCount,
      addItem,
      adjustStock,
      restockItem,
      updateReorderLevel,
      dismissAlert,
      restoreAlert,
      removeItem,
      restockMatchingName,
      restockMatchingBatch,
      seedStarterInventory,
    ]
  );

  return (
    <InventoryAlertContext.Provider value={value}>
      {children}
    </InventoryAlertContext.Provider>
  );
}

export function useInventoryAlerts(): InventoryContextValue {
  const ctx = useContext(InventoryAlertContext);
  if (!ctx) {
    throw new Error('useInventoryAlerts must be used within InventoryAlertProvider');
  }
  return ctx;
}
