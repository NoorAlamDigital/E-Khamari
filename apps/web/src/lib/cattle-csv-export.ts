import type { CattleBreed, CattleProfile, HealthRecord } from '@ekhamari/shared';

const CSV_BOM = '\uFEFF';

const BREED_LABELS_BN: Record<CattleBreed, string> = {
  crossbred: 'সংকর জাত (Crossbred)',
  friesian: 'ফ্রিজিয়ান (Friesian)',
  sahiwal: 'শাহীওয়াল (Sahiwal)',
  brahma: 'ব্রাহমা (Brahma)',
  local: 'দেশি (Local)',
  other: 'অন্যান্য (Other)',
};

const GENDER_LABELS_BN: Record<CattleProfile['gender'], string> = {
  female: 'গাভী / মাদি (Female)',
  male: 'ষাঁড় / পুরুষ (Male)',
};

const PURPOSE_LABELS_BN: Record<CattleProfile['purpose'], string> = {
  dairy: 'দুগ্ধ উৎপাদন (Dairy)',
  beef: 'মোটাতাজাকরণ (Beef)',
  breeding: 'প্রজনন (Breeding)',
};

const HEALTH_STATUS_LABELS_BN: Record<CattleProfile['healthStatus'], string> = {
  healthy: 'সুস্থ (Healthy)',
  sick: 'অসুস্থ (Sick)',
  under_treatment: 'চিকিৎসাধীন (Under Treatment)',
};

const RECORD_TYPE_LABELS_BN: Record<HealthRecord['type'], string> = {
  vaccine: 'টিকা (Vaccine)',
  deworming: 'কৃমিনাশক (Deworming)',
  treatment: 'চিকিৎসা (Treatment)',
  checkup: 'স্বাস্থ্য পরীক্ষা (Checkup)',
};

/**
 * Escapes a single CSV cell per RFC 4180 and neutralizes spreadsheet formula injection
 * when plain text values begin with '=', '+', '-', '@', tab, or carriage return.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  if (typeof value === 'boolean') {
    return value ? 'হ্যাঁ' : 'না';
  }

  let text = String(value);
  // Prevent CSV formula injection in Excel / Google Sheets for string cells
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function formatCsvRow(cells: Array<string | number | boolean | null | undefined>): string {
  return cells.map((cell) => escapeCsvCell(cell)).join(',');
}

function daysBetween(targetDateStr: string, todayStr: string): number | null {
  const tMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(targetDateStr);
  const cMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayStr);
  if (!tMatch || !cMatch) return null;
  const targetMs = Date.UTC(Number(tMatch[1]), Number(tMatch[2]) - 1, Number(tMatch[3]));
  const currentMs = Date.UTC(Number(cMatch[1]), Number(cMatch[2]) - 1, Number(cMatch[3]));
  return Math.round((targetMs - currentMs) / (1000 * 60 * 60 * 24));
}

export function computeRecordStatusLabel(
  nextDueDate: string | undefined,
  todayStr: string
): string {
  if (!nextDueDate) return 'সম্পন্ন (No Next Due)';
  const diff = daysBetween(nextDueDate, todayStr);
  if (diff === null) return `নির্ধারিত (${nextDueDate})`;
  if (diff < 0) return `মেয়াদ উত্তীর্ণ (${Math.abs(diff)} দিন আগে)`;
  if (diff === 0) return 'আজই নির্ধারিত (Due Today)';
  if (diff <= 7) return `আসন্ন (${diff} দিন বাকি)`;
  return `নির্ধারিত (${diff} দিন পর)`;
}

export interface CattleCsvExportInput {
  cattleList: CattleProfile[];
  healthRecords: HealthRecord[];
  exportedAtDate: string;
  photoCountByCattleId?: Record<string, number>;
}

/**
 * Generates a UTF-8 BOM CSV containing two cleanly structured sections:
 * 1. Complete Livestock Inventory (পশুর পূর্ণাঙ্গ তালিকা)
 * 2. Health & Vaccination Records (স্বাস্থ্য ও টিকা রেকর্ড)
 */
export function buildCattleAndHealthCsv({
  cattleList,
  healthRecords,
  exportedAtDate,
  photoCountByCattleId = {},
}: CattleCsvExportInput): string {
  const cattleById = new Map<string, CattleProfile>();
  for (const cattle of cattleList) {
    cattleById.set(cattle.id, cattle);
  }

  const recordsByCattleId = new Map<string, HealthRecord[]>();
  for (const rec of healthRecords) {
    const bucket = recordsByCattleId.get(rec.cattleId) ?? [];
    bucket.push(rec);
    recordsByCattleId.set(rec.cattleId, bucket);
  }

  const lines: string[] = [];

  // Report summary header
  lines.push(formatCsvRow(['e-KHAMARI গবাদিপশু ও স্বাস্থ্য রেকর্ড রিপোর্ট', exportedAtDate]));
  lines.push(
    formatCsvRow([
      'মোট পশু',
      cattleList.length,
      'মোট স্বাস্থ্য রেকর্ড',
      healthRecords.length,
    ])
  );
  lines.push('');

  // Section 1: Complete Livestock Inventory
  lines.push(formatCsvRow(['[১] গবাদিপশুর পূর্ণাঙ্গ তালিকা (Livestock Inventory)']));
  lines.push(
    formatCsvRow([
      'ট্যাগ নম্বর (Tag Number)',
      'QR কোড আইডি (QR Code ID)',
      'নাম (Name)',
      'জাত (Breed)',
      'লিঙ্গ (Gender)',
      'উদ্দেশ্য (Purpose)',
      'বয়স (মাস / Age Months)',
      'ওজন (কেজি / Weight kg)',
      'দৈনিক দুধ (লিটার / Daily Milk L)',
      'স্বাস্থ্য অবস্থা (Health Status)',
      'গ্যালারি ছবি সংখ্যা (Photos)',
      'স্বাস্থ্য রেকর্ড সংখ্যা (Health Records)',
      'পরবর্তী টিকা / স্বাস্থ্য সেবা (Next Due Item)',
      'পরবর্তী নির্ধারিত তারিখ (Next Due Date)',
      'নিবন্ধন তারিখ (Created At)',
      'সর্বশেষ হালনাগাদ (Updated At)',
    ])
  );

  if (cattleList.length === 0) {
    lines.push(formatCsvRow(['কোনো গবাদিপশু নিবন্ধিত নেই']));
  } else {
    for (const cattle of cattleList) {
      const linkedRecords = [...(recordsByCattleId.get(cattle.id) ?? [])].sort((a, b) => {
        if (a.nextDueDate && b.nextDueDate) return a.nextDueDate.localeCompare(b.nextDueDate);
        if (a.nextDueDate) return -1;
        if (b.nextDueDate) return 1;
        return b.date.localeCompare(a.date);
      });
      const upcoming = linkedRecords.find((r) => Boolean(r.nextDueDate)) ?? linkedRecords[0];
      const photoCount =
        photoCountByCattleId[cattle.id] ?? cattle.photoUrls?.length ?? 0;

      lines.push(
        formatCsvRow([
          cattle.tagNumber,
          cattle.qrCodeId,
          cattle.name ?? '',
          BREED_LABELS_BN[cattle.breed] ?? cattle.breed,
          GENDER_LABELS_BN[cattle.gender] ?? cattle.gender,
          PURPOSE_LABELS_BN[cattle.purpose] ?? cattle.purpose,
          cattle.ageMonths,
          cattle.weightKg,
          cattle.dailyMilkLiters ?? '',
          HEALTH_STATUS_LABELS_BN[cattle.healthStatus] ?? cattle.healthStatus,
          photoCount,
          linkedRecords.length,
          upcoming?.title ?? '',
          upcoming?.nextDueDate ?? '',
          cattle.createdAt,
          cattle.updatedAt,
        ])
      );
    }
  }

  lines.push('');

  // Section 2: Health & Vaccination Records
  lines.push(formatCsvRow(['[২] স্বাস্থ্য ও টিকা রেকর্ড (Health & Vaccination Records)']));
  lines.push(
    formatCsvRow([
      'পশুর ট্যাগ নম্বর (Cattle Tag)',
      'পশুর নাম (Cattle Name)',
      'QR কোড আইডি (QR Code ID)',
      'রেকর্ডের ধরন (Record Type)',
      'টিকা / চিকিৎসার বিবরণ (Title)',
      'প্রদানের তারিখ (Date)',
      'পরবর্তী নির্ধারিত তারিখ (Next Due Date)',
      'রিমাইন্ডার অবস্থা (Status)',
      'পশুচিকিৎসক (Vet Name)',
      'খরচ (টাকা / Cost BDT)',
      'নোট (Notes)',
    ])
  );

  const sortedHealthRecords = [...healthRecords].sort((a, b) => {
    if (a.nextDueDate && b.nextDueDate) {
      const dueCmp = a.nextDueDate.localeCompare(b.nextDueDate);
      if (dueCmp !== 0) return dueCmp;
    }
    return b.date.localeCompare(a.date);
  });

  if (sortedHealthRecords.length === 0) {
    lines.push(formatCsvRow(['কোনো স্বাস্থ্য বা টিকা রেকর্ড নেই']));
  } else {
    for (const rec of sortedHealthRecords) {
      const cattle = cattleById.get(rec.cattleId);
      lines.push(
        formatCsvRow([
          cattle?.tagNumber ?? rec.cattleId,
          cattle?.name ?? '',
          cattle?.qrCodeId ?? '',
          RECORD_TYPE_LABELS_BN[rec.type] ?? rec.type,
          rec.title,
          rec.date,
          rec.nextDueDate ?? '',
          computeRecordStatusLabel(rec.nextDueDate, exportedAtDate),
          rec.vetName ?? '',
          rec.costBdt ?? '',
          rec.notes ?? '',
        ])
      );
    }
  }

  return `${CSV_BOM}${lines.join('\r\n')}\r\n`;
}

export function buildCattleExportFilename(exportedAtDate: string): string {
  const safeDate = exportedAtDate.replace(/[^0-9-]/g, '') || 'export';
  return `ekhamari-cattle-inventory-health-${safeDate}.csv`;
}

export function triggerCsvDownload(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
