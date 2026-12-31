'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  AlertTriangle,
  Bug,
  CheckCircle2,
  Lightbulb,
  MessageSquareHeart,
  MessageSquarePlus,
  Send,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import {
  createUserFeedback,
  listUserFeedbacks,
  removeUserFeedback,
  type FeedbackCategory,
  type UserFeedback,
} from '@/lib/firestore-service';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBn(val: number | string): string {
  return String(val).replace(/\d/g, (ch) => BN_DIGITS[Number(ch)] ?? ch);
}

const RATING_LABELS: Record<number, string> = {
  1: 'উন্নতি প্রয়োজন',
  2: 'মোটামুটি',
  3: 'ভালো',
  4: 'খুব ভালো',
  5: 'অসাধারণ!',
};

const CATEGORY_OPTIONS: Array<{
  value: FeedbackCategory;
  label: string;
  desc: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: 'appreciation',
    label: 'ভালো দিক / প্রশংসা',
    desc: 'কোন ফিচারটি আপনার উপকারে এসেছে',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    icon: ThumbsUp,
  },
  {
    value: 'issue',
    label: 'সমস্যা / বাগ রিপোর্ট',
    desc: 'কোনো অসুবিধা বা ত্রুটি জানালে সমাধান করব',
    badgeClass: 'bg-rose-100 text-rose-800',
    icon: Bug,
  },
  {
    value: 'feature_request',
    label: 'নতুন ফিচারের পরামর্শ',
    desc: 'খামারের জন্য আর কী ফিচার যোগ করলে ভালো হয়',
    badgeClass: 'bg-sky-100 text-sky-800',
    icon: Lightbulb,
  },
  {
    value: 'upgrade',
    label: 'উন্নয়ন ও আপগ্রেড মতামত',
    desc: 'বর্তমান অ্যাপটি কীভাবে আরও সহজ ও উন্নত করা যায়',
    badgeClass: 'bg-amber-100 text-amber-800',
    icon: Sparkles,
  },
];

const CATEGORY_MAP = Object.fromEntries(
  CATEGORY_OPTIONS.map((item) => [item.value, item])
) as Record<FeedbackCategory, (typeof CATEGORY_OPTIONS)[number]>;

function formatDateBn(iso: string): string {
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

interface FeedbackFormProps {
  compact?: boolean;
  onSubmitted?: (created: UserFeedback) => void;
}

export function FarmerFeedbackPanel({ compact = false, onSubmitted }: FeedbackFormProps) {
  const pathname = usePathname();
  const { user, profile } = useAuth();
  const ownerId = user?.uid ?? null;

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [category, setCategory] = useState<FeedbackCategory>('upgrade');
  const [message, setMessage] = useState('');
  const [userName, setUserName] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [history, setHistory] = useState<UserFeedback[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.name || user?.displayName) {
      setUserName((prev) => prev || profile?.name || user?.displayName || '');
    }
    if (profile?.phone || user?.email) {
      setContact((prev) => prev || profile?.phone || user?.email || '');
    }
  }, [profile, user]);

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    listUserFeedbacks(ownerId)
      .then((items) => {
        if (!active) return;
        setHistory(items);
      })
      .catch(() => {
        // Keep history silent on initial load error
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, [ownerId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = message.trim();
    if (trimmed.length < 5) {
      setError('অনুগ্রহ করে অন্তত ৫ অক্ষরের একটি স্পষ্ট মতামত বা পরামর্শ লিখুন।');
      return;
    }

    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const created = await createUserFeedback(
        ownerId,
        {
          ownerId: ownerId ?? 'local',
          userName: userName.trim() || undefined,
          contact: contact.trim() || undefined,
          rating,
          category,
          message: trimmed,
          pagePath: pathname || '/dashboard',
          status: 'submitted',
          createdAt: new Date().toISOString(),
        },
        history
      );
      setHistory((prev) => [created, ...prev]);
      setMessage('');
      setRating(5);
      setSuccess(
        'আপনার মূল্যবান মতামত সফলভাবে গ্রহণ করা হয়েছে। অ্যাপটি আরও উন্নত করতে আপনার পরামর্শ আমাদের সাহায্য করবে।'
      );
      onSubmitted?.(created);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'মতামত সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await removeUserFeedback(ownerId, id, history);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
    } catch {
      setError('মতামত মুছে ফেলতে সমস্যা হয়েছে।');
    }
  }

  const displayRating = hoverRating ?? rating;

  return (
    <section
      className={`bg-white rounded-2xl border border-slate-200 ${
        compact ? 'p-4 sm:p-5 space-y-4' : 'p-5 sm:p-6 space-y-5'
      }`}
    >
      {/* Header */}
      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <MessageSquareHeart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                খামারির রিভিউ, সমস্যা ও উন্নয়ন পরামর্শ
              </h2>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                e-KHAMARI অ্যাপের ভালো দিক, কোনো সমস্যা, নতুন ফিচার বা আপগ্রেড করার পরামর্শ সরাসরি আমাদের জানান
                {ownerId ? ' (Firestore-এ সেভ হচ্ছে)' : ' (লোকাল সেভ মোড)'}।
              </p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="বন্ধ করুন"
            className="p-0.5 rounded hover:bg-rose-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {success && (
        <div className="px-3.5 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Star Rating */}
        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <p className="text-xs font-bold text-slate-800">অ্যাপটি ব্যবহারে আপনার অভিজ্ঞতা</p>
            <p className="text-[11px] text-slate-500">রেটিং নির্বাচন করুন (১ থেকে ৫ স্টার)</p>
          </div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= displayRating;
              return (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(null)}
                  onClick={() => setRating(star)}
                  aria-label={`${star} স্টার`}
                  className="p-1 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 transition-colors ${
                      active ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              );
            })}
            <span className="ml-2 text-xs font-bold text-slate-700 min-w-[82px]">
              {toBn(displayRating)}/৫ • {RATING_LABELS[displayRating]}
            </span>
          </div>
        </div>

        {/* Category Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {CATEGORY_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = category === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setCategory(opt.value)}
                className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                  selected
                    ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    selected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900">{opt.label}</p>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{opt.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Message */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            আপনার বিস্তারিত মতামত, সমস্যা বা উন্নয়ন পরামর্শ *
          </label>
          <textarea
            required
            rows={compact ? 3 : 4}
            maxLength={1200}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="যেমন: কোন ফিচারটি ভালো লেগেছে, কোথায় সমস্যা হচ্ছে, অথবা খামার পরিচালনায় আর কী সুবিধা যোগ করলে আপনার উপকার হবে..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
          />
          <p className="text-[11px] text-slate-400 text-right mt-1">
            {toBn(message.length)} / {toBn(1200)}
          </p>
        </div>

        {/* Optional Identity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              আপনার নাম (ঐচ্ছিক)
            </label>
            <input
              type="text"
              maxLength={100}
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="খামারি বা খামারের নাম"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              মোবাইল / ইমেইল (ঐচ্ছিক)
            </label>
            <input
              type="text"
              maxLength={80}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="প্রয়োজনে যোগাযোগের জন্য"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'পাঠানো হচ্ছে...' : 'মতামত পাঠান'}
          </button>
        </div>
      </form>

      {/* Submitted Feedback History */}
      {!loadingHistory && history.length > 0 && (
        <div className="pt-4 border-t border-slate-200 space-y-2.5">
          <h3 className="text-xs font-bold text-slate-700">
            আপনার পাঠানো সাম্প্রতিক মতামত ({toBn(history.length)}টি)
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {history.slice(0, compact ? 3 : 10).map((item) => {
              const meta = CATEGORY_MAP[item.category];
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex items-start justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {toBn(item.rating)}/৫
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {formatDateBn(item.createdAt)}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                        পর্যালোচনাধীন
                      </span>
                    </div>
                    <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {item.message}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          className="px-2 py-1 rounded-md bg-rose-600 text-white text-[10px] font-bold hover:bg-rose-700 cursor-pointer"
                        >
                          মুছুন
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-1 rounded-md bg-slate-200 text-slate-700 text-[10px] font-semibold cursor-pointer"
                        >
                          না
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        title="মুছে ফেলুন"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

interface FarmerFeedbackButtonProps {
  variant?: 'sidebar' | 'icon';
}

export function FarmerFeedbackButton({ variant = 'sidebar' }: FarmerFeedbackButtonProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      {variant === 'icon' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="মতামত ও রিভিউ"
          aria-label="মতামত ও রিভিউ"
          className="p-2 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer"
        >
          <MessageSquarePlus className="w-4 h-4" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer"
        >
          <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
          <span>রিভিউ ও পরামর্শ দিন</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="farmer-feedback-modal-title"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 px-5 py-4 bg-emerald-600 text-white rounded-t-2xl">
              <div className="flex items-center gap-2.5">
                <MessageSquareHeart className="w-5 h-5 shrink-0" />
                <div>
                  <h2 id="farmer-feedback-modal-title" className="text-base font-bold">
                    আপনার মতামত ও রিভিউ
                  </h2>
                  <p className="text-xs text-emerald-100 mt-0.5">
                    ভালো-মন্দ, সমস্যা বা অ্যাপ আপগ্রেডের যেকোনো পরামর্শ জানান
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="বন্ধ করুন"
                className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-emerald-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <FarmerFeedbackPanel compact />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
