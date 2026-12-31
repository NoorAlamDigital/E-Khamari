'use client';

import { useEffect, useRef, useState } from 'react';
import type { CattleProfile } from '@ekhamari/shared';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Link2,
  Loader2,
  Star,
  Trash2,
  UploadCloud,
  X,
  HardDrive,
  Cloud,
} from 'lucide-react';
import {
  compressImageFile,
  formatBytes,
  isValidRemoteImageUrl,
  MAX_PHOTOS_PER_CATTLE,
  validateImageFile,
  type DraftPhotoItem,
  type GalleryPhotoView,
} from '@/lib/photo-gallery-store';

interface CattlePhotoUploaderProps {
  photos: DraftPhotoItem[];
  onChange: (next: DraftPhotoItem[]) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function CattlePhotoUploader({
  photos,
  onChange,
  disabled = false,
  compact = false,
}: CattlePhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [showUrlBox, setShowUrlBox] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const remainingSlots = Math.max(0, MAX_PHOTOS_PER_CATTLE - photos.length);

  async function handleFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setErrorMsg('');
    if (remainingSlots <= 0) {
      setErrorMsg(`প্রতিটি পশুর জন্য সর্বোচ্চ ${MAX_PHOTOS_PER_CATTLE}টি ছবি যুক্ত করা যাবে।`);
      return;
    }

    const errors: string[] = [];
    const allowed = incoming.slice(0, remainingSlots);
    if (incoming.length > remainingSlots) {
      errors.push(
        `সর্বোচ্চ ${MAX_PHOTOS_PER_CATTLE}টি ছবির সীমার কারণে শুধুমাত্র প্রথম ${remainingSlots}টি ছবি নেওয়া হয়েছে।`
      );
    }

    setProcessing(true);
    try {
      const additions: DraftPhotoItem[] = [];
      for (const file of allowed) {
        const validationError = validateImageFile(file);
        if (validationError) {
          errors.push(validationError);
          continue;
        }
        const compressed = await compressImageFile(file);
        const previewUrl = URL.createObjectURL(compressed);
        additions.push({
          id: `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          previewUrl,
          source: 'file',
          file,
          compressedBlob: compressed,
          name: file.name,
          sizeBytes: compressed.size,
        });
      }

      if (additions.length > 0) {
        onChange([...photos, ...additions]);
      }
      if (errors.length > 0) {
        setErrorMsg(errors.join(' '));
      }
    } finally {
      setProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  function handleAddUrl() {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    setErrorMsg('');

    if (remainingSlots <= 0) {
      setErrorMsg(`প্রতিটি পশুর জন্য সর্বোচ্চ ${MAX_PHOTOS_PER_CATTLE}টি ছবি যুক্ত করা যাবে।`);
      return;
    }
    if (!isValidRemoteImageUrl(trimmed)) {
      setErrorMsg('অনুগ্রহ করে একটি বৈধ http:// বা https:// ছবির লিংক দিন (সর্বোচ্চ ১০০০ অক্ষর)।');
      return;
    }
    if (photos.some((p) => p.remoteUrl === trimmed)) {
      setErrorMsg('এই ছবির লিংকটি ইতোমধ্যেই যুক্ত করা হয়েছে।');
      return;
    }

    onChange([
      ...photos,
      {
        id: `url_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        previewUrl: trimmed,
        source: 'url',
        remoteUrl: trimmed,
        name: trimmed.split('/').pop()?.split('?')[0] || 'লিংক ছবি',
      },
    ]);
    setUrlInput('');
    setShowUrlBox(false);
  }

  function handleRemove(id: string) {
    const target = photos.find((p) => p.id === id);
    if (target && target.source === 'file') {
      URL.revokeObjectURL(target.previewUrl);
    }
    onChange(photos.filter((p) => p.id !== id));
    setErrorMsg('');
  }

  function handleSetCover(id: string) {
    const cover = photos.find((p) => p.id === id);
    if (!cover) return;
    onChange([cover, ...photos.filter((p) => p.id !== id)]);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Camera className="w-4 h-4 text-emerald-600" />
          পশুর ছবি গ্যালারি (একাধিক ছবি যোগ করুন)
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-medium">
            {photos.length}/{MAX_PHOTOS_PER_CATTLE} ছবি
          </span>
        </label>

        <button
          type="button"
          disabled={disabled || remainingSlots <= 0}
          onClick={() => setShowUrlBox((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 disabled:opacity-50 cursor-pointer"
        >
          <Link2 className="w-3.5 h-3.5" />
          {showUrlBox ? 'লিংক বক্স লুকান' : 'URL দিয়ে ছবি যোগ'}
        </button>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && remainingSlots > 0) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled && e.dataTransfer.files?.length) {
            void handleFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => {
          if (!disabled && !processing && remainingSlots > 0) {
            inputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled && !processing && remainingSlots > 0) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        aria-label="পশুর ছবি আপলোড করুন"
        className={`rounded-xl border-2 border-dashed transition-colors flex flex-col sm:flex-row items-center justify-center gap-2.5 text-center sm:text-left ${
          compact ? 'px-4 py-3' : 'px-4 py-4'
        } ${
          disabled || remainingSlots <= 0
            ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
            : dragging
            ? 'border-emerald-500 bg-emerald-50 text-emerald-800 cursor-pointer'
            : 'border-slate-300 bg-slate-50/70 hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-600 cursor-pointer'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          disabled={disabled || remainingSlots <= 0}
          onChange={(e) => {
            if (e.target.files?.length) {
              void handleFiles(e.target.files);
            }
          }}
          className="hidden"
        />
        <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
          {processing ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <UploadCloud className="w-5 h-5" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-slate-800">
            {processing
              ? 'ছবি অপটিমাইজ করা হচ্ছে...'
              : remainingSlots <= 0
              ? `সর্বোচ্চ ${MAX_PHOTOS_PER_CATTLE}টি ছবি যুক্ত করা হয়েছে`
              : 'একাধিক ছবি নির্বাচন করুন অথবা এখানে টেনে আনুন'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            JPG, PNG বা WebP (প্রতিটি সর্বোচ্চ ১০ MB • স্বয়ংক্রিয়ভাবে কমপ্রেস হয়ে সেভ হবে)
          </p>
        </div>
      </div>

      {/* Optional Remote Image URL Input */}
      {showUrlBox && (
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            placeholder="https://example.com/cow-photo.jpg"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          />
          <button
            type="button"
            disabled={!urlInput.trim() || disabled}
            onClick={handleAddUrl}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            লিংক যোগ করুন
          </button>
        </div>
      )}

      {errorMsg && (
        <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {errorMsg}
        </p>
      )}

      {/* Preview Thumbnail Grid */}
      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
          {photos.map((photo, index) => {
            const isCover = index === 0;
            return (
              <div
                key={photo.id}
                className={`group relative rounded-xl overflow-hidden border bg-slate-100 aspect-square ${
                  isCover ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'
                }`}
              >
                <img
                  src={photo.previewUrl}
                  alt={photo.name}
                  className="w-full h-full object-cover"
                />

                {/* Cover Badge */}
                {isCover && (
                  <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold shadow">
                    <Star className="w-2.5 h-2.5 fill-current" />
                    কভার
                  </span>
                )}

                {/* Remove Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(photo.id);
                  }}
                  title="ছবি সরান"
                  aria-label="ছবি সরান"
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-rose-600 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                {/* Bottom Overlay Info & Set Cover Action */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/80 via-slate-900/40 to-transparent p-1.5 flex items-end justify-between gap-1">
                  <span className="text-[10px] text-white/90 truncate">
                    {photo.sizeBytes ? formatBytes(photo.sizeBytes) : 'লিংক'}
                  </span>
                  {!isCover && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSetCover(photo.id);
                      }}
                      className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-white/90 text-slate-800 hover:bg-emerald-500 hover:text-white transition-colors shrink-0 cursor-pointer"
                    >
                      কভার করুন
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface CattlePhotoGalleryModalProps {
  cattle: CattleProfile;
  photos: GalleryPhotoView[];
  uploading: boolean;
  notice?: string;
  onClose: () => void;
  onAddDraftPhotos: (drafts: DraftPhotoItem[]) => Promise<void>;
  onSetCover: (photo: GalleryPhotoView) => Promise<void>;
  onDeletePhoto: (photo: GalleryPhotoView) => Promise<void>;
}

export function CattlePhotoGalleryModal({
  cattle,
  photos,
  uploading,
  notice,
  onClose,
  onAddDraftPhotos,
  onSetCover,
  onDeletePhoto,
}: CattlePhotoGalleryModalProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [pendingDrafts, setPendingDrafts] = useState<DraftPhotoItem[]>([]);
  const [showUploader, setShowUploader] = useState(photos.length === 0);
  const pendingDraftsRef = useRef<DraftPhotoItem[]>([]);
  pendingDraftsRef.current = pendingDrafts;

  useEffect(() => {
    if (activeIndex >= photos.length && photos.length > 0) {
      setActiveIndex(photos.length - 1);
    }
    if (photos.length === 0) {
      setActiveIndex(0);
      setShowUploader(true);
    }
  }, [photos.length, activeIndex]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setActiveIndex((prev) => (prev + 1) % photos.length);
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, photos.length]);

  useEffect(() => {
    return () => {
      for (const item of pendingDraftsRef.current) {
        if (item.source === 'file') {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    };
  }, []);

  const activePhoto = photos[activeIndex] ?? null;
  const remainingSlots = Math.max(0, MAX_PHOTOS_PER_CATTLE - photos.length);

  async function handleUploadPending() {
    if (pendingDrafts.length === 0) return;
    const toUpload = pendingDrafts.slice(0, remainingSlots);
    await onAddDraftPhotos(toUpload);
    for (const item of pendingDrafts) {
      if (item.source === 'file') {
        URL.revokeObjectURL(item.previewUrl);
      }
    }
    setPendingDrafts([]);
    setShowUploader(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cattle-gallery-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-3xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="cattle-gallery-modal-title"
              className="text-base font-bold text-slate-900 flex items-center gap-2 truncate"
            >
              <Camera className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {cattle.name ? `${cattle.name} (${cattle.tagNumber})` : cattle.tagNumber} — ছবি গ্যালারি
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              মোট {photos.length}/{MAX_PHOTOS_PER_CATTLE}টি ছবি সংরক্ষিত
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {remainingSlots > 0 && (
              <button
                type="button"
                onClick={() => setShowUploader((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {showUploader ? 'আপলোডার বন্ধ করুন' : 'নতুন ছবি যোগ'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="গ্যালারি বন্ধ করুন"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {notice && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
              {notice}
            </div>
          )}

          {/* Active Photo Viewer */}
          {activePhoto ? (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-[16/10] flex items-center justify-center">
                <img
                  src={activePhoto.src}
                  alt={activePhoto.name || cattle.tagNumber}
                  className="w-full h-full object-contain"
                />

                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((prev) => (prev - 1 + photos.length) % photos.length)
                      }
                      aria-label="আগের ছবি"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/70 text-white flex items-center justify-center hover:bg-slate-900 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveIndex((prev) => (prev + 1) % photos.length)}
                      aria-label="পরের ছবি"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/70 text-white flex items-center justify-center hover:bg-slate-900 transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  {activeIndex === 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow">
                      <Star className="w-3 h-3 fill-current" />
                      কভার ছবি
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-900/75 text-white text-[11px] font-medium">
                    {activePhoto.source === 'cloud' ? (
                      <>
                        <Cloud className="w-3 h-3 text-sky-300" />
                        ক্লাউড
                      </>
                    ) : (
                      <>
                        <HardDrive className="w-3 h-3 text-amber-300" />
                        ব্রাউজার
                      </>
                    )}
                  </span>
                </div>

                <span className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-slate-900/75 text-white text-[11px] font-mono">
                  {activeIndex + 1} / {photos.length}
                </span>
              </div>

              {/* Active Photo Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="text-slate-500 truncate min-w-0">
                  {activePhoto.name ? <span className="font-medium text-slate-700">{activePhoto.name}</span> : null}
                  {activePhoto.sizeBytes ? ` • ${formatBytes(activePhoto.sizeBytes)}` : ''}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {activeIndex !== 0 && (
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => {
                        void onSetCover(activePhoto).then(() => setActiveIndex(0));
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 font-semibold hover:bg-emerald-100 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" />
                      কভার ছবি করুন
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => void onDeletePhoto(activePhoto)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 font-semibold hover:bg-rose-100 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    ছবি মুছুন
                  </button>
                </div>
              </div>

              {/* Thumbnail Strip */}
              {photos.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {photos.map((photo, idx) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        idx === activeIndex
                          ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={photo.src}
                        alt={photo.name || `ছবি ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <Camera className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                এই পশুর এখনো কোনো ছবি যুক্ত করা হয়নি
              </p>
              <p className="text-xs text-slate-500 mt-1">
                নিচের আপলোডার দিয়ে একসাথে একাধিক ছবি যোগ করুন।
              </p>
            </div>
          )}

          {/* Add More Photos Inside Modal */}
          {showUploader && remainingSlots > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <CattlePhotoUploader
                photos={pendingDrafts}
                onChange={setPendingDrafts}
                disabled={uploading}
                compact
              />
              {pendingDrafts.length > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={handleUploadPending}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        আপলোড হচ্ছে...
                      </>
                    ) : (
                      <>
                        <UploadCloud className="w-4 h-4" />
                        {pendingDrafts.length}টি ছবি সংরক্ষণ করুন
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
