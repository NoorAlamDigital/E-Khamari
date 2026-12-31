import test from 'node:test';
import assert from 'node:assert/strict';
import type { CattleProfile, HealthRecord } from '@ekhamari/shared';
import {
  buildCattleAndHealthCsv,
  buildCattleExportFilename,
  computeRecordStatusLabel,
  escapeCsvCell,
  formatCsvRow,
} from './cattle-csv-export';

const SAMPLE_CATTLE: CattleProfile[] = [
  {
    id: 'c1',
    farmId: 'f1',
    ownerId: 'u1',
    qrCodeId: 'EKH-2026-001',
    tagNumber: 'TAG-101',
    name: 'লক্ষ্মী, রানি',
    breed: 'friesian',
    gender: 'female',
    purpose: 'dairy',
    ageMonths: 42,
    weightKg: 430,
    dailyMilkLiters: 16.5,
    healthStatus: 'healthy',
    photoUrls: ['https://example.com/1.jpg', 'https://example.com/2.jpg'],
    createdAt: '2026-12-01',
    updatedAt: '2026-12-30',
  },
  {
    id: 'c2',
    farmId: 'f1',
    ownerId: 'u1',
    qrCodeId: 'EKH-2026-002',
    tagNumber: 'TAG-102',
    name: 'সুলতান "বীর"',
    breed: 'brahma',
    gender: 'male',
    purpose: 'beef',
    ageMonths: 28,
    weightKg: 510,
    healthStatus: 'under_treatment',
    photoUrls: [],
    createdAt: '2026-12-10',
    updatedAt: '2026-12-30',
  },
];

const SAMPLE_RECORDS: HealthRecord[] = [
  {
    id: 'h1',
    cattleId: 'c1',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'vaccine',
    title: 'খুরা রোগ (FMD) টিকা',
    date: '2026-07-04',
    nextDueDate: '2027-01-04',
    vetName: 'ডা. মাহফুজুর রহমান',
    notes: '৬ মাস পর পর বুস্টার, ডোজ ১',
    costBdt: 450,
  },
  {
    id: 'h2',
    cattleId: 'c2',
    farmId: 'f1',
    ownerId: 'u1',
    type: 'deworming',
    title: 'কৃমিনাশক (Deworming)',
    date: '2025-12-28',
    nextDueDate: '2026-12-28',
    notes: '=SUM(A1:A2)',
  },
];

test('escapeCsvCell handles RFC 4180 quoting, Bengali Unicode, numbers, and formula injection', () => {
  assert.equal(escapeCsvCell('TAG-101'), 'TAG-101');
  assert.equal(escapeCsvCell(430), '430');
  assert.equal(escapeCsvCell(null), '');
  assert.equal(escapeCsvCell('লক্ষ্মী, রানি'), '"লক্ষ্মী, রানি"');
  assert.equal(escapeCsvCell('সুলতান "বীর"'), '"সুলতান ""বীর"""');
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCsvCell('+cmd'), "'+cmd");
  assert.equal(formatCsvRow(['a,b', 10, true]), '"a,b",10,হ্যাঁ');
});

test('computeRecordStatusLabel classifies overdue, due today, due soon, and scheduled dates', () => {
  assert.match(computeRecordStatusLabel('2026-12-28', '2026-12-31'), /মেয়াদ উত্তীর্ণ \(3 দিন আগে\)/);
  assert.equal(computeRecordStatusLabel('2026-12-31', '2026-12-31'), 'আজই নির্ধারিত (Due Today)');
  assert.equal(computeRecordStatusLabel('2027-01-04', '2026-12-31'), 'আসন্ন (4 দিন বাকি)');
  assert.equal(computeRecordStatusLabel('2027-05-15', '2026-12-31'), 'নির্ধারিত (135 দিন পর)');
  assert.equal(computeRecordStatusLabel(undefined, '2026-12-31'), 'সম্পন্ন (No Next Due)');
});

test('buildCattleAndHealthCsv includes UTF-8 BOM, complete cattle inventory, and joined health records', () => {
  const csv = buildCattleAndHealthCsv({
    cattleList: SAMPLE_CATTLE,
    healthRecords: SAMPLE_RECORDS,
    exportedAtDate: '2026-12-31',
    photoCountByCattleId: { c1: 3, c2: 1 },
  });

  assert.ok(csv.startsWith('\uFEFF'), 'should start with UTF-8 BOM for spreadsheet support');
  assert.ok(csv.includes('[১] গবাদিপশুর পূর্ণাঙ্গ তালিকা (Livestock Inventory)'));
  assert.ok(csv.includes('[২] স্বাস্থ্য ও টিকা রেকর্ড (Health & Vaccination Records)'));
  assert.ok(csv.includes('TAG-101,EKH-2026-001,"লক্ষ্মী, রানি"'));
  assert.ok(csv.includes('TAG-102,EKH-2026-002,"সুলতান ""বীর"""'));
  assert.ok(csv.includes('খুরা রোগ (FMD) টিকা'));
  assert.ok(csv.includes('ডা. মাহফুজুর রহমান,450'));
  assert.ok(csv.includes("'=SUM(A1:A2)"));
  // Verify photoCountByCattleId override is respected
  assert.ok(csv.includes(',3,1,খুরা রোগ (FMD) টিকা,2027-01-04,'));
});

test('buildCattleAndHealthCsv handles empty inventory and health records gracefully', () => {
  const csv = buildCattleAndHealthCsv({
    cattleList: [],
    healthRecords: [],
    exportedAtDate: '2026-12-31',
  });

  assert.ok(csv.includes('কোনো গবাদিপশু নিবন্ধিত নেই'));
  assert.ok(csv.includes('কোনো স্বাস্থ্য বা টিকা রেকর্ড নেই'));
});

test('buildCattleExportFilename sanitizes date into clean CSV filename', () => {
  assert.equal(
    buildCattleExportFilename('2026-12-31'),
    'ekhamari-cattle-inventory-health-2026-12-31.csv'
  );
});
