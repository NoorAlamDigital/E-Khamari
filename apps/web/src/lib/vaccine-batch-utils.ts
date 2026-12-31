import type { HealthRecord } from '@ekhamari/shared';

export interface BatchHealthCompletionUpdate {
  id: string;
  date: string;
  nextDueDate: string;
}

/**
 * Infers booster interval in months from a vaccination or deworming title.
 * Matches Anthrax / LSD -> 12 months, Deworming -> 3 months, and defaults to 6 months.
 */
export function inferVaccineIntervalMonths(title: string): number {
  const normalized = title.toLowerCase();
  if (
    normalized.includes('anthrax') ||
    normalized.includes('তড়কা') ||
    normalized.includes('lsd') ||
    normalized.includes('লাম্পি')
  ) {
    return 12;
  }
  if (normalized.includes('deworm') || normalized.includes('কৃমিনাশক')) {
    return 3;
  }
  return 6;
}

/**
 * Adds a number of calendar months to an ISO YYYY-MM-DD date string.
 */
export function addMonthsToIsoDate(dateStr: string, months: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1 + months, d);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function toggleIdSelection(selectedIds: string[], id: string): string[] {
  if (selectedIds.includes(id)) {
    return selectedIds.filter((item) => item !== id);
  }
  return [...selectedIds, id];
}

export function areAllVisibleSelected(
  selectedIds: string[],
  visibleIds: string[]
): boolean {
  if (visibleIds.length === 0) return false;
  const selectedSet = new Set(selectedIds);
  return visibleIds.every((id) => selectedSet.has(id));
}

export function toggleSelectAllVisible(
  selectedIds: string[],
  visibleIds: string[]
): string[] {
  if (visibleIds.length === 0) return selectedIds;
  if (areAllVisibleSelected(selectedIds, visibleIds)) {
    const visibleSet = new Set(visibleIds);
    return selectedIds.filter((id) => !visibleSet.has(id));
  }
  const merged = new Set(selectedIds);
  for (const id of visibleIds) {
    merged.add(id);
  }
  return Array.from(merged);
}

export function selectUrgentIds(
  items: Array<{ record: { id: string }; urgency: string }>
): string[] {
  return items
    .filter((item) => item.urgency === 'overdue' || item.urgency === 'due_soon')
    .map((item) => item.record.id);
}

export function pruneSelectionToExisting(
  selectedIds: string[],
  records: Array<{ id: string }>
): string[] {
  if (selectedIds.length === 0) return selectedIds;
  const existingSet = new Set(records.map((r) => r.id));
  const filtered = selectedIds.filter((id) => existingSet.has(id));
  return filtered.length === selectedIds.length ? selectedIds : filtered;
}

export function buildBatchCompletionUpdates(
  records: HealthRecord[],
  completedDate: string
): BatchHealthCompletionUpdate[] {
  return records.map((rec) => {
    const intervalMonths = inferVaccineIntervalMonths(rec.title);
    return {
      id: rec.id,
      date: completedDate,
      nextDueDate: addMonthsToIsoDate(completedDate, intervalMonths),
    };
  });
}

export function applyBatchUpdatesToList(
  currentList: HealthRecord[],
  updates: BatchHealthCompletionUpdate[]
): HealthRecord[] {
  const updateMap = new Map(updates.map((u) => [u.id, u]));
  return currentList.map((rec) => {
    const upd = updateMap.get(rec.id);
    if (!upd) return rec;
    return {
      ...rec,
      date: upd.date,
      nextDueDate: upd.nextDueDate,
    };
  });
}
