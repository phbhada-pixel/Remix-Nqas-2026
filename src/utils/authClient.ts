import { DepartmentId } from '../data/nqasData';
import {
  DEPARTMENT_IDS,
  NQAS_DEPARTMENTS,
  isValidDepartmentId,
} from '../data/departmentsData';
import { DEFAULT_HARDCODED_APPS_SCRIPT_URL } from './directDriveService';
import { decodeBase64Utf8Json } from './nqasLogic';

export type AuthRole = 'admin' | 'officer';

export interface AuthUserSession {
  username: string;
  role: AuthRole;
  departmentId: DepartmentId | 'all';
  officerName: string;
  designation: string;
}

export interface OfficerAccountSummary {
  departmentId: DepartmentId;
  username: string;
  officerName: string;
  designation: string;
  hasPassword: boolean;
  active: boolean;
  updatedAt: string | null;
}

export interface AuthStatusResponse {
  ok: boolean;
  needsSetup: boolean;
  envAdminOverride: boolean;
  officersConfiguredCount: number;
  configuredDepartments: DepartmentId[];
}

export interface InitialSetupPayload {
  adminName?: string;
  adminDesignation?: string;
  adminPassword: string;
  officers?: Partial<
    Record<
      DepartmentId,
      {
        officerName?: string;
        designation?: string;
        password?: string;
      }
    >
  >;
}

export const AUTH_META_KEY = '__NQAS_AUTH_V1__';

interface StoredPasswordCredential {
  algo?: 'scrypt' | 'pbkdf2-sha256';
  iterations?: number;
  salt: string;
  hash: string;
}

interface StoredAdminAccount {
  officerName: string;
  designation: string;
  credential: StoredPasswordCredential | null;
  authVersion: number;
  updatedAt: string;
}

interface StoredOfficerAccount {
  departmentId: DepartmentId;
  username: DepartmentId;
  officerName: string;
  designation: string;
  active: boolean;
  credential: StoredPasswordCredential | null;
  authVersion: number;
  updatedAt: string | null;
}

export interface StaticAuthStoreState {
  version: number;
  updatedAt: string;
  admin: StoredAdminAccount | null;
  officers: Record<DepartmentId, StoredOfficerAccount>;
}

const PBKDF2_ITERATIONS = 120000;
const PBKDF2_KEYLEN = 32;
const STATIC_AUTH_IDB_NAME = 'nqas_2026_static_auth_v1';
const STATIC_AUTH_IDB_STORE = 'auth_store';
const STATIC_AUTH_RECORD_KEY = 'primary';

// Held strictly in JavaScript memory (never written to localStorage or sessionStorage).
let inMemoryAuthToken: string | null = null;
let inMemoryAuthUser: AuthUserSession | null = null;
let runtimeDetectedStaticHost = false;

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function isStaticHostMode(): boolean {
  if (runtimeDetectedStaticHost) return true;
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname.endsWith('github.io') ||
    window.location.search.includes('ghpages=1') ||
    Boolean((window as unknown as { __NQAS_RAW_BRANCH_MODE__?: boolean }).__NQAS_RAW_BRANCH_MODE__)
  );
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function getCurrentAuthUser(): AuthUserSession | null {
  return inMemoryAuthUser;
}

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token && token.trim() ? token.trim() : null;
}

export function clearAuthToken(): void {
  inMemoryAuthToken = null;
  inMemoryAuthUser = null;
}

export function subscribeUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export function notifyUnauthorized(): void {
  clearAuthToken();
  for (const listener of unauthorizedListeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }
}

export function getAuthHeaders(extraHeaders?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extraHeaders || {}) };
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return headers;
}

export async function authFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const mergedHeaders = new Headers(init?.headers || {});
  if (inMemoryAuthToken && !mergedHeaders.has('Authorization')) {
    mergedHeaders.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }
  const response = await fetch(input, {
    ...init,
    headers: mergedHeaders,
  });
  if (response.status === 401 && inMemoryAuthToken) {
    notifyUnauthorized();
  }
  return response;
}

async function parseJsonResponseSafe<T>(res: Response): Promise<{ ok: boolean; data: T | null; isHtml: boolean }> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawText = await res.text();
  const trimmed = rawText.trimStart();
  const looksLikeHtml =
    contentType.includes('text/html') ||
    trimmed.startsWith('<!DOCTYPE') ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html');

  if (looksLikeHtml) {
    return { ok: false, data: null, isHtml: true };
  }
  if (!trimmed) {
    return { ok: false, data: null, isHtml: false };
  }
  try {
    return { ok: true, data: JSON.parse(rawText) as T, isHtml: false };
  } catch {
    return { ok: false, data: null, isHtml: false };
  }
}

// ==================== STATIC HOST (GITHUB PAGES) AUTH ENGINE ====================

function createDefaultStaticOfficersMap(): Record<DepartmentId, StoredOfficerAccount> {
  const map = {} as Record<DepartmentId, StoredOfficerAccount>;
  for (const dept of NQAS_DEPARTMENTS) {
    map[dept.id] = {
      departmentId: dept.id,
      username: dept.id,
      officerName: dept.defaultOfficerName,
      designation: dept.defaultDesignation,
      active: true,
      credential: null,
      authVersion: 1,
      updatedAt: null,
    };
  }
  return map;
}

function createEmptyStaticAuthStore(): StaticAuthStoreState {
  return {
    version: 1,
    updatedAt: '',
    admin: null,
    officers: createDefaultStaticOfficersMap(),
  };
}

function parseStaticStoredCredential(raw: unknown): StoredPasswordCredential | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Partial<StoredPasswordCredential>;
  if (
    typeof c.salt !== 'string' ||
    typeof c.hash !== 'string' ||
    c.salt.length < 16 ||
    c.hash.length < 64
  ) {
    return null;
  }
  const algo: 'scrypt' | 'pbkdf2-sha256' =
    c.algo === 'pbkdf2-sha256' ? 'pbkdf2-sha256' : 'scrypt';
  const iterations =
    algo === 'pbkdf2-sha256'
      ? typeof c.iterations === 'number' && c.iterations >= 10000 && c.iterations <= 1000000
        ? Math.floor(c.iterations)
        : PBKDF2_ITERATIONS
      : undefined;
  return algo === 'pbkdf2-sha256'
    ? { algo, iterations, salt: c.salt, hash: c.hash }
    : { algo: 'scrypt', salt: c.salt, hash: c.hash };
}

function normalizeStaticAuthStore(raw: unknown): StaticAuthStoreState {
  const base = createEmptyStaticAuthStore();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<StaticAuthStoreState>;
  if (typeof obj.updatedAt === 'string') {
    base.updatedAt = obj.updatedAt;
  }
  if (obj.admin && typeof obj.admin === 'object') {
    const a = obj.admin as Partial<StoredAdminAccount>;
    const cred = parseStaticStoredCredential(a.credential);
    if (cred || a.officerName) {
      base.admin = {
        officerName:
          typeof a.officerName === 'string' && a.officerName.trim()
            ? a.officerName.trim().slice(0, 80)
            : 'Medical Officer I/C (PHC Bhada)',
        designation:
          typeof a.designation === 'string' && a.designation.trim()
            ? a.designation.trim().slice(0, 80)
            : 'MO I/C · NQAS Nodal Admin',
        credential: cred,
        authVersion: typeof a.authVersion === 'number' && a.authVersion >= 1 ? a.authVersion : 1,
        updatedAt: typeof a.updatedAt === 'string' ? a.updatedAt : new Date().toISOString(),
      };
    }
  }
  if (obj.officers && typeof obj.officers === 'object') {
    for (const deptId of DEPARTMENT_IDS) {
      const incoming = (obj.officers as Record<string, Partial<StoredOfficerAccount>>)[deptId];
      if (!incoming || typeof incoming !== 'object') continue;
      const cred = parseStaticStoredCredential(incoming.credential);
      base.officers[deptId] = {
        departmentId: deptId,
        username: deptId,
        officerName:
          typeof incoming.officerName === 'string' && incoming.officerName.trim()
            ? incoming.officerName.trim().slice(0, 80)
            : base.officers[deptId].officerName,
        designation:
          typeof incoming.designation === 'string' && incoming.designation.trim()
            ? incoming.designation.trim().slice(0, 80)
            : base.officers[deptId].designation,
        active: typeof incoming.active === 'boolean' ? incoming.active : true,
        credential: cred,
        authVersion:
          typeof incoming.authVersion === 'number' && incoming.authVersion >= 1
            ? incoming.authVersion
            : 1,
        updatedAt: typeof incoming.updatedAt === 'string' ? incoming.updatedAt : null,
      };
    }
  }
  return base;
}

let staticAuthStore: StaticAuthStoreState = createEmptyStaticAuthStore();
let staticAuthHydratedFromDrive = false;

export function getStaticAuthStoreSnapshot(): StaticAuthStoreState | null {
  if (!staticAuthStore.admin?.credential && !staticAuthStore.updatedAt) {
    return null;
  }
  return JSON.parse(JSON.stringify(staticAuthStore)) as StaticAuthStoreState;
}

export function ingestRemoteAuthStoreFromManifest(
  recordsMeta?: Record<string, unknown>
): void {
  if (!recordsMeta || !recordsMeta[AUTH_META_KEY]) return;
  mergeIntoStaticAuthStore(recordsMeta[AUTH_META_KEY]);
}

function mergeIntoStaticAuthStore(rawRemote: unknown): boolean {
  const remote = normalizeStaticAuthStore(rawRemote);
  if (!remote.admin?.credential && !remote.updatedAt) return false;
  let changed = false;

  // 1. Merge Admin credential independently so officer updates never wipe out admin password
  const localAdminTime = staticAuthStore.admin?.updatedAt
    ? Date.parse(staticAuthStore.admin.updatedAt) || 0
    : 0;
  const remoteAdminTime = remote.admin?.updatedAt ? Date.parse(remote.admin.updatedAt) || 0 : 0;

  if (
    (!staticAuthStore.admin?.credential && remote.admin?.credential) ||
    (remote.admin?.credential && remoteAdminTime > localAdminTime)
  ) {
    staticAuthStore.admin = remote.admin;
    changed = true;
  }

  // 2. Merge each of the 6 Department Officer accounts independently
  for (const deptId of DEPARTMENT_IDS) {
    const localOff = staticAuthStore.officers[deptId];
    const remoteOff = remote.officers[deptId];
    if (!remoteOff) continue;
    const localOffTime = localOff?.updatedAt ? Date.parse(localOff.updatedAt) || 0 : 0;
    const remoteOffTime = remoteOff.updatedAt ? Date.parse(remoteOff.updatedAt) || 0 : 0;

    if (
      (!localOff?.credential && remoteOff.credential) ||
      (remoteOff.credential && remoteOffTime > localOffTime) ||
      (!localOff?.credential && !remoteOff.credential && remoteOffTime > localOffTime)
    ) {
      staticAuthStore.officers[deptId] = remoteOff;
      changed = true;
    }
  }

  const localTime = staticAuthStore.updatedAt ? Date.parse(staticAuthStore.updatedAt) || 0 : 0;
  const remoteTime = remote.updatedAt ? Date.parse(remote.updatedAt) || 0 : 0;
  if (remoteTime > localTime) {
    staticAuthStore.updatedAt = remote.updatedAt;
    changed = true;
  }

  if (changed) {
    void saveStaticAuthStoreToIdb(staticAuthStore);
  }
  return changed;
}

function openStaticAuthIdb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(STATIC_AUTH_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STATIC_AUTH_IDB_STORE)) {
          db.createObjectStore(STATIC_AUTH_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function loadStaticAuthStoreFromIdb(): Promise<StaticAuthStoreState | null> {
  const db = await openStaticAuthIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STATIC_AUTH_IDB_STORE, 'readonly');
      const req = tx.objectStore(STATIC_AUTH_IDB_STORE).get(STATIC_AUTH_RECORD_KEY);
      req.onsuccess = () => {
        db.close();
        if (req.result) {
          resolve(normalizeStaticAuthStore(req.result));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

async function saveStaticAuthStoreToIdb(store: StaticAuthStoreState): Promise<void> {
  const db = await openStaticAuthIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STATIC_AUTH_IDB_STORE, 'readwrite');
      tx.objectStore(STATIC_AUTH_IDB_STORE).put(store, STATIC_AUTH_RECORD_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array | null {
  if (!hex || hex.length % 2 !== 0) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    const val = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(val)) return null;
    out[i] = val;
  }
  return out;
}

function constantTimeBytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function generateRandomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  globalThis.crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function hashPasswordWebCrypto(plainPassword: string): Promise<StoredPasswordCredential> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure HTTPS browser context is required for password encryption.');
  }
  const salt = generateRandomHex(16);
  const enc = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(plainPassword),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    PBKDF2_KEYLEN * 8
  );
  return {
    algo: 'pbkdf2-sha256',
    iterations: PBKDF2_ITERATIONS,
    salt,
    hash: bytesToHex(new Uint8Array(bits)),
  };
}

async function verifyPasswordWebCrypto(
  plainPassword: string,
  credential: StoredPasswordCredential
): Promise<'valid' | 'invalid' | 'legacy-scrypt'> {
  if (credential.algo !== 'pbkdf2-sha256') {
    return 'legacy-scrypt';
  }
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure HTTPS browser context is required for password verification.');
  }
  const expected = hexToBytes(credential.hash);
  if (!expected) return 'invalid';
  const iterations =
    typeof credential.iterations === 'number' && credential.iterations >= 10000
      ? credential.iterations
      : PBKDF2_ITERATIONS;
  const enc = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(plainPassword),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(credential.salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    expected.length * 8
  );
  const derived = new Uint8Array(bits);
  return constantTimeBytesEqual(derived, expected) ? 'valid' : 'invalid';
}

interface RemoteDriveManifestEnvelope {
  manifestFileId?: string;
  updatedAt?: string;
  filesByPoint?: Record<string, unknown>;
  deletedFileIds?: string[];
  pointNotes?: Record<string, string>;
  recordsMeta?: Record<string, unknown>;
  lockedPoints?: Record<string, boolean>;
  lockedRecords?: Record<string, boolean>;
  lockedFileIds?: Record<string, boolean>;
}

async function fetchRemoteDriveManifestForStaticAuth(): Promise<RemoteDriveManifestEnvelope | null> {
  try {
    const res = await fetch(
      `${DEFAULT_HARDCODED_APPS_SCRIPT_URL}?action=listNqasFiles&_t=${Date.now()}`,
      { method: 'GET', redirect: 'follow' }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as RemoteDriveManifestEnvelope & {
      ok?: boolean;
      manifest?: RemoteDriveManifestEnvelope;
    };
    if (!json || !json.ok) return null;
    const source: RemoteDriveManifestEnvelope = json.manifest || json;

    // If listNqasFiles omitted recordsMeta.__NQAS_AUTH_V1__, try reading raw manifest file directly
    if (
      (!source.recordsMeta || !source.recordsMeta[AUTH_META_KEY]) &&
      json.manifestFileId &&
      json.manifestFileId.length > 5
    ) {
      try {
        const mfRes = await fetch(
          `${DEFAULT_HARDCODED_APPS_SCRIPT_URL}?action=getNqasFile&fileId=${encodeURIComponent(
            json.manifestFileId
          )}&_t=${Date.now()}`,
          { method: 'GET', redirect: 'follow' }
        );
        if (mfRes.ok) {
          const mfJson = (await mfRes.json()) as {
            ok?: boolean;
            trashed?: boolean;
            base64Data?: string;
            dataUrl?: string;
          };
          if (mfJson.ok && !mfJson.trashed) {
            const decoded = decodeBase64Utf8Json(mfJson.base64Data || mfJson.dataUrl || '') as
              | RemoteDriveManifestEnvelope
              | null;
            if (decoded && decoded.recordsMeta) {
              source.recordsMeta = {
                ...(source.recordsMeta || {}),
                ...decoded.recordsMeta,
              };
            }
          }
        }
      } catch {
        // ignore fallback manifest fetch error
      }
    }
    return {
      manifestFileId: json.manifestFileId,
      updatedAt: source.updatedAt,
      filesByPoint: source.filesByPoint || {},
      deletedFileIds: source.deletedFileIds || [],
      pointNotes: source.pointNotes || {},
      recordsMeta: source.recordsMeta || {},
      lockedPoints: source.lockedPoints || {},
      lockedRecords: source.lockedRecords || {},
      lockedFileIds: source.lockedFileIds || {},
    };
  } catch {
    return null;
  }
}

async function hydrateStaticAuthStore(forceDriveRefresh = false): Promise<StaticAuthStoreState> {
  const idbStore = await loadStaticAuthStoreFromIdb();
  if (idbStore) {
    mergeIntoStaticAuthStore(idbStore);
  }
  if (forceDriveRefresh || !staticAuthHydratedFromDrive) {
    const remote = await fetchRemoteDriveManifestForStaticAuth();
    staticAuthHydratedFromDrive = true;
    if (remote?.recordsMeta && remote.recordsMeta[AUTH_META_KEY]) {
      mergeIntoStaticAuthStore(remote.recordsMeta[AUTH_META_KEY]);
    }
  }
  return staticAuthStore;
}

async function persistStaticAuthStoreToDriveAndIdb(store: StaticAuthStoreState): Promise<void> {
  staticAuthStore = store;
  await saveStaticAuthStoreToIdb(store);

  // Non-destructively merge __NQAS_AUTH_V1__ into the latest Google Drive manifest
  try {
    const existing = await fetchRemoteDriveManifestForStaticAuth();
    if (existing?.recordsMeta && existing.recordsMeta[AUTH_META_KEY]) {
      mergeIntoStaticAuthStore(existing.recordsMeta[AUTH_META_KEY]);
    }
    const mergedRecordsMeta: Record<string, unknown> = {
      ...(existing?.recordsMeta || {}),
      [AUTH_META_KEY]: staticAuthStore,
    };
    const payload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      filesByPoint: existing?.filesByPoint || {},
      deletedFileIds: existing?.deletedFileIds || [],
      recordsMeta: mergedRecordsMeta,
      pointNotes: existing?.pointNotes || {},
      lockedPoints: existing?.lockedPoints || {},
      lockedRecords: existing?.lockedRecords || {},
      lockedFileIds: existing?.lockedFileIds || {},
    };
    const manifestJson = JSON.stringify(payload);
    const base64Data = btoa(unescape(encodeURIComponent(manifestJson)));
    await fetch(DEFAULT_HARDCODED_APPS_SCRIPT_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'saveManifest',
        manifestJson,
        recordNo: 'NQAS_2026_SYNC_INDEX',
        rrNo: 'INDEX',
        fileName: '_NQAS_2026_DRIVE_MANIFEST.json',
        mimeType: 'application/json',
        base64Data,
      }),
    });
  } catch {
    // IndexedDB copy already saved as resilient fallback
  }
}

function buildStaticStatusResponse(store: StaticAuthStoreState): AuthStatusResponse {
  const configuredDepartments = DEPARTMENT_IDS.filter((deptId) =>
    Boolean(store.officers[deptId]?.credential)
  );
  return {
    ok: true,
    needsSetup: !(store.admin && store.admin.credential),
    envAdminOverride: false,
    officersConfiguredCount: configuredDepartments.length,
    configuredDepartments,
  };
}

function serializeStaticOfficerSummary(officer: StoredOfficerAccount): OfficerAccountSummary {
  return {
    departmentId: officer.departmentId,
    username: officer.username,
    officerName: officer.officerName,
    designation: officer.designation,
    hasPassword: Boolean(officer.credential),
    active: officer.active,
    updatedAt: officer.updatedAt,
  };
}

function issueStaticSession(user: AuthUserSession): { token: string; user: AuthUserSession } {
  const token = `static_${generateRandomHex(24)}`;
  inMemoryAuthToken = token;
  inMemoryAuthUser = user;
  return { token, user };
}

// ==================== PUBLIC AUTH CLIENT API ====================

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  if (isStaticHostMode()) {
    const store = await hydrateStaticAuthStore(true);
    return buildStaticStatusResponse(store);
  }

  const res = await fetch('/api/auth/status', { cache: 'no-store' });
  const parsed = await parseJsonResponseSafe<AuthStatusResponse & { error?: string }>(res);

  // If deployed on a static host (custom domain GitHub Pages / Netlify / static preview) where /api/* returns HTML
  if (parsed.isHtml) {
    runtimeDetectedStaticHost = true;
    const store = await hydrateStaticAuthStore(true);
    return buildStaticStatusResponse(store);
  }

  if (!res.ok || !parsed.ok || !parsed.data?.ok) {
    throw new Error(parsed.data?.error || 'Could not load authentication status.');
  }
  return parsed.data;
}

export async function submitInitialSetup(
  payload: InitialSetupPayload
): Promise<{ token: string; user: AuthUserSession }> {
  if (isStaticHostMode()) {
    const current = await hydrateStaticAuthStore(true);
    if (current.admin && current.admin.credential) {
      throw new Error('Admin setup is already completed. Please sign in with your password.');
    }
    if (
      typeof payload.adminPassword !== 'string' ||
      payload.adminPassword.length < 4 ||
      payload.adminPassword.length > 128
    ) {
      throw new Error('MO I/C Admin password must be between 4 and 128 characters.');
    }

    const nowIso = new Date().toISOString();
    const nextAdmin: StoredAdminAccount = {
      officerName:
        typeof payload.adminName === 'string' && payload.adminName.trim()
          ? payload.adminName.trim().slice(0, 80)
          : 'Medical Officer I/C (PHC Bhada)',
      designation:
        typeof payload.adminDesignation === 'string' && payload.adminDesignation.trim()
          ? payload.adminDesignation.trim().slice(0, 80)
          : 'MO I/C · NQAS Nodal Admin',
      credential: await hashPasswordWebCrypto(payload.adminPassword),
      authVersion: 1,
      updatedAt: nowIso,
    };

    const nextOfficers = createDefaultStaticOfficersMap();
    for (const deptId of DEPARTMENT_IDS) {
      const existingOff = current.officers[deptId];
      if (existingOff) {
        nextOfficers[deptId] = { ...existingOff };
      }
    }
    if (payload.officers && typeof payload.officers === 'object') {
      for (const deptId of DEPARTMENT_IDS) {
        const cfg = payload.officers[deptId];
        if (!cfg || typeof cfg !== 'object') continue;
        if (typeof cfg.officerName === 'string' && cfg.officerName.trim()) {
          nextOfficers[deptId].officerName = cfg.officerName.trim().slice(0, 80);
        }
        if (typeof cfg.designation === 'string' && cfg.designation.trim()) {
          nextOfficers[deptId].designation = cfg.designation.trim().slice(0, 80);
        }
        if (typeof cfg.password === 'string' && cfg.password.trim().length > 0) {
          if (cfg.password.length < 4 || cfg.password.length > 128) {
            throw new Error(
              `Department (${deptId.toUpperCase()}) password must be between 4 and 128 characters.`
            );
          }
          nextOfficers[deptId].credential = await hashPasswordWebCrypto(cfg.password);
          nextOfficers[deptId].updatedAt = nowIso;
        }
      }
    }

    const nextStore: StaticAuthStoreState = {
      version: 1,
      updatedAt: nowIso,
      admin: nextAdmin,
      officers: nextOfficers,
    };
    await persistStaticAuthStoreToDriveAndIdb(nextStore);

    return issueStaticSession({
      username: 'admin',
      role: 'admin',
      departmentId: 'all',
      officerName: nextAdmin.officerName,
      designation: nextAdmin.designation,
    });
  }

  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const parsed = await parseJsonResponseSafe<{
    ok?: boolean;
    token?: string;
    user?: AuthUserSession;
    error?: string;
  }>(res);
  if (!res.ok || !parsed.ok || !parsed.data?.ok || !parsed.data.token || !parsed.data.user) {
    throw new Error(parsed.data?.error || 'Initial setup failed.');
  }
  setAuthToken(parsed.data.token);
  inMemoryAuthUser = parsed.data.user;
  return { token: parsed.data.token, user: parsed.data.user };
}

export async function loginWithPassword(
  username: string,
  password: string
): Promise<{ token: string; user: AuthUserSession }> {
  const normalizedUsername = username.trim().toLowerCase();

  if (isStaticHostMode()) {
    if (!normalizedUsername || !password) {
      throw new Error('कृपया युजरनेम आणि पासवर्ड प्रविष्ट करा (Please enter username and password).');
    }
    const store = await hydrateStaticAuthStore(true);

    if (normalizedUsername === 'admin') {
      if (!store.admin?.credential) {
        throw new Error('Admin password has not been set up yet. Complete first-run setup first.');
      }
      const check = await verifyPasswordWebCrypto(password, store.admin.credential);
      if (check === 'legacy-scrypt') {
        throw new Error(
          'हा पासवर्ड जुन्या सर्व्हर फॉरमॅटमध्ये जतन आहे. कृपया एकदा मुख्य सर्व्हर अ‍ॅपवरून लॉगिन करा (ते आपोआप अपग्रेड होईल).'
        );
      }
      if (check !== 'valid') {
        throw new Error('चुकीचा पासवर्ड (Invalid admin password).');
      }
      return issueStaticSession({
        username: 'admin',
        role: 'admin',
        departmentId: 'all',
        officerName: store.admin.officerName || 'Medical Officer I/C (PHC Bhada)',
        designation: store.admin.designation || 'MO I/C · NQAS Nodal Admin',
      });
    }

    if (!isValidDepartmentId(normalizedUsername)) {
      throw new Error('चुकीचा युजरनेम किंवा पासवर्ड (Invalid username or password).');
    }

    const officer = store.officers[normalizedUsername];
    if (!officer || !officer.active) {
      throw new Error(
        'या विभागाचे लॉगिन निष्क्रिय केले आहे. कृपया MO I/C (Admin) शी संपर्क साधा.'
      );
    }
    if (!officer.credential) {
      throw new Error(
        'या विभागाचा पासवर्ड अद्याप सेट केलेला नाही. कृपया MO I/C (Admin) कडून पासवर्ड सेट करून घ्या.'
      );
    }

    const check = await verifyPasswordWebCrypto(password, officer.credential);
    if (check === 'legacy-scrypt') {
      throw new Error(
        'या विभागाचा पासवर्ड जुन्या सर्व्हर फॉरमॅटमध्ये आहे. कृपया MO I/C (Admin) कडून पासवर्ड अपडेट करा किंवा सर्व्हरवरून एकदा लॉगिन करा.'
      );
    }
    if (check !== 'valid') {
      throw new Error('चुकीचा पासवर्ड (Invalid department password).');
    }

    return issueStaticSession({
      username: officer.username,
      role: 'officer',
      departmentId: officer.departmentId,
      officerName: officer.officerName,
      designation: officer.designation,
    });
  }

  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: normalizedUsername, password }),
  });
  const parsed = await parseJsonResponseSafe<{
    ok?: boolean;
    token?: string;
    user?: AuthUserSession;
    error?: string;
  }>(res);
  if (!res.ok || !parsed.ok || !parsed.data?.ok || !parsed.data.token || !parsed.data.user) {
    throw new Error(parsed.data?.error || 'Invalid username or password.');
  }
  setAuthToken(parsed.data.token);
  inMemoryAuthUser = parsed.data.user;
  return { token: parsed.data.token, user: parsed.data.user };
}

export async function logoutSession(): Promise<void> {
  if (isStaticHostMode()) {
    clearAuthToken();
    return;
  }
  try {
    if (inMemoryAuthToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      });
    }
  } catch {
    // ignore network errors on logout
  } finally {
    clearAuthToken();
  }
}

export async function fetchCurrentSession(): Promise<AuthUserSession | null> {
  if (!inMemoryAuthToken) return null;
  if (isStaticHostMode()) {
    return inMemoryAuthUser;
  }
  try {
    const res = await authFetch('/api/auth/me', { cache: 'no-store' });
    if (!res.ok) return null;
    const parsed = await parseJsonResponseSafe<{ ok?: boolean; user?: AuthUserSession }>(res);
    if (parsed.ok && parsed.data?.ok && parsed.data.user) {
      inMemoryAuthUser = parsed.data.user;
      return parsed.data.user;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchOfficerAccounts(): Promise<OfficerAccountSummary[]> {
  if (isStaticHostMode()) {
    if (!inMemoryAuthUser || inMemoryAuthUser.role !== 'admin') {
      throw new Error('फक्त MO I/C (Admin) ला ही परवानगी आहे.');
    }
    const store = await hydrateStaticAuthStore(false);
    return DEPARTMENT_IDS.map((deptId) => serializeStaticOfficerSummary(store.officers[deptId]));
  }

  const res = await authFetch('/api/auth/officers', { cache: 'no-store' });
  const parsed = await parseJsonResponseSafe<{
    ok?: boolean;
    officers?: OfficerAccountSummary[];
    error?: string;
  }>(res);
  if (!res.ok || !parsed.ok || !parsed.data?.ok || !parsed.data.officers) {
    throw new Error(parsed.data?.error || 'Could not load department officer accounts.');
  }
  return parsed.data.officers;
}

export async function updateOfficerAccount(
  departmentId: DepartmentId,
  payload: {
    officerName?: string;
    designation?: string;
    active?: boolean;
    newPassword?: string;
  }
): Promise<OfficerAccountSummary> {
  if (isStaticHostMode()) {
    if (!inMemoryAuthUser || inMemoryAuthUser.role !== 'admin') {
      throw new Error('फक्त MO I/C (Admin) ला ही परवानगी आहे.');
    }
    if (!isValidDepartmentId(departmentId)) {
      throw new Error('Invalid department ID.');
    }
    const store = await hydrateStaticAuthStore(false);
    const existing = store.officers[departmentId];
    const nowIso = new Date().toISOString();
    let nextAuthVersion = existing.authVersion;
    let nextCredential = existing.credential;

    if (typeof payload.newPassword === 'string' && payload.newPassword.length > 0) {
      if (payload.newPassword.length < 4 || payload.newPassword.length > 128) {
        throw new Error('Password must be between 4 and 128 characters.');
      }
      nextCredential = await hashPasswordWebCrypto(payload.newPassword);
      nextAuthVersion += 1;
    }

    const nextActive = typeof payload.active === 'boolean' ? payload.active : existing.active;
    if (!nextActive && existing.active) {
      nextAuthVersion += 1;
    }

    const updated: StoredOfficerAccount = {
      ...existing,
      officerName:
        typeof payload.officerName === 'string' && payload.officerName.trim()
          ? payload.officerName.trim().slice(0, 80)
          : existing.officerName,
      designation:
        typeof payload.designation === 'string' && payload.designation.trim()
          ? payload.designation.trim().slice(0, 80)
          : existing.designation,
      active: nextActive,
      credential: nextCredential,
      authVersion: nextAuthVersion,
      updatedAt: nowIso,
    };

    const nextStore: StaticAuthStoreState = {
      ...store,
      updatedAt: nowIso,
      officers: {
        ...store.officers,
        [departmentId]: updated,
      },
    };
    await persistStaticAuthStoreToDriveAndIdb(nextStore);
    return serializeStaticOfficerSummary(updated);
  }

  const res = await authFetch(`/api/auth/officers/${encodeURIComponent(departmentId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const parsed = await parseJsonResponseSafe<{
    ok?: boolean;
    officer?: OfficerAccountSummary;
    error?: string;
  }>(res);
  if (!res.ok || !parsed.ok || !parsed.data?.ok || !parsed.data.officer) {
    throw new Error(parsed.data?.error || 'Could not update officer account.');
  }
  return parsed.data.officer;
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ token: string; user: AuthUserSession }> {
  if (isStaticHostMode()) {
    if (!inMemoryAuthUser) {
      throw new Error('Authentication required. Please sign in.');
    }
    if (
      typeof currentPassword !== 'string' ||
      typeof newPassword !== 'string' ||
      newPassword.length < 4 ||
      newPassword.length > 128
    ) {
      throw new Error('New password must be between 4 and 128 characters.');
    }

    const store = await hydrateStaticAuthStore(false);
    const nowIso = new Date().toISOString();

    if (inMemoryAuthUser.role === 'admin') {
      if (!store.admin?.credential) {
        throw new Error('Admin account is not initialized.');
      }
      const check = await verifyPasswordWebCrypto(currentPassword, store.admin.credential);
      if (check !== 'valid') {
        throw new Error('Current password is incorrect.');
      }
      const updatedAdmin: StoredAdminAccount = {
        ...store.admin,
        credential: await hashPasswordWebCrypto(newPassword),
        authVersion: store.admin.authVersion + 1,
        updatedAt: nowIso,
      };
      await persistStaticAuthStoreToDriveAndIdb({
        ...store,
        updatedAt: nowIso,
        admin: updatedAdmin,
      });
      return issueStaticSession({
        username: 'admin',
        role: 'admin',
        departmentId: 'all',
        officerName: updatedAdmin.officerName,
        designation: updatedAdmin.designation,
      });
    }

    if (!isValidDepartmentId(inMemoryAuthUser.departmentId)) {
      throw new Error('Invalid department session.');
    }
    const officer = store.officers[inMemoryAuthUser.departmentId];
    if (!officer?.credential) {
      throw new Error('Officer account is not configured.');
    }
    const check = await verifyPasswordWebCrypto(currentPassword, officer.credential);
    if (check !== 'valid') {
      throw new Error('Current password is incorrect.');
    }
    const updatedOfficer: StoredOfficerAccount = {
      ...officer,
      credential: await hashPasswordWebCrypto(newPassword),
      authVersion: officer.authVersion + 1,
      updatedAt: nowIso,
    };
    await persistStaticAuthStoreToDriveAndIdb({
      ...store,
      updatedAt: nowIso,
      officers: {
        ...store.officers,
        [officer.departmentId]: updatedOfficer,
      },
    });
    return issueStaticSession({
      username: updatedOfficer.username,
      role: 'officer',
      departmentId: updatedOfficer.departmentId,
      officerName: updatedOfficer.officerName,
      designation: updatedOfficer.designation,
    });
  }

  const res = await authFetch('/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const parsed = await parseJsonResponseSafe<{
    ok?: boolean;
    token?: string;
    user?: AuthUserSession;
    error?: string;
  }>(res);
  if (!res.ok || !parsed.ok || !parsed.data?.ok || !parsed.data.token || !parsed.data.user) {
    throw new Error(parsed.data?.error || 'Could not change password.');
  }
  setAuthToken(parsed.data.token);
  inMemoryAuthUser = parsed.data.user;
  return { token: parsed.data.token, user: parsed.data.user };
}
