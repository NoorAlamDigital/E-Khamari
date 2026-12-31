import test from 'node:test';
import assert from 'node:assert/strict';
import type { CattleProfile } from '@ekhamari/shared';
import type { MilkProductionLog } from './firestore-service';
import {
  computeMilkTotal,
  findMilkLogForCattleDate,
  getDairyCattleChoices,
  getLatestMilkLogForCattle,
  shiftDateByDays,
  upsertMilkLogInList,
  validateMilkLogDraft,
} from './milk-log-utils';

const LOGS: MilkProductionLog[] = [
  {
    id: 'm1',
    ownerId: 'u1',
    cattleId: 'c1',
    cattleTag: 'TAG-101',
    cattleName: 'লক্ষ্মী',
    date: '2026-12-30',
    morningLiters: 9.5,
    eveningLiters: 7.2,
    totalLiters: 16.7,
  },
  {
    id: 'm2',
    ownerId: 'u1',
    cattleId: 'c1',
    cattleTag: 'TAG-101',
    cattleName: 'লক্ষ্মী',
    date: '2026-12-29',
    morningLiters: 9.0,
    eveningLiters: 7.0,
    totalLiters: 16.0,
  },
];

const CATTLE: CattleProfile[] = [
  {
    id: 'c2',
    farmId: 'f1',
    ownerId: 'u1',
    qrCodeId: 'EKH-2',
    tagNumber: 'TAG-102',
    name: 'সুলতান',
    breed: 'brahma',
    gender: 'male',
    purpose: 'beef',
    ageMonths: 28,
    weightKg: 510,
    healthStatus: 'healthy',
    photoUrls: [],
    createdAt: '2026-12-01',
    updatedAt: '2026-12-30',
  },
  {
    id: 'c1',
    farmId: 'f1',
    ownerId: 'u1',
    qrCodeId: 'EKH-1',
    tagNumber: 'TAG-101',
    name: 'লক্ষ্মী',
    breed: 'friesian',
    gender: 'female',
    purpose: 'dairy',
    ageMonths: 42,
    weightKg: 430,
    healthStatus: 'healthy',
    photoUrls: [],
    createdAt: '2026-12-01',
    updatedAt: '2026-12-30',
  },
];

test('computeMilkTotal and validateMilkLogDraft validate morning/evening inputs cleanly', () => {
  assert.equal(computeMilkTotal(9.45, 7.21), 16.7);

  const ok = validateMilkLogDraft({
    cattleId: 'c1',
    date: '2026-12-31',
    morningInput: '10.2',
    eveningInput: '7.8',
  });
  assert.deepEqual(ok, {
    valid: true,
    morningLiters: 10.2,
    eveningLiters: 7.8,
    totalLiters: 18,
  });

  const morningOnly = validateMilkLogDraft({
    cattleId: 'c1',
    date: '2026-12-31',
    morningInput: '9.5',
    eveningInput: '',
  });
  assert.deepEqual(morningOnly, {
    valid: true,
    morningLiters: 9.5,
    eveningLiters: 0,
    totalLiters: 9.5,
  });

  const zeroTotal = validateMilkLogDraft({
    cattleId: 'c1',
    date: '2026-12-31',
    morningInput: '0',
    eveningInput: '0',
  });
  assert.equal(zeroTotal.valid, false);

  const negative = validateMilkLogDraft({
    cattleId: 'c1',
    date: '2026-12-31',
    morningInput: '-1',
    eveningInput: '5',
  });
  assert.equal(negative.valid, false);

  const overLimit = validateMilkLogDraft({
    cattleId: 'c1',
    date: '2026-12-31',
    morningInput: '120',
    eveningInput: '5',
  });
  assert.equal(overLimit.valid, false);
});

test('findMilkLogForCattleDate, getLatestMilkLogForCattle, and upsertMilkLogInList work deterministically', () => {
  const found = findMilkLogForCattleDate(LOGS, 'c1', '2026-12-30');
  assert.equal(found?.id, 'm1');
  assert.equal(findMilkLogForCattleDate(LOGS, 'c1', '2026-12-31'), null);

  const prev = getLatestMilkLogForCattle(LOGS, 'c1', '2026-12-30');
  assert.equal(prev?.id, 'm2');

  const updated = upsertMilkLogInList(LOGS, {
    ...LOGS[0],
    eveningLiters: 8.0,
    totalLiters: 17.5,
  });
  assert.equal(updated.length, 2);
  assert.equal(updated[0].totalLiters, 17.5);

  const added = upsertMilkLogInList(LOGS, {
    id: 'm3',
    ownerId: 'u1',
    cattleId: 'c1',
    cattleTag: 'TAG-101',
    date: '2026-12-31',
    morningLiters: 10.5,
    eveningLiters: 8.0,
    totalLiters: 18.5,
  });
  assert.equal(added.length, 3);
  assert.equal(added[0].id, 'm3');
});

test('shiftDateByDays and getDairyCattleChoices return expected values', () => {
  assert.equal(shiftDateByDays('2026-12-31', -1), '2026-12-30');
  assert.equal(shiftDateByDays('2026-01-01', -1), '2025-12-31');

  const choices = getDairyCattleChoices(CATTLE);
  assert.equal(choices.length, 1);
  assert.equal(choices[0].id, 'c1');
});
