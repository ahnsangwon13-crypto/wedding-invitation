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

const CONFIG_STORAGE_KEY = 'wedding-cloud-sync-config-v1';
export const RSVP_STORAGE_KEY = 'wedding-rsvp-submissions-v1';
export const GUESTBOOK_STORAGE_KEY = 'wedding-guestbook-entries-v1';

export const RSVP_UPDATED_EVENT = 'wedding-rsvp-updated';

function getEnvDefaults(): CloudSyncConfig {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  const supabaseUrl = (env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const supabaseAnonKey = (env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  const appsScriptUrl = (env.VITE_APPS_SCRIPT_URL ?? '').trim();

  let provider: CloudProvider = 'none';
  if (supabaseUrl && supabaseAnonKey) {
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

export function isCloudConfigured(config: CloudSyncConfig = getCloudSyncConfig()): boolean {
  if (config.provider === 'supabase') {
    return Boolean(config.supabaseUrl && config.supabaseAnonKey);
  }
  if (config.provider === 'apps_script') {
    return Boolean(config.appsScriptUrl);
  }
  return false;
}

export function getActiveCloudLabel(
  config: CloudSyncConfig = getCloudSyncConfig()
): string {
  if (!isCloudConfigured(config)) return '로컬 전용';
  if (config.provider === 'supabase') return 'Supabase 연동';
  if (config.provider === 'apps_script') return 'Google Sheets 연동';
  return '로컬 전용';
}

function supabaseHeaders(config: CloudSyncConfig, extra?: Record<string, string>) {
  return {
    apikey: config.supabaseAnonKey,
    Authorization: `Bearer ${config.supabaseAnonKey}`,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function fetchWithTimeout(
  input: string,
  init?: RequestInit,
  timeoutMs = 9000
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
        `${config.supabaseUrl}/rest/v1/wedding_rsvps?select=*&order=created_at.desc`,
        { headers: supabaseHeaders(config) }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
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
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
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
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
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
        `${config.supabaseUrl}/rest/v1/wedding_guestbook?select=*&order=created_at.desc`,
        { headers: supabaseHeaders(config) }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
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
): Promise<{ synced: boolean }> {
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
      return { synced: res.ok };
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
  } catch {
    // graceful fallback
  }
  return { synced: false };
}

export async function deleteGuestBookEntry(
  id: string,
  nextList: GuestBookEntry[]
): Promise<{ synced: boolean }> {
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
      return { synced: res.ok };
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
  } catch {
    // graceful fallback
  }
  return { synced: false };
}

// ============================================================================
// Photos & Profile Cloud Sync
// ============================================================================

export async function fetchCloudPhotos(): Promise<CustomPhotosState | null> {
  const config = getCloudSyncConfig();
  if (!isCloudConfigured(config)) return null;

  try {
    if (config.provider === 'supabase') {
      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_settings?id=eq.main&select=data`,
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
): Promise<{ synced: boolean; error?: string }> {
  const config = getCloudSyncConfig();
  if (!isCloudConfigured(config)) return { synced: false };

  try {
    if (config.provider === 'supabase') {
      const res = await fetchWithTimeout(
        `${config.supabaseUrl}/rest/v1/wedding_settings`,
        {
          method: 'POST',
          headers: supabaseHeaders(config, {
            Prefer: 'resolution=merge-duplicates,return=minimal',
          }),
          body: JSON.stringify({
            id: 'main',
            data: state,
            updated_at: new Date().toISOString(),
          }),
        },
        15000
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { synced: true };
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
      return { synced: true };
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
        return {
          ok: false,
          message: `Supabase 연결 실패 (HTTP ${res.status}). 테이블 및 RLS 정책을 확인해 주세요.`,
        };
      }
      return {
        ok: true,
        message: 'Supabase 연결 성공! 실시간 동기화가 준비되었습니다.',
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
