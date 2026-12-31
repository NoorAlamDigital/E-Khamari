'use client';

import { useEffect, useRef, useState } from 'react';
import type { CattleBreed, CattleProfile } from '@ekhamari/shared';
import {
  Camera,
  Download,
  FileDown,
  HeartPulse,
  IdCard,
  Loader2,
  Printer,
  ShieldCheck,
  Sprout,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

const BREED_LABELS: Record<CattleBreed, string> = {
  crossbred: 'সংকর জাত',
  friesian: 'ফ্রিজিয়ান',
  sahiwal: 'শাহীওয়াল',
  brahma: 'ব্রাহমা',
  local: 'দেশি',
  other: 'অন্যান্য',
};

const PURPOSE_LABELS: Record<CattleProfile['purpose'], string> = {
  dairy: 'দুগ্ধ উৎপাদন',
  beef: 'মোটাতাজাকরণ',
  breeding: 'প্রজনন',
};

const HEALTH_LABELS: Record<CattleProfile['healthStatus'], { text: string; className: string }> = {
  healthy: { text: 'সুস্থ', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  sick: { text: 'অসুস্থ', className: 'bg-rose-100 text-rose-800 border-rose-200' },
  under_treatment: { text: 'চিকিৎসাধীন', className: 'bg-amber-100 text-amber-800 border-amber-200' },
};

interface CattleIdCardModalProps {
  cattle: CattleProfile;
  coverPhotoUrl: string | null;
  farmName?: string;
  verifyUrl: string;
  issueDate: string;
  vaccineCount: number;
  hasOverdueVaccine: boolean;
  onClose: () => void;
  onOpenGallery: () => void;
}

export function CattleIdCardModal({
  cattle,
  coverPhotoUrl,
  farmName,
  verifyUrl,
  issueDate,
  vaccineCount,
  hasOverdueVaccine,
  onClose,
  onOpenGallery,
}: CattleIdCardModalProps) {
  const [layout, setLayout] = useState<'badge' | 'barn'>('barn');
  const [exporting, setExporting] = useState<'png' | 'pdf' | null>(null);
  const [exportError, setExportError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [coverPhotoUrl]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const showPhoto = Boolean(coverPhotoUrl) && !imgFailed;
  const healthBadge = HEALTH_LABELS[cattle.healthStatus] ?? HEALTH_LABELS.healthy;
  const safeTag = cattle.tagNumber.toLowerCase().replace(/[^a-z0-9-_]+/g, '-') || 'cattle';

  async function renderCardDataUrl(): Promise<string> {
    const node = cardRef.current;
    if (!node) {
      throw new Error('আইডি কার্ড পাওয়া যায়নি।');
    }
    const { toPng } = await import('html-to-image');
    return toPng(node, {
      cacheBust: true,
      pixelRatio: 3,
      backgroundColor: '#ffffff',
    });
  }

  async function handleDownloadPng() {
    setExporting('png');
    setExportError('');
    try {
      const dataUrl = await renderCardDataUrl();
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `ekhamari-id-card-${safeTag}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      setExportError(
        'PNG তৈরি করা যায়নি। বাহ্যিক লিংকের ছবির ক্ষেত্রে ব্রাউজার সীমাবদ্ধতা থাকতে পারে—অনুগ্রহ করে প্রিন্ট অপশন ব্যবহার করুন।'
      );
    } finally {
      setExporting(null);
    }
  }

  async function handleDownloadPdf() {
    setExporting('pdf');
    setExportError('');
    try {
      const [dataUrl, { jsPDF }] = await Promise.all([
        renderCardDataUrl(),
        import('jspdf'),
      ]);

      const img = new Image();
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('ছবি লোড করা যায়নি।'));
      });

      const isBadge = layout === 'badge';
      const pdf = new jsPDF({
        orientation: isBadge ? 'landscape' : 'portrait',
        unit: 'mm',
        format: isBadge ? [85.6, 54] : 'a5',
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = isBadge ? 2 : 8;
      const maxW = pageWidth - margin * 2;
      const maxH = pageHeight - margin * 2;
      const ratio = img.width / img.height;

      let renderW = maxW;
      let renderH = renderW / ratio;
      if (renderH > maxH) {
        renderH = maxH;
        renderW = renderH * ratio;
      }

      const x = (pageWidth - renderW) / 2;
      const y = (pageHeight - renderH) / 2;
      pdf.addImage(dataUrl, 'PNG', x, y, renderW, renderH);
      pdf.save(`ekhamari-id-card-${safeTag}.pdf`);
    } catch {
      setExportError(
        'PDF তৈরি করা যায়নি। বাহ্যিক লিংকের ছবির ক্ষেত্রে ব্রাউজার সীমাবদ্ধতা থাকতে পারে—অনুগ্রহ করে প্রিন্ট অপশন ব্যবহার করুন।'
      );
    } finally {
      setExporting(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cattle-id-card-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto print:static print:bg-white print:p-0 print:block"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto print:shadow-none print:border-0 print:rounded-none print:max-w-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toolbar (hidden in print) */}
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <IdCard className="w-5 h-5 text-emerald-600 shrink-0" />
            <h2
              id="cattle-id-card-modal-title"
              className="text-sm font-bold text-slate-900 truncate"
            >
              প্রিন্টযোগ্য পশু আইডি কার্ড ({cattle.tagNumber})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Layout switcher */}
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setLayout('barn')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  layout === 'barn'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                বার্ন কার্ড
              </button>
              <button
                type="button"
                onClick={() => setLayout('badge')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  layout === 'badge'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                ব্যাচ সাইজ
              </button>
            </div>

            <button
              type="button"
              disabled={exporting !== null}
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {exporting === 'png' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              PNG
            </button>

            <button
              type="button"
              disabled={exporting !== null}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {exporting === 'pdf' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              PDF
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              প্রিন্ট
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="আইডি কার্ড বন্ধ করুন"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Missing photo quick prompt (hidden in print) */}
        {!showPhoto && (
          <div className="mx-4 sm:mx-6 mt-4 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 print:hidden">
            <span>এই পশুর এখনো কোনো ছবি নেই — গ্যালারি থেকে ছবি যুক্ত করলে আইডি কার্ডে দেখা যাবে।</span>
            <button
              type="button"
              onClick={onOpenGallery}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 transition-colors cursor-pointer shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              ছবি যোগ করুন
            </button>
          </div>
        )}

        {exportError && (
          <div className="mx-4 sm:mx-6 mt-3 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700 print:hidden">
            {exportError}
          </div>
        )}

        {/* Card Preview & Print Surface */}
        <div className="p-5 sm:p-8 bg-slate-100/80 flex items-center justify-center print:bg-white print:p-6">
          {layout === 'barn' ? (
            /* Barn Stall Sign / Large High-Contrast ID Card */
            <div
              ref={cardRef}
              className="print-paper w-full max-w-md bg-white rounded-2xl border-2 border-emerald-700 overflow-hidden shadow-lg print:shadow-none print:max-w-lg"
            >
              {/* Top Brand Banner */}
              <div className="bg-emerald-700 text-white px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                    <Sprout className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold tracking-tight leading-tight">
                      e-KHAMARI
                    </p>
                    <p className="text-[11px] text-emerald-100 truncate">
                      {farmName || 'স্মার্ট খামারি • পশু পরিচিতি কার্ড'}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-block px-2.5 py-1 rounded-lg bg-amber-300 text-slate-900 font-mono text-sm font-black tracking-wide">
                    {cattle.tagNumber}
                  </span>
                </div>
              </div>

              {/* Photo & Primary Identity */}
              <div className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-stretch">
                  <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-2xl overflow-hidden border-2 border-slate-200 bg-slate-50 shrink-0 flex items-center justify-center">
                    {showPhoto ? (
                      <img
                        src={coverPhotoUrl!}
                        alt={cattle.name || cattle.tagNumber}
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-3 text-slate-400">
                        <Camera className="w-9 h-9 mx-auto mb-1 opacity-60" />
                        <p className="text-[11px] font-bold font-mono text-slate-600">
                          {cattle.tagNumber}
                        </p>
                        <p className="text-[10px]">ছবি সংযুক্ত নয়</p>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between text-center sm:text-left">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        Cattle Identification Card
                      </p>
                      <h3 className="text-2xl font-extrabold text-slate-900 leading-tight truncate mt-0.5">
                        {cattle.name || cattle.tagNumber}
                      </h3>
                      <p className="text-sm font-semibold text-slate-600 mt-0.5">
                        {BREED_LABELS[cattle.breed]} •{' '}
                        {cattle.gender === 'female' ? 'গাভী' : 'ষাঁড়'}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold ${healthBadge.className}`}
                      >
                        <HeartPulse className="w-3 h-3" />
                        {healthBadge.text}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-200 bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        {PURPOSE_LABELS[cattle.purpose]}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 text-left">
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                        <p className="text-[10px] text-slate-500">ওজন</p>
                        <p className="text-xs font-extrabold text-slate-900">
                          {cattle.weightKg} কেজি
                        </p>
                      </div>
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                        <p className="text-[10px] text-slate-500">বয়স</p>
                        <p className="text-xs font-extrabold text-slate-900">
                          {cattle.ageMonths} মাস
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Big Barn Scannable QR Section */}
                <div className="rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="p-2 bg-white rounded-xl border border-slate-200 shadow-xs shrink-0">
                    <QRCodeSVG value={verifyUrl} size={118} level="M" />
                  </div>
                  <div className="text-center sm:text-left space-y-1.5 min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center justify-center sm:justify-start gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      দ্রুত শনাক্তকরণ QR কোড
                    </p>
                    <p className="text-lg font-mono font-black text-slate-900 tracking-wide">
                      {cattle.qrCodeId}
                    </p>
                    <p className="text-xs text-slate-600 leading-snug">
                      স্ক্যান করে পশুর প্রোফাইল, টিকা রেকর্ড ও স্বাস্থ্য সনদ তাৎক্ষণিকভাবে যাচাই করুন।
                    </p>
                    <p
                      className={`text-[11px] font-bold ${
                        hasOverdueVaccine ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {vaccineCount === 0
                        ? 'টিকা রেকর্ড: যুক্ত করা হয়নি'
                        : hasOverdueVaccine
                        ? `টিকা সতর্কতা: বুস্টার বাকি (${vaccineCount}টি রেকর্ড)`
                        : `টিকা হালনাগাদ (${vaccineCount}টি রেকর্ড)`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer Strip */}
              <div className="bg-slate-900 text-slate-300 px-5 py-2 flex items-center justify-between text-[10px]">
                <span className="font-mono">ID: {cattle.tagNumber}</span>
                <span>ইস্যু তারিখ: {issueDate}</span>
              </div>
            </div>
          ) : (
            /* Compact CR80 Lanyard / Ear-Tag Companion Badge */
            <div
              ref={cardRef}
              className="print-paper w-full max-w-[380px] aspect-[1.586/1] bg-white rounded-xl border-2 border-emerald-700 overflow-hidden shadow-lg flex flex-col justify-between print:shadow-none"
            >
              <div className="bg-emerald-700 text-white px-3.5 py-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Sprout className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-extrabold tracking-tight truncate">
                    e-KHAMARI
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded bg-amber-300 text-slate-900 font-mono text-[11px] font-black">
                  {cattle.tagNumber}
                </span>
              </div>

              <div className="px-3.5 py-2.5 flex items-center gap-3 flex-1 min-h-0">
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0 flex items-center justify-center">
                  {showPhoto ? (
                    <img
                      src={coverPhotoUrl!}
                      alt={cattle.name || cattle.tagNumber}
                      onError={() => setImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="w-7 h-7 text-slate-300" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-0.5">
                  <h3 className="text-base font-extrabold text-slate-900 truncate leading-tight">
                    {cattle.name || cattle.tagNumber}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-600 truncate">
                    {BREED_LABELS[cattle.breed]} •{' '}
                    {cattle.gender === 'female' ? 'গাভী' : 'ষাঁড়'}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    ওজন: <strong className="text-slate-800">{cattle.weightKg} কেজি</strong> • বয়স:{' '}
                    {cattle.ageMonths} মাস
                  </p>
                  <span
                    className={`inline-block mt-1 px-1.5 py-0.5 rounded border text-[9px] font-bold ${healthBadge.className}`}
                  >
                    {healthBadge.text}
                  </span>
                </div>

                <div className="text-center shrink-0">
                  <div className="p-1 bg-white rounded-lg border border-slate-200">
                    <QRCodeSVG value={verifyUrl} size={64} level="M" />
                  </div>
                  <p className="text-[8px] font-mono font-bold text-slate-700 mt-0.5">
                    {cattle.qrCodeId}
                  </p>
                </div>
              </div>

              <div className="bg-slate-900 text-slate-300 px-3.5 py-1 flex items-center justify-between text-[9px]">
                <span className="truncate">{farmName || 'স্মার্ট খামারি'}</span>
                <span className="font-mono shrink-0">{issueDate}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
