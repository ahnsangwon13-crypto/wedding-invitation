import { GuestBookEntry, RsvpSubmission, WEDDING_DATA } from '../data/weddingData';
import {
  CustomPhotosState,
  mergeCustomPhotosState,
} from './photoStorage';

export type CloudProvider = 'none' | 'supabase' | 'apps_script';

export interface CloudSyncConfig {
  provider: CloudProvider;
  supabaseUrl: string;
  supabaseAnonKey: string;
  appsScriptUrl: string;
}

export const DEFAULT_SUPABASE_URL = 'https://ibykhlpgbnyvzcopfuaq.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY =
  'sb_publishable_6HritD1rEhztfrx1fDSGIQ_0zprA-lc';
export const WEDDING_PHOTOS_BUCKET = 'wedding-photos';

const CONFIG_STORAGE_KEY = 'wedding-cloud-sync-config-v2';
export const RSVP_STORAGE_KEY = 'wedding-rsvp-submissions-v1';
export const GUESTBOOK_STORAGE_KEY = 'wedding-guestbook-entries-v1';

export const RSVP_UPDATED_EVENT = 'wedding-rsvp-updated';

function getEnvDefaults(): CloudSyncConfig {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const envSupabaseUrl = (env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const envSupabaseKey = (env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  const appsScriptUrl = (env.VITE_APPS_SCRIPT_URL ?? '').trim();

  const supabaseUrl = envSupabaseUrl || DEFAULT_SUPABASE_URL;
  const supabaseAnonKey = envSupabaseKey || DEFAULT_SUPABASE_ANON_KEY;

  let provider: CloudProvider = 'none';
  if (appsScriptUrl && !envSupabaseUrl && !envSupabaseKey) {
    provider = 'apps_script';
  } else if (supabaseUrl && supabaseAnonKey) {
    provider = 'supabase';
  } else if (appsScriptUrl) {
    provider = 'apps_script';
  }

  return {
    provider,
    supabaseUrl,
    supabaseAnonKey,
    appsScriptUrl,
  };
}

export function getCloudSyncConfig(): CloudSyncConfig {
  const defaults = getEnvDefaults();
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<CloudSyncConfig>;
    const provider: CloudProvider =
      parsed.provider === 'supabase' ||
      parsed.provider === 'apps_script' ||
      parsed.provider === 'none'
        ? parsed.provider
        : defaults.provider;
    return {
      provider,
      supabaseUrl: (parsed.supabaseUrl ?? defaults.supabaseUrl)
        .trim()
        .replace(/\/+$/, ''),
      supabaseAnonKey: (parsed.supabaseAnonKey ?? defaults.supabaseAnonKey).trim(),
      appsScriptUrl: (parsed.appsScriptUrl ?? defaults.appsScriptUrl).trim(),
    };
  } catch {
    return defaults;
  }
}

export function saveCloudSyncConfig(config: CloudSyncConfig): CloudSyncConfig {
  const normalized: CloudSyncConfig = {
    provider: config.provider,
    supabaseUrl: config.supabaseUrl.trim().replace(/\/+$/, ''),
    supabaseAnonKey: config.supabaseAnonKey.trim(),
    appsScriptUrl: config.appsScriptUrl.trim(),
  };
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage errors
  }
  return normalized;
}

export function isCloudConfigured(
  config: CloudSyncConfig = getCloudSyncConfig()
): boolean {
  if (config.provider === 'supabase') {
    return Boolean(config.supabaseUrl && config.supabaseAnonKey);
  }
  if (config.provider === 'apps_script') {
    return Boolean(config.appsScriptUrl);
  }
  return false;
}

export function isSupabaseActive(
  config: CloudSyncConfig = getCloudSyncConfig()
): boolean {
  return (
    config.provider === 'supabase' &&
    Boolean(config.supabaseUrl && config.supabaseAnonKey)
  );
}

export function getActiveCloudLabel(
  config: CloudSyncConfig = getCloudSyncConfig()
): string {
  if (!isCloudConfigured(config)) return '로컬 전용';
  if (config.provider === 'supabase') return 'Supabase 연동';
  if (config.provider === 'apps_script') return 'Google Sheets 연동';
  return '로컬 전용';
}

/**
 * Supabase auth headers supporting both new `sb_publishable_...` keys
 * (apikey header only) and legacy JWT `eyJ...` anon keys (apikey + Bearer).
 */
function supabaseAuthHeaders(
  config: CloudSyncConfig,
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: config.supabaseAnonKey,
  };
  if (config.supabaseAnonKey.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${config.supabaseAnonKey}`;
  }
  return {
    ...headers,
    ...extra,
  };
}

function supabaseHeaders(
  config: CloudSyncConfig,
  extra?: Record<string, string>
): Record<string, string> {
  return supabaseAuthHeaders(config, {
    'Content-Type': 'application/json',
    ...extra,
  });
}

async function formatSupabaseHttpError(res: Response): Promise<string> {
  try {
    const text = await res.text();
    if (text) {
      const parsed = JSON.parse(text) as {
        code?: string;
        message?: string;
        hint?: string;
      };
      if (parsed.code === '42501') {
        return `권한 필요 (HTTP ${res.status}): Supabase SQL Editor에서 anon 역할에 테이블 GRANT 권한을 부여해 주세요.`;
      }
      if (parsed.message) {
        return `HTTP ${res.status}: ${parsed.message}`;
      }
    }
  } catch {
    // fallback to status code
  }
  return `HTTP ${res.status}`;
}

async function fetchWithTimeout(
  input: string,
  init?: RequestInit,
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function notifyRsvpUpdated() {
  try {
    window.dispatchEvent(new CustomEvent(RSVP_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

// ============================================================================
// Supabase Storage Photo Upload (Fast CDN URLs)
// ============================================================================

function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('올바르지 않은 이미지 데이터 형식입니다.');
  }
  const meta = dataUrl.slice(0, commaIdx);
  const base64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = meta.match(/data:([^;]+);/i);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('이미지 변환 실패'));
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.readAsDataURL(blob);
  });
}

/**
 * Uploads a compressed JPEG data URL or Blob to Supabase public Storage
 * bucket (`wedding-photos`) and returns the public CDN URL.
 */
export async function uploadWeddingPhoto(
  dataUrlOrBlob: string | Blob,
  slotName: string
): Promise<string> {
  const config = getCloudSyncConfig();
  if (!isSupabaseActive(config)) {
    return typeof dataUrlOrBlob === 'string'
      ? dataUrlOrBlob
      : blobToDataUrl(dataUrlOrBlob);
  }

  const blob =
    typeof dataUrlOrBlob === 'string'
      ? dataUrlToBlob(dataUrlOrBlob)
      : dataUrlOrBlob;
  const contentType = blob.type || 'image/jpeg';
  const ext =
    contentType.includes('png')
      ? 'png'
      : contentType.includes('webp')
      ? 'webp'
      : 'jpg';
  const safeSlot =
    slotName
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || 'photo';
  const filename = `${safeSlot}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 7)}.${ext}`;

  const uploadUrl = `${config.supabaseUrl}/storage/v1/object/${WEDDING_PHOTOS_BUCKET}/${encodeURIComponent(
    filename
  )}`;

  const res = await fetchWithTimeout(
    uploadUrl,
    {
      method: 'POST',
      headers: supabaseAuthHeaders(config, {
        'Content-Type': contentType,
        'x-upsert': 'true',
        'cache-control': '31536000',
      }),
      body: blob,
    },
    25000
  );

  if (!res.ok) {
    throw new Error(await formatSupabaseHttpError(res));
  }

  return `${config.supabaseUrl}/storage/v1/object/public/${WEDDING_PHOTOS_BUCKET}/${encodeURIComponent(
    filename
  )}`;
}

/**
 * Replaces any local base64 `data:` images inside CustomPhotosState with
 * uploaded public CDN URLs from the `wedding-photos` Storage bucket so
 * `wedding_site_state` stays lightweight and loads fast on every guest phone.
 */
export async function ensurePhotosUploadedToStorage(
  state: CustomPhotosState
): Promise<CustomPhotosState> {
  if (!isSupabaseActive()) return state;

  const uploadIfDataUrl = async (src: string, slot: string): Promise<string> => {
    if (!src || !src.startsWith('data:')) return src;
    return uploadWeddingPhoto(src, slot);
  };

  const [cover, middle, ending, groomProfile, brideProfile] = await Promise.all([
    uploadIfDataUrl(state.cover, 'cover'),
    uploadIfDataUrl(state.middle, 'middle'),
    uploadIfDataUrl(state.ending, 'ending'),
    uploadIfDataUrl(state.groomProfile, 'groom-profile'),
    uploadIfDataUrl(state.brideProfile, 'bride-profile'),
  ]);

  const gallery = await Promise.all(
    state.gallery.map(async (item, index) => {
      if (!item.src || !item.src.startsWith('data:')) return item;
      const cdnUrl = await uploadWeddingPhoto(item.src, `gallery-${index + 1}`);
      return { ...item, src: cdnUrl };
    })
  );

  return {
    ...state,
    cover,
    middle,
    ending,
    groomProfile,
    brideProfile,
    gallery,
  };
}

// ============================================================================
// RSVP Storage & Cloud Sync
// ============================================================================

export function loadLocalRsvps(): RsvpSubmission[] {
  try {
    const raw = localStorage.getItem(RSVP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RsvpSubmission[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalRsvps(items: RsvpSubmission[]): void {
  try {
    localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
  notifyRsvpUpdated();
}

function normalizeRsvpRow(row: Record<string, unknown>): RsvpSubmission {
  const side = row.side === 'bride' ? 'bride' : 'groom';
  const attending = row.attending === 'no' ? 'no' : 'yes';
  const mealRaw = row.meal;
  const meal: 'yes' | 'no' | 'undecided' =
    mealRaw === 'no' || mealRaw === 'undecided' ? mealRaw : 'yes';
  const guestsNum = Number(row.guests);
  const createdAt =
    typeof row.createdAt === 'string'
      ? row.createdAt
      : typeof row.created_at === 'string'
      ? row.created_at
      : new Date().toLocaleDateString('ko-KR');

  return {
    id: String(row.id ?? `rsvp-${Date.now()}`),
    side,
    attending,
    name: String(row.name ?? ''),
    phone: String(row.phone ?? ''),
    guests:
      attending === 'yes'
        ? Number.isFinite(guestsNum) && guestsNum > 0
          ? guestsNum
          : 1
        : 0,
    meal: attending === 'yes' ? meal : 'no',
    message: String(row.message ?? ''),
    createdAt,
  };
}

export async function fetchRsvps(): Promise<{
  items: RsvpSubmission[];
  source: 'cloud' | 'local';
  error?: string;
}> {
  const local = loadLocalRsvps();
  const config = getCloudSyncConfig();
  if (!isCloudConfigured(config)) {
    return { items: local, source: 'local' };
  }

  try {
    if (config.provider === 'supabase') {
      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_rsvps?select=*&order=inserted_at.desc`,
        { headers: supabaseHeaders(config) }
      );
      if (!res.ok) throw new Error(await formatSupabaseHttpError(res));
      const rows = (await res.json()) as Record<string, unknown>[];
      const normalized = Array.isArray(rows) ? rows.map(normalizeRsvpRow) : [];
      saveLocalRsvps(normalized);
      return { items: normalized, source: 'cloud' };
    }

    if (config.provider === 'apps_script') {
      const sep = config.appsScriptUrl.includes('?') ? '&' : '?';
      const res = await fetchWithTimeout(
        `${config.appsScriptUrl}${sep}type=rsvp`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rawRows: Record<string, unknown>[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.items)
        ? data.items
        : [];
      const normalized = rawRows.map(normalizeRsvpRow);
      saveLocalRsvps(normalized);
      return { items: normalized, source: 'cloud' };
    }
  } catch (err) {
    return {
      items: local,
      source: 'local',
      error: err instanceof Error ? err.message : '클라우드 조회 실패',
    };
  }

  return { items: local, source: 'local' };
}

export async function submitRsvp(
  entry: RsvpSubmission
): Promise<{ synced: boolean; error?: string }> {
  const existing = loadLocalRsvps();
  const updated = [entry, ...existing.filter((item) => item.id !== entry.id)];
  saveLocalRsvps(updated);

  const config = getCloudSyncConfig();
  if (!isCloudConfigured(config)) {
    return { synced: false };
  }

  try {
    if (config.provider === 'supabase') {
      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_rsvps`,
        {
          method: 'POST',
          headers: supabaseHeaders(config, { Prefer: 'return=minimal' }),
          body: JSON.stringify({
            id: entry.id,
            side: entry.side,
            attending: entry.attending,
            name: entry.name,
            phone: entry.phone,
            guests: entry.guests,
            meal: entry.meal,
            message: entry.message,
            created_at: entry.createdAt,
          }),
        }
      );
      if (!res.ok) throw new Error(await formatSupabaseHttpError(res));
      return { synced: true };
    }

    if (config.provider === 'apps_script') {
      const res = await fetchWithTimeout(config.appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'create',
          type: 'rsvp',
          payload: entry,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { synced: true };
    }
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : '클라우드 전송 실패',
    };
  }

  return { synced: false };
}

export async function deleteRsvp(
  id: string
): Promise<{ synced: boolean; error?: string }> {
  const updated = loadLocalRsvps().filter((item) => item.id !== id);
  saveLocalRsvps(updated);

  const config = getCloudSyncConfig();
  if (!isCloudConfigured(config)) {
    return { synced: false };
  }

  try {
    if (config.provider === 'supabase') {
      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_rsvps?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: supabaseHeaders(config),
        }
      );
      if (!res.ok) throw new Error(await formatSupabaseHttpError(res));
      return { synced: true };
    }

    if (config.provider === 'apps_script') {
      const res = await fetchWithTimeout(config.appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'delete',
          type: 'rsvp',
          id,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { synced: true };
    }
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : '클라우드 삭제 실패',
    };
  }

  return { synced: false };
}

// ============================================================================
// GuestBook Storage & Cloud Sync
// ============================================================================

export function loadLocalGuestBook(): GuestBookEntry[] {
  try {
    const raw = localStorage.getItem(GUESTBOOK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as GuestBookEntry[];
    }
  } catch {
    // ignore
  }
  return WEDDING_DATA.initialGuestBook;
}

export function saveLocalGuestBook(entries: GuestBookEntry[]): void {
  try {
    localStorage.setItem(GUESTBOOK_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore
  }
}

function normalizeGuestBookRow(row: Record<string, unknown>): GuestBookEntry {
  return {
    id: String(row.id ?? `gb-${Date.now()}`),
    writer: String(row.writer ?? ''),
    password: String(row.password ?? '0000'),
    message: String(row.message ?? ''),
    createdAt:
      typeof row.createdAt === 'string'
        ? row.createdAt
        : typeof row.created_at === 'string'
        ? row.created_at
        : '',
  };
}

export async function fetchGuestBook(): Promise<{
  items: GuestBookEntry[];
  source: 'cloud' | 'local';
}> {
  const local = loadLocalGuestBook();
  const config = getCloudSyncConfig();
  if (!isCloudConfigured(config)) {
    return { items: local, source: 'local' };
  }

  try {
    if (config.provider === 'supabase') {
      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_guestbook?select=*&order=inserted_at.desc`,
        { headers: supabaseHeaders(config) }
      );
      if (!res.ok) throw new Error(await formatSupabaseHttpError(res));
      const rows = (await res.json()) as Record<string, unknown>[];
      if (Array.isArray(rows) && rows.length > 0) {
        const normalized = rows.map(normalizeGuestBookRow);
        saveLocalGuestBook(normalized);
        return { items: normalized, source: 'cloud' };
      }
      return { items: local, source: 'cloud' };
    }

    if (config.provider === 'apps_script') {
      const sep = config.appsScriptUrl.includes('?') ? '&' : '?';
      const res = await fetchWithTimeout(
        `${config.appsScriptUrl}${sep}type=guestbook`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rawRows: Record<string, unknown>[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.items)
        ? data.items
        : [];
      if (rawRows.length > 0) {
        const normalized = rawRows.map(normalizeGuestBookRow);
        saveLocalGuestBook(normalized);
        return { items: normalized, source: 'cloud' };
      }
      return { items: local, source: 'cloud' };
    }
  } catch {
    // graceful fallback to local
  }

  return { items: local, source: 'local' };
}

export async function createGuestBookEntry(
  entry: GuestBookEntry,
  nextList: GuestBookEntry[]
): Promise<{ synced: boolean; error?: string }> {
  saveLocalGuestBook(nextList);
  const config = getCloudSyncConfig();
  if (!isCloudConfigured(config)) return { synced: false };

  try {
    if (config.provider === 'supabase') {
      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_guestbook`,
        {
          method: 'POST',
          headers: supabaseHeaders(config, { Prefer: 'return=minimal' }),
          body: JSON.stringify({
            id: entry.id,
            writer: entry.writer,
            password: entry.password,
            message: entry.message,
            created_at: entry.createdAt,
          }),
        }
      );
      if (!res.ok) {
        return { synced: false, error: await formatSupabaseHttpError(res) };
      }
      return { synced: true };
    }

    if (config.provider === 'apps_script') {
      const res = await fetchWithTimeout(config.appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'create',
          type: 'guestbook',
          payload: entry,
        }),
      });
      return { synced: res.ok };
    }
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : '방명록 클라우드 저장 실패',
    };
  }
  return { synced: false };
}

export async function deleteGuestBookEntry(
  id: string,
  nextList: GuestBookEntry[]
): Promise<{ synced: boolean; error?: string }> {
  saveLocalGuestBook(nextList);
  const config = getCloudSyncConfig();
  if (!isCloudConfigured(config)) return { synced: false };

  try {
    if (config.provider === 'supabase') {
      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_guestbook?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: supabaseHeaders(config),
        }
      );
      if (!res.ok) {
        return { synced: false, error: await formatSupabaseHttpError(res) };
      }
      return { synced: true };
    }

    if (config.provider === 'apps_script') {
      const res = await fetchWithTimeout(config.appsScriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'delete',
          type: 'guestbook',
          id,
        }),
      });
      return { synced: res.ok };
    }
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : '방명록 클라우드 삭제 실패',
    };
  }
  return { synced: false };
}

// ============================================================================
// Photos & Profile Cloud Sync (`wedding_site_state` + `wedding-photos` bucket)
// ============================================================================

export async function fetchCloudPhotos(): Promise<CustomPhotosState | null> {
  const config = getCloudSyncConfig();
  if (!isCloudConfigured(config)) return null;

  try {
    if (config.provider === 'supabase') {
      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_site_state?id=eq.main&select=data`,
        { headers: supabaseHeaders(config) }
      );
      if (!res.ok) return null;
      const rows = (await res.json()) as Array<{
        data?: Partial<CustomPhotosState>;
      }>;
      if (Array.isArray(rows) && rows[0]?.data) {
        return mergeCustomPhotosState(rows[0].data);
      }
      return null;
    }

    if (config.provider === 'apps_script') {
      const sep = config.appsScriptUrl.includes('?') ? '&' : '?';
      const res = await fetchWithTimeout(
        `${config.appsScriptUrl}${sep}type=photos`
      );
      if (!res.ok) return null;
      const json = await res.json();
      const raw = json?.data ?? json?.payload ?? json;
      if (raw && typeof raw === 'object' && ('cover' in raw || 'gallery' in raw)) {
        return mergeCustomPhotosState(raw as Partial<CustomPhotosState>);
      }
      return null;
    }
  } catch {
    return null;
  }

  return null;
}

export async function pushCloudPhotos(
  state: CustomPhotosState
): Promise<{ synced: boolean; state?: CustomPhotosState; error?: string }> {
  const config = getCloudSyncConfig();
  if (!isCloudConfigured(config)) return { synced: false };

  try {
    if (config.provider === 'supabase') {
      // Ensure any base64 data URLs are uploaded to `wedding-photos` Storage
      // so `wedding_site_state` only stores lightweight public CDN URLs.
      const cleanState = await ensurePhotosUploadedToStorage(state);

      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_site_state`,
        {
          method: 'POST',
          headers: supabaseHeaders(config, {
            Prefer: 'resolution=merge-duplicates,return=minimal',
          }),
          body: JSON.stringify({
            id: 'main',
            data: cleanState,
            updated_at: new Date().toISOString(),
          }),
        },
        15000
      );
      if (!res.ok) throw new Error(await formatSupabaseHttpError(res));
      return { synced: true, state: cleanState };
    }

    if (config.provider === 'apps_script') {
      const res = await fetchWithTimeout(
        config.appsScriptUrl,
        {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'save',
            type: 'photos',
            payload: state,
          }),
        },
        15000
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { synced: true, state };
    }
  } catch (err) {
    return {
      synced: false,
      error: err instanceof Error ? err.message : '사진 클라우드 동기화 실패',
    };
  }

  return { synced: false };
}

export async function testCloudConnection(
  config: CloudSyncConfig
): Promise<{ ok: boolean; message: string }> {
  if (config.provider === 'none') {
    return {
      ok: true,
      message: '로컬 전용 모드입니다. 이 기기에만 저장됩니다.',
    };
  }
  if (!isCloudConfigured(config)) {
    return {
      ok: false,
      message: '필수 연동 주소 또는 키를 입력해 주세요.',
    };
  }

  try {
    if (config.provider === 'supabase') {
      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_rsvps?select=id&limit=1`,
        { headers: supabaseHeaders(config) }
      );
      if (!res.ok) {
        const detail = await formatSupabaseHttpError(res);
        return {
          ok: false,
          message: `Supabase 연결 실패 (${detail})`,
        };
      }
      return {
        ok: true,
        message: 'Supabase 연결 성공! RSVP·방명록·사진 실시간 동기화가 준비되었습니다.',
      };
    }

    if (config.provider === 'apps_script') {
      const sep = config.appsScriptUrl.includes('?') ? '&' : '?';
      const res = await fetchWithTimeout(
        `${config.appsScriptUrl}${sep}type=rsvp`
      );
      if (!res.ok) {
        return {
          ok: false,
          message: `Google Apps Script 연결 실패 (HTTP ${res.status}). 웹 앱 배포 권한을 확인해 주세요.`,
        };
      }
      return {
        ok: true,
        message: 'Google Sheets (Apps Script) 연결 성공!',
      };
    }
  } catch (err) {
    return {
      ok: false,
      message: `연결 오류: ${
        err instanceof Error ? err.message : '네트워크를 확인해 주세요.'
      }`,
    };
  }

  return { ok: false, message: '알 수 없는 연동 설정입니다.' };
}
