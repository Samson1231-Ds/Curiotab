const DB_NAME = 'curiotab_previews';
const STORE_NAME = 'thumbnails';
const DB_VERSION = 1;
const MAX_CACHE_ENTRIES = 60;
const PREVIEW_EVENT = 'curiotab-preview-updated';

const memoryCache = new Map<string, string>();

function setCached(slug: string, dataUrl: string | null) {
  if (dataUrl === null) {
    memoryCache.delete(slug);
    return;
  }
  if (memoryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(slug, dataUrl);
}

function notifyPreviewChange(slug: string) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PREVIEW_EVENT, { detail: { slug } }));
  }
}

export function subscribePreviewChanges(
  slug: string,
  callback: () => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const detail = (e as CustomEvent<{ slug?: string }>).detail;
    if (!detail?.slug || detail.slug === slug) {
      callback();
    }
  };
  window.addEventListener(PREVIEW_EVENT, handler);
  return () => window.removeEventListener(PREVIEW_EVENT, handler);
}

function openPreviewDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadSitePreview(slug: string): Promise<string | null> {
  const cached = memoryCache.get(slug);
  if (cached) return cached;

  const db = await openPreviewDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(slug);
      req.onsuccess = () => {
        const result = typeof req.result === 'string' ? req.result : null;
        if (result) setCached(slug, result);
        resolve(result);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveSitePreview(slug: string, dataUrl: string): Promise<boolean> {
  setCached(slug, dataUrl);
  const db = await openPreviewDb();
  if (!db) {
    notifyPreviewChange(slug);
    return true;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(dataUrl, slug);
      req.onsuccess = () => {
        notifyPreviewChange(slug);
        resolve(true);
      };
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function deleteSitePreview(slug: string): Promise<void> {
  setCached(slug, null);
  const db = await openPreviewDb();
  if (!db) {
    notifyPreviewChange(slug);
    return;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(slug);
      req.onsuccess = () => {
        notifyPreviewChange(slug);
        resolve();
      };
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function encodeCanvasCompressed(
  canvas: HTMLCanvasElement,
  quality = 0.78,
): string {
  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressBlobToThumbnail(
  blob: Blob,
  maxWidth = 640,
  maxHeight = 400,
): Promise<string> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image'));
      el.src = objectUrl;
    });

    const ratio = Math.min(maxWidth / img.naturalWidth, maxHeight / img.naturalHeight, 1);
    const width = Math.max(1, Math.round(img.naturalWidth * ratio));
    const height = Math.max(1, Math.round(img.naturalHeight * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    return encodeCanvasCompressed(canvas, 0.78);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function captureOpenTabThumbnail(
  maxWidth = 640,
  maxHeight = 400,
): Promise<string> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getDisplayMedia !== 'function'
  ) {
    throw new Error('Tab capture is unavailable in this browser context. Paste or upload an image instead.');
  }

  const stream = await navigator.mediaDevices.getDisplayMedia({
    video: { displaySurface: 'browser' } as MediaTrackConstraints,
    audio: false,
  });

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => {
        video.play().then(() => resolve()).catch(reject);
      };
      video.onerror = () => reject(new Error('Could not read captured tab frame'));
    });

    // Wait one animation frame so pixels are painted
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

    const srcW = video.videoWidth || maxWidth;
    const srcH = video.videoHeight || maxHeight;
    const ratio = Math.min(maxWidth / srcW, maxHeight / srcH, 1);
    const width = Math.max(1, Math.round(srcW * ratio));
    const height = Math.max(1, Math.round(srcH * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(video, 0, 0, width, height);

    return encodeCanvasCompressed(canvas, 0.76);
  } finally {
    for (const track of stream.getTracks()) {
      track.stop();
    }
    video.srcObject = null;
  }
}
