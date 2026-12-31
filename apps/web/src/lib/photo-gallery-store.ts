import {
  deleteObject,
  getDownloadURL,
  ref as storageRef,
  uploadBytes,
} from 'firebase/storage';
import { firebaseStorageBucket, getFirebaseStorage } from './firebase';

export const MAX_PHOTOS_PER_CATTLE = 10;
export const MAX_RAW_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB pre-compression
export const MAX_PHOTO_DIMENSION = 1280;
export const JPEG_QUALITY = 0.82;
export const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const IDB_NAME = 'ekhamari_cattle_photos_v1';
const IDB_STORE = 'photos';
const IDB_VERSION = 1;
const STORAGE_UPLOAD_TIMEOUT_MS = 8000;

export interface LocalPhotoRecord {
  id: string;
  cattleId: string;
  name: string;
  sizeBytes: number;
  order: number;
  createdAt: string;
  blob: Blob;
}

export interface DraftPhotoItem {
  id: string;
  previewUrl: string;
  source: 'file' | 'url';
  file?: File;
  compressedBlob?: Blob;
  remoteUrl?: string;
  name: string;
  sizeBytes?: number;
}

export interface GalleryPhotoView {
  id: string;
  src: string;
  source: 'cloud' | 'local';
  rawUrl?: string;
  name?: string;
  sizeBytes?: number;
  createdAt?: string;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isValidRemoteImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type) && !file.type.startsWith('image/')) {
    return `"${file.name}" একটি বৈধ ছবির ফাইল নয় (JPG, PNG, WebP সমর্থিত)।`;
  }
  if (file.size > MAX_RAW_PHOTO_BYTES) {
    return `"${file.name}" ফাইলটি অনেক বড় (সর্বোচ্চ ১০ MB)।`;
  }
  return null;
}

export async function compressImageFile(file: File): Promise<Blob> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  // Keep GIFs untouched so animation is preserved if small enough
  if (file.type === 'image/gif' && file.size <= 1.5 * 1024 * 1024) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('ছবিটি পড়া যায়নি।'));
      image.src = objectUrl;
    });

    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;
    if (!naturalWidth || !naturalHeight) return file;

    let targetWidth = naturalWidth;
    let targetHeight = naturalHeight;
    if (naturalWidth > MAX_PHOTO_DIMENSION || naturalHeight > MAX_PHOTO_DIMENSION) {
      if (naturalWidth >= naturalHeight) {
        targetWidth = MAX_PHOTO_DIMENSION;
        targetHeight = Math.max(1, Math.round((naturalHeight / naturalWidth) * MAX_PHOTO_DIMENSION));
      } else {
        targetHeight = MAX_PHOTO_DIMENSION;
        targetWidth = Math.max(1, Math.round((naturalWidth / naturalHeight) * MAX_PHOTO_DIMENSION));
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    // Fill white background so transparent PNGs convert cleanly to JPEG
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), 'image/jpeg', JPEG_QUALITY)
    );
    return blob && blob.size > 0 ? blob : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

// ---------------- IndexedDB Local Photo Blob Store ----------------

function openPhotoDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          const store = db.createObjectStore(IDB_STORE, { keyPath: 'id' });
          store.createIndex('cattleId', 'cattleId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveLocalPhotoRecord(params: {
  cattleId: string;
  name: string;
  blob: Blob;
  order: number;
}): Promise<LocalPhotoRecord | null> {
  const db = await openPhotoDb();
  if (!db) return null;

  const record: LocalPhotoRecord = {
    id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    cattleId: params.cattleId,
    name: params.name.slice(0, 120),
    sizeBytes: params.blob.size,
    order: params.order,
    createdAt: new Date().toISOString(),
    blob: params.blob,
  };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function listAllLocalPhotos(): Promise<LocalPhotoRecord[]> {
  const db = await openPhotoDb();
  if (!db) return [];

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).getAll();
      req.onsuccess = () => {
        const records = (req.result as LocalPhotoRecord[]) || [];
        records.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt));
        resolve(records);
      };
      req.onerror = () => resolve([]);
    } catch {
      resolve([]);
    }
  });
}

export async function deleteLocalPhotoRecord(photoId: string): Promise<void> {
  const db = await openPhotoDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(photoId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteLocalPhotosForCattle(cattleId: string): Promise<void> {
  const db = await openPhotoDb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const index = store.index('cattleId');
      const req = index.getAllKeys(IDBKeyRange.only(cattleId));
      req.onsuccess = () => {
        const keys = (req.result as IDBValidKey[]) || [];
        for (const key of keys) {
          store.delete(key);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function setLocalPhotoCoverOrder(
  cattleId: string,
  coverPhotoId: string
): Promise<LocalPhotoRecord[]> {
  const db = await openPhotoDb();
  if (!db) return [];

  const all = await listAllLocalPhotos();
  const mine = all.filter((item) => item.cattleId === cattleId);
  const reordered = [
    ...mine.filter((item) => item.id === coverPhotoId),
    ...mine.filter((item) => item.id !== coverPhotoId),
  ].map((item, idx) => ({ ...item, order: idx }));

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      for (const item of reordered) {
        store.put(item);
      }
      tx.oncomplete = () => resolve(reordered);
      tx.onerror = () => resolve(mine);
    } catch {
      resolve(mine);
    }
  });
}

// ---------------- Firebase Storage Upload (with Graceful Local Fallback) ----------------

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error('Storage upload timed out'));
    }, timeoutMs);
    promise
      .then((value) => {
        window.clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        window.clearTimeout(timer);
        reject(error);
      });
  });
}

export async function uploadCattlePhotoWithFallback(params: {
  ownerId: string | null;
  cattleId: string;
  blob: Blob;
  fileName: string;
  order: number;
}): Promise<{ cloudUrl?: string; localRecord?: LocalPhotoRecord; usedFallback: boolean }> {
  const storage = getFirebaseStorage();
  if (params.ownerId && storage) {
    try {
      const safeName = params.fileName
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, '-')
        .slice(0, 60);
      const uniqueKey = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${safeName || 'photo.jpg'}`;
      const fileRef = storageRef(storage, `cattle/${params.ownerId}/${params.cattleId}/${uniqueKey}`);
      const contentType = params.blob.type || 'image/jpeg';
      await withTimeout(
        uploadBytes(fileRef, params.blob, { contentType }),
        STORAGE_UPLOAD_TIMEOUT_MS
      );
      const downloadUrl = await withTimeout(getDownloadURL(fileRef), STORAGE_UPLOAD_TIMEOUT_MS);
      if (isValidRemoteImageUrl(downloadUrl)) {
        return { cloudUrl: downloadUrl, usedFallback: false };
      }
    } catch {
      // Gracefully fall back to IndexedDB so upload always works immediately
    }
  }

  const localRecord = await saveLocalPhotoRecord({
    cattleId: params.cattleId,
    name: params.fileName,
    blob: params.blob,
    order: params.order,
  });
  return {
    localRecord: localRecord ?? undefined,
    usedFallback: Boolean(params.ownerId),
  };
}

export async function deleteCloudPhotoIfOwned(url: string): Promise<void> {
  const storage = getFirebaseStorage();
  if (!storage || !firebaseStorageBucket) return;
  if (!url.includes(firebaseStorageBucket)) return;
  try {
    const fileRef = storageRef(storage, url);
    await deleteObject(fileRef);
  } catch {
    // Ignore storage deletion errors for missing or permission-restricted objects
  }
}
