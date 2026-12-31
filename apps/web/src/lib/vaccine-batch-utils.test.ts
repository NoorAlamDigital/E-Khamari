import test from 'node:test';
import assert from 'node:assert/strict';
import type { HealthRecord } from '@ekhamari/shared';
import {
  applyBatchUpdatesToList,
  areAllVisibleSelected,
  buildBatchCompletionUpdates,
  inferVaccineIntervalMonths,
  pruneSelectionToExisting,
  selectUrgentIds,
  toggleIdSelection,
  toggleSelectAllVisible,
} from './vaccine-batch-utils.ts';

test('toggleIdSelection and toggleSelectAllVisible manage selection cleanly', () => {
  assert.deepEqual(toggleIdSelection([], 'h1'), ['h1']);
  assert.deepEqual(toggleIdSelection(['h1', 'h2'], 'h1'), ['h2']);

  assert.equal(areAllVisibleSelected(['h1', 'h2'], ['h1', 'h2']), true);
  assert.equal(areAllVisibleSelected(['h1'], ['h1', 'h2']), false);
  assert.equal(areAllVisibleSelected(['h1'], []), false);

  // Select all visible merges with already-selected hidden items
  assert.deepEqual(toggleSelectAllVisible(['h9', 'h1'], ['h1', 'h2']), ['h9', 'h1', 'h2']);
  // Toggling when all visible are selected unselects only the visible IDs
  assert.deepEqual(toggleSelectAllVisible(['h9', 'h1', 'h2'], ['h1', 'h2']), ['h9']);
});

test('selectUrgentIds and pruneSelectionToExisting filter properly', () => {
  const items = [
    { record: { id: 'h1' }, urgency: 'overdue' },
    { record: { id: 'h2' }, urgency: 'due_soon' },
    { record: { id: 'h3' }, urgency: 'scheduled' },
    { record: { id: 'h4' }, urgency: 'completed' },
  ];
  assert.deepEqual(selectUrgentIds(items), ['h1', 'h2']);

  assert.deepEqual(
    pruneSelectionToExisting(['h1', 'deleted_id', 'h3'], [{ id: 'h1' }, { id: 'h3' }]),
    ['h1', 'h3']
  );
});

test('buildBatchCompletionUpdates and applyBatchUpdatesToList reschedule by vaccine interval', () => {
  assert.equal(inferVaccineIntervalMonths('তড়কা রোগ (Anthrax) টিকা'), 12);
  assert.equal(inferVaccineIntervalMonths('লাম্পি স্কিন (LSD) টিকা'), 12);
  assert.equal(inferVaccineIntervalMonths('কৃমিনাশক (Deworming)'), 3);
  assert.equal(inferVaccineIntervalMonths('খুরা রোগ (FMD) টিকা'), 6);

  const records: HealthRecord[] = [
    {
      id: 'h1',
      cattleId: 'c1',
      farmId: 'f1',
      ownerId: 'u1',
      type: 'vaccine',
      title: 'তড়কা রোগ (Anthrax) টিকা',
      date: '2025-12-28',
      nextDueDate: '2026-12-28',
    },
    {
      id: 'h2',
      cattleId: 'c2',
      farmId: 'f1',
      ownerId: 'u1',
      type: 'deworming',
      title: 'কৃমিনাশক (Deworming)',
      date: '2026-09-01',
      nextDueDate: '2026-12-01',
    },
    {
      id: 'h3',
      cattleId: 'c2',
      farmId: 'f1',
      ownerId: 'u1',
      type: 'vaccine',
      title: 'খুরা রোগ (FMD) টিকা',
      date: '2026-06-01',
      nextDueDate: '2026-12-01',
    },
  ];

  const updates = buildBatchCompletionUpdates([records[0], records[1]], '2026-12-31');
  assert.deepEqual(updates, [
    { id: 'h1', date: '2026-12-31', nextDueDate: '2027-12-31' },
    { id: 'h2', date: '2026-12-31', nextDueDate: '2027-03-31' },
  ]);

  const updatedList = applyBatchUpdatesToList(records, updates);
  assert.equal(updatedList[0].date, '2026-12-31');
  assert.equal(updatedList[0].nextDueDate, '2027-12-31');
  assert.equal(updatedList[1].nextDueDate, '2027-03-31');
  // Untouched third record remains unchanged
  assert.equal(updatedList[2].date, '2026-06-01');
  assert.equal(updatedList[2].nextDueDate, '2026-12-01');
});
