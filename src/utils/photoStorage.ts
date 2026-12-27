import { WEDDING_DATA } from '../data/weddingData';

export type PhotoEditorTab =
  | 'cover'
  | 'gallery'
  | 'profile'
  | 'interview'
  | 'divider';

export interface GalleryPhotoItem {
  id: string;
  src: string;
  caption?: string;
}

export interface EditableProfileText {
  birth: string;
  tags: string[];
  tagline: string;
}

export interface EditableInterviewItem {
  id: string;
  question: string;
  answer: string[];
}

export interface EditableInterviewData {
  title: string;
  description: string;
  list: EditableInterviewItem[];
}

export interface CustomPhotosState {
  cover: string;
  coverPositionY: number; // 0 to 100
  middle: string;
  ending: string;
  groomProfile: string;
  brideProfile: string;
  groomText: EditableProfileText;
  brideText: EditableProfileText;
  interview: EditableInterviewData;
  gallery: GalleryPhotoItem[];
}

export const DEFAULT_PHOTOS_STATE: CustomPhotosState = {
  cover: WEDDING_DATA.defaultPhotos.cover,
  coverPositionY: 50,
  middle: WEDDING_DATA.defaultPhotos.middle,
  ending: WEDDING_DATA.defaultPhotos.ending,
  groomProfile: WEDDING_DATA.defaultPhotos.groomProfile,
  brideProfile: WEDDING_DATA.defaultPhotos.brideProfile,
  groomText: {
    birth: `${WEDDING_DATA.couple.groom.birth}생`,
    tags: [WEDDING_DATA.couple.groom.mbti, WEDDING_DATA.couple.groom.job],
    tagline: WEDDING_DATA.couple.groom.tagline,
  },
  brideText: {
    birth: `${WEDDING_DATA.couple.bride.birth}생`,
    tags: [WEDDING_DATA.couple.bride.mbti, WEDDING_DATA.couple.bride.job],
    tagline: WEDDING_DATA.couple.bride.tagline,
  },
  interview: {
    title: WEDDING_DATA.interview.title,
    description: WEDDING_DATA.interview.description,
    list: WEDDING_DATA.interview.list.map((item) => ({
      id: item.id,
      question: item.question,
      answer: [...item.answer],
    })),
  },
  gallery: WEDDING_DATA.defaultPhotos.gallery,
};

function mergeProfileText(
  fallback: EditableProfileText,
  incoming?: Partial<EditableProfileText> | null
): EditableProfileText {
  if (!incoming || typeof incoming !== 'object') {
    return {
      birth: fallback.birth,
      tags: [...fallback.tags],
      tagline: fallback.tagline,
    };
  }
  return {
    birth: typeof incoming.birth === 'string' ? incoming.birth : fallback.birth,
    tags: Array.isArray(incoming.tags)
      ? incoming.tags
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.replace(/^#+/, '').trim())
          .filter(Boolean)
      : [...fallback.tags],
    tagline:
      typeof incoming.tagline === 'string' ? incoming.tagline : fallback.tagline,
  };
}

function mergeInterviewData(
  fallback: EditableInterviewData,
  incoming?: Partial<EditableInterviewData> | null
): EditableInterviewData {
  if (!incoming || typeof incoming !== 'object') {
    return {
      title: fallback.title,
      description: fallback.description,
      list: fallback.list.map((item) => ({
        id: item.id,
        question: item.question,
        answer: [...item.answer],
      })),
    };
  }
  const normalizedList = Array.isArray(incoming.list)
    ? incoming.list
        .filter(
          (item): item is EditableInterviewItem =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            typeof item.question === 'string'
        )
        .map((item) => ({
          id: item.id,
          question: item.question,
          answer: Array.isArray(item.answer)
            ? item.answer.map((line) => String(line))
            : typeof item.answer === 'string'
              ? String(item.answer).split('\n')
              : [],
        }))
    : [];

  return {
    title: typeof incoming.title === 'string' ? incoming.title : fallback.title,
    description:
      typeof incoming.description === 'string'
        ? incoming.description
        : fallback.description,
    list:
      normalizedList.length > 0
        ? normalizedList
        : fallback.list.map((item) => ({
            id: item.id,
            question: item.question,
            answer: [...item.answer],
          })),
  };
}

export function mergeCustomPhotosState(
  raw?: Partial<CustomPhotosState> | null
): CustomPhotosState {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_PHOTOS_STATE,
      groomText: mergeProfileText(DEFAULT_PHOTOS_STATE.groomText),
      brideText: mergeProfileText(DEFAULT_PHOTOS_STATE.brideText),
      interview: mergeInterviewData(DEFAULT_PHOTOS_STATE.interview),
      gallery: [...DEFAULT_PHOTOS_STATE.gallery],
    };
  }
  return {
    ...DEFAULT_PHOTOS_STATE,
    ...raw,
    groomText: mergeProfileText(DEFAULT_PHOTOS_STATE.groomText, raw.groomText),
    brideText: mergeProfileText(DEFAULT_PHOTOS_STATE.brideText, raw.brideText),
    interview: mergeInterviewData(DEFAULT_PHOTOS_STATE.interview, raw.interview),
    gallery:
      Array.isArray(raw.gallery) && raw.gallery.length > 0
        ? raw.gallery
        : [...DEFAULT_PHOTOS_STATE.gallery],
  };
}

const DB_NAME = 'sangwon-hwayoung-wedding-db';
const STORE_NAME = 'photos';
const KEY = 'custom-photos-v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadCustomPhotos(): Promise<CustomPhotosState> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(KEY);
      req.onsuccess = () => {
        if (req.result) {
          resolve(mergeCustomPhotosState(req.result as Partial<CustomPhotosState>));
        } else {
          resolve(mergeCustomPhotosState(null));
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return DEFAULT_PHOTOS_STATE;
  }
}

export async function saveCustomPhotos(state: CustomPhotosState): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.put(state, KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function clearCustomPhotos(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(KEY);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Compresses an uploaded image file into a crisp WebP/JPEG data URL
 * so mobile wedding photos load instantaneously and persist smoothly in IndexedDB.
 */
export function compressImageFile(
  file: File,
  maxDimension = 1600,
  quality = 0.88
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('파일을 읽을 수 없습니다.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('이미지 형식을 불러올 수 없습니다.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
