'use client';

import { useState } from 'react';
import type { CattleProfile, HealthRecord } from '@ekhamari/shared';
import {
  CheckCircle2,
  Clock,
  MessageSquareText,
  Phone,
  Send,
  ShieldAlert,
  Smartphone,
  Trash2,
  X,
  RefreshCw,
} from 'lucide-react';
import { SMS_PHONE_REGEX, type SmsAlertLog } from '@/lib/firestore-service';

export interface DueReminderCandidate {
  record: HealthRecord;
  cattle?: CattleProfile;
  daysRemaining: number | null;
}

interface SmsReminderPanelProps {
  ownerId: string | null;
  enabled: boolean;
  onToggleEnabled: (next: boolean) => void;
  phoneNumber: string;
  onPhoneNumberChange: (next: string) => void;
  smsLogs: SmsAlertLog[];
  dueIn24hItems: DueReminderCandidate[];
  sentKeySet: Set<string>;
  sendingId: string | null;
  activePreview: SmsAlertLog | null;
  onDismissPreview: () => void;
  onSelectPreview: (log: SmsAlertLog) => void;
  onRun24hCheck: () => void;
  onSendTestForRecord: (record: HealthRecord, cattle?: CattleProfile) => void;
  onSendDemoAlert: () => void;
  onDeleteLog: (id: string) => void;
  statusMessage: string;
}

function formatSentTime(isoStr: string): string {
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return isoStr;
  try {
    return dt.toLocaleString('bn-BD', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dt.toISOString().slice(0, 16).replace('T', ' ');
  }
}

export function SmsReminderPanel({
  ownerId,
  enabled,
  onToggleEnabled,
  phoneNumber,
  onPhoneNumberChange,
  smsLogs,
  dueIn24hItems,
  sentKeySet,
  sendingId,
  activePreview,
  onDismissPreview,
  onSelectPreview,
  onRun24hCheck,
  onSendTestForRecord,
  onSendDemoAlert,
  onDeleteLog,
  statusMessage,
}: SmsReminderPanelProps) {
  const [showAllLogs, setShowAllLogs] = useState(false);

  const trimmedPhone = phoneNumber.trim();
  const isPhoneValid = SMS_PHONE_REGEX.test(trimmedPhone);
  const visibleLogs = showAllLogs ? smsLogs : smsLogs.slice(0, 5);
  const tomorrowItems = dueIn24hItems.filter((item) => item.daysRemaining === 1);
  const todayItems = dueIn24hItems.filter((item) => item.daysRemaining === 0);

  return (
    <section
      id="sms-reminders"
      className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <MessageSquareText className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold text-slate-900">
                SMS রিমাইন্ডার সিস্টেম (২৪ ঘণ্টা পূর্বে সতর্কতা)
              </h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800">
                সিমুলেটেড SMS
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              কোনো পশুর টিকার নির্ধারিত তারিখের ঠিক ২৪ ঘণ্টা (১ দিন) আগে খামারির মোবাইলে স্বয়ংক্রিয়
              সিমুলেটেড SMS সতর্কতা পাঠানো হয় এবং লগ সংরক্ষিত থাকে
              {ownerId ? ' (Firestore-এ সেভ হচ্ছে)' : ' (ব্রাউজার লোকাল স্টোরেজে সেভ হচ্ছে)'}।
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none self-start px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggleEnabled(e.target.checked)}
            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
          />
          <span className="text-xs font-semibold text-slate-800">
            {enabled ? 'স্বয়ংক্রিয় ২৪ ঘণ্টা SMS চালু' : 'স্বয়ংক্রিয় SMS বন্ধ'}
          </span>
        </label>
      </div>

      {/* Simulation Notice + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end bg-slate-50/80 rounded-xl border border-slate-200/80 p-4">
        <div className="lg:col-span-5">
          <label
            htmlFor="farmer-sms-phone"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            খামারির মোবাইল নম্বর (সিমুলেটেড প্রাপক)
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="farmer-sms-phone"
              type="tel"
              placeholder="01711-000000"
              value={phoneNumber}
              onChange={(e) => onPhoneNumberChange(e.target.value)}
              maxLength={25}
              className={`w-full pl-9 pr-3 py-2 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 ${
                isPhoneValid || trimmedPhone === ''
                  ? 'border-slate-300 focus:ring-sky-500'
                  : 'border-rose-400 focus:ring-rose-400'
              }`}
            />
          </div>
          {!isPhoneValid && (
            <p className="text-[11px] text-rose-600 mt-1">
              সঠিক মোবাইল নম্বর দিন (৬–২৫ অক্ষর, শুধু সংখ্যা, +, -, স্পেস)।
            </p>
          )}
        </div>

        <div className="lg:col-span-7 flex flex-wrap items-center gap-2 lg:justify-end">
          <button
            type="button"
            disabled={!isPhoneValid || sendingId !== null}
            onClick={onRun24hCheck}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${sendingId === 'batch' ? 'animate-spin' : ''}`} />
            ২৪ ঘণ্টার চেক চালান ({tomorrowItems.length})
          </button>
          <button
            type="button"
            disabled={!isPhoneValid || sendingId !== null}
            onClick={onSendDemoAlert}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            ডেমো SMS পাঠান
          </button>
        </div>
      </div>

      {/* Honest Simulation Disclaimer */}
      <div className="flex items-start gap-2 text-[11px] text-slate-600 px-1">
        <ShieldAlert className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <p>
          এটি একটি সিমুলেটেড সতর্কতা সিস্টেম — এখানে কোনো আসল টেলিকম SMS পাঠানো হয় না এবং কোনো API
          কী বা চার্জ প্রযোজ্য নয়। প্রিভিউ ও ডেলিভারি লগে প্রতিটি সতর্কতা সংরক্ষিত থাকে।
        </p>
      </div>

      {statusMessage && (
        <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs font-medium text-sky-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Simulated Phone SMS Preview Banner */}
      {activePreview && (
        <div className="rounded-2xl bg-slate-900 text-white p-4 sm:p-5 relative overflow-hidden">
          <button
            type="button"
            onClick={onDismissPreview}
            aria-label="SMS প্রিভিউ বন্ধ করুন"
            className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 text-[11px] text-sky-300 font-semibold mb-2">
            <Smartphone className="w-4 h-4" />
            <span>e-KHAMARI Alert • সিমুলেটেড SMS প্রিভিউ</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px]">
              সিমুলেটেড ডেলিভারড
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mb-2">
            প্রাপক: <strong className="text-white">{activePreview.phoneNumber}</strong> • সময়:{' '}
            {formatSentTime(activePreview.sentAt)}
          </p>
          <div className="bg-slate-800 border border-slate-700 rounded-2xl rounded-tl-xs px-4 py-3 text-sm leading-relaxed text-slate-100 max-w-2xl">
            {activePreview.message}
          </div>
        </div>
      )}

      {/* 24-Hour & Today Queue */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-600" />
            আগামী ২৪ ঘণ্টার টিকা সতর্কতা তালিকা ({dueIn24hItems.length}টি)
          </h3>
          <span className="text-[11px] text-slate-500">
            আগামীকাল: {tomorrowItems.length}টি • আজ: {todayItems.length}টি
          </span>
        </div>

        {dueIn24hItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-500 text-center">
            আগামী ২৪ ঘণ্টার মধ্যে কোনো টিকার নির্ধারিত তারিখ নেই। যেকোনো শিডিউলে গিয়ে &ldquo;টেস্ট
            SMS&rdquo; বা উপরের &ldquo;ডেমো SMS পাঠান&rdquo; বাটন দিয়ে যাচাই করতে পারেন।
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {dueIn24hItems.map(({ record, cattle, daysRemaining }) => {
              const dedupeKey = `${record.id}__${record.nextDueDate ?? ''}`;
              const alreadySent = sentKeySet.has(dedupeKey);
              const isTomorrow = daysRemaining === 1;
              return (
                <div
                  key={record.id}
                  className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-800">
                        {cattle?.tagNumber ?? 'পশু'}
                        {cattle?.name ? ` (${cattle.name})` : ''}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isTomorrow
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isTomorrow ? '২৪ ঘণ্টা বাকি (আগামীকাল)' : 'আজই নির্ধারিত'}
                      </span>
                      {alreadySent && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                          SMS পাঠানো হয়েছে
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-900 truncate">{record.title}</p>
                    <p className="text-[11px] text-slate-600">
                      নির্ধারিত তারিখ: <strong>{record.nextDueDate}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!isPhoneValid || sendingId !== null}
                    onClick={() => onSendTestForRecord(record, cattle)}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600 text-white text-[11px] font-semibold hover:bg-sky-700 disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-3 h-3" />
                    {alreadySent ? 'পুনরায় পাঠান' : 'SMS পাঠান'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Simulated SMS Delivery Log */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">
            পাঠানো SMS ডেলিভারি লগ ({smsLogs.length}টি)
          </h3>
          {smsLogs.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllLogs((prev) => !prev)}
              className="text-xs font-semibold text-sky-700 hover:text-sky-800"
            >
              {showAllLogs ? 'সংক্ষেপে দেখুন' : `সব দেখুন (${smsLogs.length})`}
            </button>
          )}
        </div>

        {smsLogs.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs text-slate-500 text-center">
            এখনো কোনো সিমুলেটেড SMS পাঠানো হয়নি।
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
            {visibleLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 bg-white hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                      {log.cattleTag}
                      {log.cattleName ? ` • ${log.cattleName}` : ''}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        log.trigger === 'auto_24h'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {log.trigger === 'auto_24h' ? 'স্বয়ংক্রিয় ২৪ ঘণ্টা' : 'টেস্ট SMS'}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                      সিমুলেটেড ডেলিভারড
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900">
                    {log.vaccineTitle} • নির্ধারিত তারিখ: {log.dueDate}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectPreview(log)}
                    className="text-left text-xs text-slate-600 hover:text-slate-900 line-clamp-2"
                    title="পুরো SMS প্রিভিউ দেখতে ক্লিক করুন"
                  >
                    {log.message}
                  </button>
                  <p className="text-[11px] text-slate-500">
                    প্রাপক: <strong>{log.phoneNumber}</strong> • {formatSentTime(log.sentAt)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectPreview(log)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    প্রিভিউ
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteLog(log.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="লগ মুছে ফেলুন"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
