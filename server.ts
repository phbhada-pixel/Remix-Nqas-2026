import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

import type { DepartmentId } from './src/data/nqasData.ts';
import {
  DEPARTMENT_IDS,
  NQAS_DEPARTMENTS,
  isValidDepartmentId,
  resolveDepartmentForPointId,
  resolveDepartmentForRecordNo,
} from './src/data/departmentsData.ts';
import {
  type DriveLockState,
  decodeBase64Utf8Json,
  embedLocksIntoRecordsMeta,
  extractLocksFromManifestPayload,
  normalizeLockState,
  type ManifestLockPayloadLike,
} from './src/utils/nqasLogic.ts';

const HARDCODED_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbw71twBlKLyHtp9nXvd8zGCgLhd3eKO5f3EUKqs6fsBPhWHe9E4FlyaPzNwA2Jrb9nDow/exec';

const POINTER_FILE = path.resolve(process.cwd(), '.drive-manifest-pointer.json');
const LOCAL_AUTH_STORE_FILE = path.resolve(process.cwd(), '.nqas-auth-store.json');
const AUTH_META_KEY = '__NQAS_AUTH_V1__';

// Cryptographically random fallback when SESSION_SECRET is not provided via environment.
const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

const memoryFileBufferCache = new Map<
  string,
  { buffer: Buffer; mimeType: string; fileName: string }
>();

export interface DriveSyncedFileMeta {
  id: string;
  driveFileId: string;
  pointId: string;
  recordNo: string;
  rrNo: string;
  name: string;
  mimeType: 'application/pdf' | 'image/png' | 'image/jpeg';
  sizeBytes: number;
  uploadedAt: string;
  storageLocation: 'cloud-drive';
  remoteUrl?: string;
}

export interface DriveManifestState {
  version: number;
  updatedAt: string;
  filesByPoint: Record<string, DriveSyncedFileMeta[]>;
  deletedFileIds?: string[];
  pointNotes?: Record<string, string>;
  recordsMeta: Record<string, Record<string, unknown>>;
  lockedPoints?: Record<string, boolean>;
  lockedRecords?: Record<string, boolean>;
  lockedFileIds?: Record<string, boolean>;
}

interface StoredPasswordCredential {
  algo?: 'scrypt' | 'pbkdf2-sha256';
  iterations?: number;
  salt: string;
  hash: string;
}

const PBKDF2_ITERATIONS = 120000;
const PBKDF2_KEYLEN = 32;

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

interface AuthStoreState {
  version: number;
  updatedAt: string;
  admin: StoredAdminAccount | null;
  officers: Record<DepartmentId, StoredOfficerAccount>;
}

interface SessionTokenPayload {
  jti: string;
  username: string;
  role: 'admin' | 'officer';
  departmentId: DepartmentId | 'all';
  officerName: string;
  designation: string;
  authVersion: number;
  iat: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: SessionTokenPayload;
  authTokenRaw?: string;
}

const revokedTokenIds = new Set<string>();
const failedLoginBuckets = new Map<string, { count: number; resetAt: number }>();

function createDefaultOfficersMap(): Record<DepartmentId, StoredOfficerAccount> {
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

function createEmptyAuthStore(): AuthStoreState {
  return {
    version: 1,
    updatedAt: '',
    admin: null,
    officers: createDefaultOfficersMap(),
  };
}

function parseStoredCredential(raw: unknown): StoredPasswordCredential | null {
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

function normalizeAuthStore(raw: unknown): AuthStoreState {
  const base = createEmptyAuthStore();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<AuthStoreState>;
  if (typeof obj.updatedAt === 'string') {
    base.updatedAt = obj.updatedAt;
  }
  if (obj.admin && typeof obj.admin === 'object') {
    const a = obj.admin as Partial<StoredAdminAccount>;
    const cred = parseStoredCredential(a.credential);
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
      const cred = parseStoredCredential(incoming.credential);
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

function readLocalAuthStore(): AuthStoreState {
  try {
    if (fs.existsSync(LOCAL_AUTH_STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_AUTH_STORE_FILE, 'utf-8'));
      return normalizeAuthStore(parsed);
    }
  } catch {
    // ignore local auth store read error
  }
  return createEmptyAuthStore();
}

let authoritativeAuthStore: AuthStoreState = readLocalAuthStore();

function persistLocalAuthStore(): void {
  try {
    fs.writeFileSync(LOCAL_AUTH_STORE_FILE, JSON.stringify(authoritativeAuthStore), 'utf-8');
  } catch {
    // ignore local auth store write error
  }
}

function getEnvAdminPassword(): string {
  return (process.env.NQAS_ADMIN_PASSWORD || '').trim();
}

function isAuthSetupRequired(): boolean {
  if (getEnvAdminPassword().length > 0) return false;
  return !(authoritativeAuthStore.admin && authoritativeAuthStore.admin.credential);
}

function hashPassword(plainPassword: string): StoredPasswordCredential {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto
    .pbkdf2Sync(plainPassword, salt, PBKDF2_ITERATIONS, PBKDF2_KEYLEN, 'sha256')
    .toString('hex');
  return {
    algo: 'pbkdf2-sha256',
    iterations: PBKDF2_ITERATIONS,
    salt,
    hash,
  };
}

function verifyPasswordHash(plainPassword: string, credential: StoredPasswordCredential): boolean {
  try {
    const expected = Buffer.from(credential.hash, 'hex');
    let derived: Buffer;
    if (credential.algo === 'pbkdf2-sha256') {
      const iterations =
        typeof credential.iterations === 'number' && credential.iterations >= 10000
          ? credential.iterations
          : PBKDF2_ITERATIONS;
      derived = crypto.pbkdf2Sync(
        plainPassword,
        credential.salt,
        iterations,
        expected.length || PBKDF2_KEYLEN,
        'sha256'
      );
    } else {
      derived = crypto.scryptSync(plainPassword, credential.salt, expected.length || 64);
    }
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyPlaintextConstantTime(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function signSessionToken(payload: Omit<SessionTokenPayload, 'jti' | 'iat' | 'exp'>): string {
  const now = Date.now();
  const fullPayload: SessionTokenPayload = {
    ...payload,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf-8')
    ) as SessionTokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    if (!parsed.jti || revokedTokenIds.has(parsed.jti)) {
      return null;
    }
    // Check live authVersion & active status so password resets or deactivation immediately revoke sessions
    if (parsed.role === 'admin') {
      const currentAdminVersion = authoritativeAuthStore.admin?.authVersion || 1;
      if (parsed.authVersion !== currentAdminVersion) return null;
    } else if (parsed.role === 'officer') {
      if (!isValidDepartmentId(parsed.departmentId)) return null;
      const officer = authoritativeAuthStore.officers[parsed.departmentId];
      if (!officer || !officer.active || officer.authVersion !== parsed.authVersion) {
        return null;
      }
    } else {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ ok: false, error: 'Authentication required. Please sign in.' });
    return;
  }
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ ok: false, error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.authUser = user;
  req.authTokenRaw = token;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({
      ok: false,
      error: 'फक्त MO I/C (Admin) ला ही परवानगी आहे.',
    });
    return;
  }
  next();
}

function canUserAccessDepartment(
  user: SessionTokenPayload,
  departmentId: DepartmentId | null
): boolean {
  if (!departmentId) return false;
  if (user.role === 'admin') return true;
  return user.departmentId === departmentId;
}

function checkLoginRateLimit(key: string): boolean {
  const now = Date.now();
  const bucket = failedLoginBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    return true;
  }
  return bucket.count < 20;
}

function recordFailedLogin(key: string): void {
  const now = Date.now();
  const bucket = failedLoginBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    failedLoginBuckets.set(key, { count: 1, resetAt: now + 10 * 60 * 1000 });
  } else {
    bucket.count += 1;
  }
}

function clearFailedLogin(key: string): void {
  failedLoginBuckets.delete(key);
}

function stripAuthFromRecordsMeta(
  recordsMeta?: Record<string, Record<string, unknown>>
): Record<string, Record<string, unknown>> {
  const clean: Record<string, Record<string, unknown>> = {};
  if (!recordsMeta) return clean;
  for (const key of Object.keys(recordsMeta)) {
    if (key === AUTH_META_KEY) continue;
    clean[key] = recordsMeta[key];
  }
  return clean;
}

function filterRecordsMetaForUser(
  recordsMeta: Record<string, Record<string, unknown>>,
  user: SessionTokenPayload
): Record<string, Record<string, unknown>> {
  const stripped = stripAuthFromRecordsMeta(recordsMeta);
  if (user.role === 'admin') return stripped;
  const scoped: Record<string, Record<string, unknown>> = {};
  for (const key of Object.keys(stripped)) {
    if (key.startsWith('__')) continue;
    const dept = resolveDepartmentForRecordNo(key);
    if (dept && dept === user.departmentId) {
      scoped[key] = stripped[key];
    }
  }
  return scoped;
}

function filterPointMapForUser<T>(
  map: Record<string, T> | undefined,
  user: SessionTokenPayload
): Record<string, T> {
  if (!map) return {};
  if (user.role === 'admin') return { ...map };
  const scoped: Record<string, T> = {};
  for (const pointId of Object.keys(map)) {
    const dept = resolveDepartmentForPointId(pointId);
    if (dept && dept === user.departmentId) {
      scoped[pointId] = map[pointId];
    }
  }
  return scoped;
}

function filterRecordLockMapForUser(
  map: Record<string, boolean> | undefined,
  user: SessionTokenPayload
): Record<string, boolean> {
  if (!map) return {};
  if (user.role === 'admin') return { ...map };
  const scoped: Record<string, boolean> = {};
  for (const recordNo of Object.keys(map)) {
    const dept = resolveDepartmentForRecordNo(recordNo);
    if (dept && dept === user.departmentId) {
      scoped[recordNo] = map[recordNo];
    }
  }
  return scoped;
}

function findOwningPointIdForFile(fileId: string): string | null {
  for (const pid of Object.keys(authoritativeServerState.filesByPoint || {})) {
    const list = authoritativeServerState.filesByPoint[pid] || [];
    if (list.some((f) => f.id === fileId || f.driveFileId === fileId)) {
      return pid;
    }
  }
  return null;
}

function filterFileLockMapForUser(
  map: Record<string, boolean> | undefined,
  user: SessionTokenPayload
): Record<string, boolean> {
  if (!map) return {};
  if (user.role === 'admin') return { ...map };
  const scoped: Record<string, boolean> = {};
  for (const fileId of Object.keys(map)) {
    const owningPointId = findOwningPointIdForFile(fileId);
    if (owningPointId && resolveDepartmentForPointId(owningPointId) === user.departmentId) {
      scoped[fileId] = map[fileId];
    }
  }
  return scoped;
}

function serializeOfficerSummary(officer: StoredOfficerAccount) {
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

function readPointerManifestId(): string {
  try {
    if (fs.existsSync(POINTER_FILE)) {
      const raw = JSON.parse(fs.readFileSync(POINTER_FILE, 'utf-8'));
      if (raw && typeof raw.manifestFileId === 'string' && raw.manifestFileId.length > 5) {
        return raw.manifestFileId;
      }
    }
  } catch {
    // ignore pointer read errors
  }
  return '';
}

let currentManifestFileId: string = readPointerManifestId();
let hasHydratedFromDrive = false;
let activeMutations = 0;
let authoritativeServerState: DriveManifestState = {
  version: 1,
  updatedAt: '',
  filesByPoint: {},
  deletedFileIds: [],
  pointNotes: {},
  recordsMeta: {},
  lockedPoints: {},
  lockedRecords: {},
  lockedFileIds: {},
};

function persistPointerManifestId(): void {
  try {
    fs.writeFileSync(
      POINTER_FILE,
      JSON.stringify({
        manifestFileId: currentManifestFileId,
        updatedAt: authoritativeServerState.updatedAt || new Date().toISOString(),
      }),
      'utf-8'
    );
  } catch {
    // ignore pointer write errors
  }
}

function pruneMemoryCacheToActiveFiles(): void {
  const activeIds = new Set<string>();
  for (const pid of Object.keys(authoritativeServerState.filesByPoint || {})) {
    for (const item of authoritativeServerState.filesByPoint[pid] || []) {
      const fid = item.driveFileId || item.id;
      if (fid) activeIds.add(fid);
    }
  }
  for (const cachedId of memoryFileBufferCache.keys()) {
    if (!activeIds.has(cachedId)) {
      memoryFileBufferCache.delete(cachedId);
    }
  }
}

function mergeHydratedAuthStore(remoteRecordsMeta?: Record<string, Record<string, unknown>>): void {
  if (!remoteRecordsMeta || !remoteRecordsMeta[AUTH_META_KEY]) return;
  const remoteAuth = normalizeAuthStore(remoteRecordsMeta[AUTH_META_KEY]);
  let changed = false;

  // 1. Merge Admin account independently so officer updates never wipe out admin credentials
  const localAdminTime = authoritativeAuthStore.admin?.updatedAt
    ? Date.parse(authoritativeAuthStore.admin.updatedAt) || 0
    : 0;
  const remoteAdminTime = remoteAuth.admin?.updatedAt
    ? Date.parse(remoteAuth.admin.updatedAt) || 0
    : 0;

  if (
    (!authoritativeAuthStore.admin?.credential && remoteAuth.admin?.credential) ||
    (remoteAuth.admin?.credential && remoteAdminTime > localAdminTime)
  ) {
    authoritativeAuthStore.admin = remoteAuth.admin;
    changed = true;
  }

  // 2. Merge each of the 6 Department Officer accounts independently
  for (const deptId of DEPARTMENT_IDS) {
    const localOff = authoritativeAuthStore.officers[deptId];
    const remoteOff = remoteAuth.officers[deptId];
    if (!remoteOff) continue;
    const localOffTime = localOff?.updatedAt ? Date.parse(localOff.updatedAt) || 0 : 0;
    const remoteOffTime = remoteOff.updatedAt ? Date.parse(remoteOff.updatedAt) || 0 : 0;

    if (
      (!localOff?.credential && remoteOff.credential) ||
      (remoteOff.credential && remoteOffTime > localOffTime) ||
      (!localOff?.credential && !remoteOff.credential && remoteOffTime > localOffTime)
    ) {
      authoritativeAuthStore.officers[deptId] = remoteOff;
      changed = true;
    }
  }

  const localStoreTime = authoritativeAuthStore.updatedAt
    ? Date.parse(authoritativeAuthStore.updatedAt) || 0
    : 0;
  const remoteStoreTime = remoteAuth.updatedAt ? Date.parse(remoteAuth.updatedAt) || 0 : 0;
  if (remoteStoreTime > localStoreTime) {
    authoritativeAuthStore.updatedAt = remoteAuth.updatedAt;
    changed = true;
  }

  if (changed) {
    persistLocalAuthStore();
  }
}

function ensureEnvAdminSyncedToStore(): boolean {
  const envPassword = getEnvAdminPassword();
  if (!envPassword) return false;
  if (
    authoritativeAuthStore.admin?.credential &&
    authoritativeAuthStore.admin.credential.algo === 'pbkdf2-sha256' &&
    verifyPasswordHash(envPassword, authoritativeAuthStore.admin.credential)
  ) {
    return false;
  }
  const nowIso = new Date().toISOString();
  authoritativeAuthStore.admin = {
    officerName:
      authoritativeAuthStore.admin?.officerName || 'Medical Officer I/C (PHC Bhada)',
    designation:
      authoritativeAuthStore.admin?.designation || 'MO I/C · NQAS Nodal Admin',
    credential: hashPassword(envPassword),
    authVersion: (authoritativeAuthStore.admin?.authVersion || 0) + 1,
    updatedAt: nowIso,
  };
  authoritativeAuthStore.updatedAt = nowIso;
  persistLocalAuthStore();
  return true;
}

let inFlightManifestSync: Promise<void> | null = null;
let pendingManifestSync = false;

async function syncManifestToGoogleDrive(): Promise<void> {
  if (inFlightManifestSync) {
    pendingManifestSync = true;
    await inFlightManifestSync;
    if (!pendingManifestSync) return;
  }

  inFlightManifestSync = (async () => {
    try {
      do {
        pendingManifestSync = false;
        authoritativeServerState.updatedAt = new Date().toISOString();
        const cleanLocks: DriveLockState = normalizeLockState({
          lockedPoints: authoritativeServerState.lockedPoints,
          lockedRecords: authoritativeServerState.lockedRecords,
          lockedFileIds: authoritativeServerState.lockedFileIds,
        });
        authoritativeServerState.lockedPoints = cleanLocks.lockedPoints;
        authoritativeServerState.lockedRecords = cleanLocks.lockedRecords;
        authoritativeServerState.lockedFileIds = cleanLocks.lockedFileIds;

        const baseMeta = embedLocksIntoRecordsMeta(
          stripAuthFromRecordsMeta(authoritativeServerState.recordsMeta),
          cleanLocks
        ) as unknown as Record<string, Record<string, unknown>>;
        // Persist salted password hashes & officer metadata inside Drive manifest
        // (stripped before sending any response to clients)
        authoritativeServerState.recordsMeta = {
          ...baseMeta,
          [AUTH_META_KEY]: authoritativeAuthStore as unknown as Record<string, unknown>,
        };

        const snapshot: DriveManifestState = JSON.parse(
          JSON.stringify(authoritativeServerState)
        );
        const manifestJson = JSON.stringify(snapshot);
        const base64Data = Buffer.from(manifestJson, 'utf-8').toString('base64');
        const res = await fetch(HARDCODED_APPS_SCRIPT_URL, {
          method: 'POST',
          redirect: 'follow',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8',
          },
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
        if (res.ok) {
          const json = (await res.json()) as Record<string, unknown>;
          if (json && json.ok && typeof json.fileId === 'string' && json.fileId.length > 5) {
            currentManifestFileId = json.fileId;
            persistPointerManifestId();
          }
        }
      } while (pendingManifestSync);
    } catch {
      // ignore transient manifest upload errors
    } finally {
      inFlightManifestSync = null;
    }
  })();

  await inFlightManifestSync;
}

async function hydrateFromRemoteGoogleDriveOnce(preferredManifestId?: string): Promise<void> {
  if (activeMutations > 0 || inFlightManifestSync || pendingManifestSync) {
    return;
  }

  try {
    const scriptRes = await fetch(
      `${HARDCODED_APPS_SCRIPT_URL}?action=listNqasFiles&_t=${Date.now()}`,
      {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
        signal: AbortSignal.timeout(4500),
      }
    );
    if (scriptRes.ok) {
      const scriptJson = (await scriptRes.json()) as {
        ok?: boolean;
        supportsListAndRead?: boolean;
        manifestFileId?: string;
        updatedAt?: string;
        filesByPoint?: Record<string, DriveSyncedFileMeta[]>;
        deletedFileIds?: string[];
        pointNotes?: Record<string, string>;
        recordsMeta?: DriveManifestState['recordsMeta'];
        lockedPoints?: Record<string, boolean>;
        lockedRecords?: Record<string, boolean>;
        lockedFileIds?: Record<string, boolean>;
      };
      if (
        scriptJson &&
        scriptJson.ok &&
        (scriptJson.supportsListAndRead || scriptJson.filesByPoint !== undefined)
      ) {
        if (activeMutations > 0 || inFlightManifestSync || pendingManifestSync) {
          return;
        }
        if (scriptJson.manifestFileId && scriptJson.manifestFileId.length > 5) {
          currentManifestFileId = scriptJson.manifestFileId;
        }

        const previousLocks: DriveLockState = hasHydratedFromDrive
          ? normalizeLockState({
              lockedPoints: authoritativeServerState.lockedPoints,
              lockedRecords: authoritativeServerState.lockedRecords,
              lockedFileIds: authoritativeServerState.lockedFileIds,
            })
          : normalizeLockState(undefined);

        let lockResolution = extractLocksFromManifestPayload(scriptJson, previousLocks);

        const manifestIdToRead =
          (scriptJson.manifestFileId && scriptJson.manifestFileId.length > 5
            ? scriptJson.manifestFileId
            : preferredManifestId && preferredManifestId.length > 5
            ? preferredManifestId
            : currentManifestFileId) || '';

        if (!lockResolution.hasAuthoritativeLocks && manifestIdToRead) {
          try {
            const manifestRes = await fetch(
              `${HARDCODED_APPS_SCRIPT_URL}?action=getNqasFile&fileId=${encodeURIComponent(
                manifestIdToRead
              )}&_t=${Date.now()}`,
              {
                method: 'GET',
                redirect: 'follow',
                cache: 'no-store',
                signal: AbortSignal.timeout(4500),
              }
            );
            if (manifestRes.ok) {
              const manifestFileJson = (await manifestRes.json()) as {
                ok?: boolean;
                trashed?: boolean;
                base64Data?: string;
                dataUrl?: string;
              };
              if (manifestFileJson.ok && !manifestFileJson.trashed) {
                const decoded = decodeBase64Utf8Json(
                  manifestFileJson.base64Data || manifestFileJson.dataUrl || ''
                );
                if (decoded) {
                  const recovered = extractLocksFromManifestPayload(
                    decoded as ManifestLockPayloadLike,
                    lockResolution.locks
                  );
                  if (recovered.hasAuthoritativeLocks) {
                    lockResolution = recovered;
                  }
                  const decodedRecordsMeta = (
                    decoded as { recordsMeta?: Record<string, Record<string, unknown>> }
                  ).recordsMeta;
                  if (decodedRecordsMeta) {
                    mergeHydratedAuthStore(decodedRecordsMeta);
                  }
                }
              }
            }
          } catch {
            // ignore fallback manifest read errors
          }
        }

        if (activeMutations > 0 || inFlightManifestSync || pendingManifestSync) {
          return;
        }

        if (scriptJson.recordsMeta) {
          mergeHydratedAuthStore(scriptJson.recordsMeta);
        }

        authoritativeServerState = {
          version: 1,
          updatedAt: scriptJson.updatedAt || new Date().toISOString(),
          filesByPoint: scriptJson.filesByPoint || {},
          deletedFileIds: scriptJson.deletedFileIds || [],
          pointNotes: scriptJson.pointNotes || {},
          recordsMeta: stripAuthFromRecordsMeta(scriptJson.recordsMeta || {}),
          lockedPoints: lockResolution.locks.lockedPoints,
          lockedRecords: lockResolution.locks.lockedRecords,
          lockedFileIds: lockResolution.locks.lockedFileIds,
        };
        hasHydratedFromDrive = true;
        pruneMemoryCacheToActiveFiles();
        persistPointerManifestId();
        return;
      }
    }
  } catch {
    // ignore Apps Script list check errors
  }

  if (hasHydratedFromDrive) return;
  const targetId =
    preferredManifestId && preferredManifestId.length > 5
      ? preferredManifestId
      : currentManifestFileId;
  if (!targetId) return;
  try {
    const driveUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(
      targetId
    )}`;
    const res = await fetch(driveUrl, {
      redirect: 'follow',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return;
    const text = await res.text();
    const parsed = JSON.parse(text) as Partial<DriveManifestState>;
    const fallbackLocks = extractLocksFromManifestPayload(parsed);
    if (parsed.recordsMeta) {
      mergeHydratedAuthStore(parsed.recordsMeta);
    }
    authoritativeServerState = {
      version: 1,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      filesByPoint: parsed.filesByPoint || {},
      deletedFileIds: parsed.deletedFileIds || [],
      pointNotes: parsed.pointNotes || {},
      recordsMeta: stripAuthFromRecordsMeta(parsed.recordsMeta || {}),
      lockedPoints: fallbackLocks.locks.lockedPoints,
      lockedRecords: fallbackLocks.locks.lockedRecords,
      lockedFileIds: fallbackLocks.locks.lockedFileIds,
    };
    hasHydratedFromDrive = true;
    pruneMemoryCacheToActiveFiles();
    persistPointerManifestId();
  } catch {
    // ignore remote hydration errors
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  let lastRemoteHydrateAt = 0;

  // ==================== AUTH & OFFICER ISOLATION ROUTES ====================

  // GET /api/auth/status -> Public status check for Login vs First-Run Setup
  app.get('/api/auth/status', async (_req, res) => {
    try {
      if (!hasHydratedFromDrive || Date.now() - lastRemoteHydrateAt > 5000) {
        await hydrateFromRemoteGoogleDriveOnce();
        lastRemoteHydrateAt = Date.now();
      }
      if (ensureEnvAdminSyncedToStore()) {
        void syncManifestToGoogleDrive();
      }
      const configuredDepartments = DEPARTMENT_IDS.filter((deptId) =>
        Boolean(authoritativeAuthStore.officers[deptId]?.credential)
      );
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        needsSetup: isAuthSetupRequired(),
        envAdminOverride: getEnvAdminPassword().length > 0,
        officersConfiguredCount: configuredDepartments.length,
        configuredDepartments,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Auth status error',
      });
    }
  });

  // POST /api/auth/setup -> One-time First-Run Admin Claim & Optional Department Officer Password Setup
  app.post('/api/auth/setup', async (req, res) => {
    activeMutations++;
    try {
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      if (!isAuthSetupRequired()) {
        res.status(403).json({
          ok: false,
          error: 'Admin setup is already completed. Please sign in with your password.',
        });
        return;
      }

      const { adminName, adminDesignation, adminPassword, officers } = req.body as {
        adminName?: string;
        adminDesignation?: string;
        adminPassword?: string;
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
      };

      if (
        typeof adminPassword !== 'string' ||
        adminPassword.length < 4 ||
        adminPassword.length > 128
      ) {
        res.status(400).json({
          ok: false,
          error: 'MO I/C Admin password must be between 4 and 128 characters.',
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const nextAdmin: StoredAdminAccount = {
        officerName:
          typeof adminName === 'string' && adminName.trim()
            ? adminName.trim().slice(0, 80)
            : 'Medical Officer I/C (PHC Bhada)',
        designation:
          typeof adminDesignation === 'string' && adminDesignation.trim()
            ? adminDesignation.trim().slice(0, 80)
            : 'MO I/C · NQAS Nodal Admin',
        credential: hashPassword(adminPassword),
        authVersion: 1,
        updatedAt: nowIso,
      };

      const nextOfficers = createDefaultOfficersMap();
      for (const deptId of DEPARTMENT_IDS) {
        const existingOff = authoritativeAuthStore.officers[deptId];
        if (existingOff) {
          nextOfficers[deptId] = { ...existingOff };
        }
      }
      if (officers && typeof officers === 'object') {
        for (const deptId of DEPARTMENT_IDS) {
          const cfg = officers[deptId];
          if (!cfg || typeof cfg !== 'object') continue;
          if (typeof cfg.officerName === 'string' && cfg.officerName.trim()) {
            nextOfficers[deptId].officerName = cfg.officerName.trim().slice(0, 80);
          }
          if (typeof cfg.designation === 'string' && cfg.designation.trim()) {
            nextOfficers[deptId].designation = cfg.designation.trim().slice(0, 80);
          }
          if (typeof cfg.password === 'string' && cfg.password.trim().length > 0) {
            if (cfg.password.length < 4 || cfg.password.length > 128) {
              res.status(400).json({
                ok: false,
                error: `Department (${deptId.toUpperCase()}) password must be between 4 and 128 characters.`,
              });
              return;
            }
            nextOfficers[deptId].credential = hashPassword(cfg.password);
            nextOfficers[deptId].updatedAt = nowIso;
          }
        }
      }

      authoritativeAuthStore = {
        version: 1,
        updatedAt: nowIso,
        admin: nextAdmin,
        officers: nextOfficers,
      };
      persistLocalAuthStore();
      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      const token = signSessionToken({
        username: 'admin',
        role: 'admin',
        departmentId: 'all',
        officerName: nextAdmin.officerName,
        designation: nextAdmin.designation,
        authVersion: nextAdmin.authVersion,
      });

      res.json({
        ok: true,
        token,
        user: {
          username: 'admin',
          role: 'admin',
          departmentId: 'all',
          officerName: nextAdmin.officerName,
          designation: nextAdmin.designation,
        },
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Setup failed',
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  // POST /api/auth/login -> Password login for MO I/C Admin or any of the 6 Department Officers
  app.post('/api/auth/login', async (req, res) => {
    try {
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }

      const { username, password } = req.body as { username?: string; password?: string };
      const normalizedUsername =
        typeof username === 'string' ? username.trim().toLowerCase() : '';
      if (!normalizedUsername || typeof password !== 'string' || password.length === 0) {
        res.status(400).json({
          ok: false,
          error: 'कृपया युजरनेम आणि पासवर्ड प्रविष्ट करा (Please enter username and password).',
        });
        return;
      }

      const rateKey = `${req.ip || 'local'}:${normalizedUsername}`;
      if (!checkLoginRateLimit(rateKey)) {
        res.status(429).json({
          ok: false,
          error: 'Too many failed login attempts. Please wait a few minutes and try again.',
        });
        return;
      }

      if (normalizedUsername === 'admin') {
        const envPassword = getEnvAdminPassword();
        let valid = false;
        if (
          authoritativeAuthStore.admin?.credential &&
          verifyPasswordHash(password, authoritativeAuthStore.admin.credential)
        ) {
          valid = true;
        } else if (envPassword.length > 0 && verifyPlaintextConstantTime(password, envPassword)) {
          valid = true;
        } else if (!authoritativeAuthStore.admin?.credential && envPassword.length === 0) {
          res.status(403).json({
            ok: false,
            error: 'Admin password has not been set up yet. Complete first-run setup first.',
          });
          return;
        }

        if (!valid) {
          recordFailedLogin(rateKey);
          res.status(401).json({
            ok: false,
            error: 'चुकीचा पासवर्ड (Invalid admin password).',
          });
          return;
        }

        clearFailedLogin(rateKey);
        // Always ensure the verified Admin password is saved in Google Drive as a PBKDF2-SHA256 hash
        // so both AI Studio and GitHub Pages share the exact same Admin login credential.
        const needsDriveAdminSync =
          !authoritativeAuthStore.admin?.credential ||
          authoritativeAuthStore.admin.credential.algo !== 'pbkdf2-sha256' ||
          !verifyPasswordHash(password, authoritativeAuthStore.admin.credential);
        if (needsDriveAdminSync) {
          const nowIso = new Date().toISOString();
          authoritativeAuthStore.admin = {
            officerName:
              authoritativeAuthStore.admin?.officerName || 'Medical Officer I/C (PHC Bhada)',
            designation:
              authoritativeAuthStore.admin?.designation || 'MO I/C · NQAS Nodal Admin',
            credential: hashPassword(password),
            authVersion: authoritativeAuthStore.admin?.authVersion || 1,
            updatedAt: nowIso,
          };
          authoritativeAuthStore.updatedAt = nowIso;
          persistLocalAuthStore();
          await syncManifestToGoogleDrive();
          lastRemoteHydrateAt = Date.now();
        }
        const officerName =
          authoritativeAuthStore.admin?.officerName || 'Medical Officer I/C (PHC Bhada)';
        const designation =
          authoritativeAuthStore.admin?.designation || 'MO I/C · NQAS Nodal Admin';
        const authVersion = authoritativeAuthStore.admin?.authVersion || 1;

        const token = signSessionToken({
          username: 'admin',
          role: 'admin',
          departmentId: 'all',
          officerName,
          designation,
          authVersion,
        });

        res.json({
          ok: true,
          token,
          user: {
            username: 'admin',
            role: 'admin',
            departmentId: 'all',
            officerName,
            designation,
          },
        });
        return;
      }

      if (!isValidDepartmentId(normalizedUsername)) {
        recordFailedLogin(rateKey);
        res.status(401).json({
          ok: false,
          error: 'चुकीचा युजरनेम किंवा पासवर्ड (Invalid username or password).',
        });
        return;
      }

      const officer = authoritativeAuthStore.officers[normalizedUsername];
      if (!officer || !officer.active) {
        recordFailedLogin(rateKey);
        res.status(403).json({
          ok: false,
          error:
            'या विभागाचे लॉगिन निष्क्रिय केले आहे. कृपया MO I/C (Admin) शी संपर्क साधा.',
        });
        return;
      }
      if (!officer.credential) {
        res.status(403).json({
          ok: false,
          error:
            'या विभागाचा पासवर्ड अद्याप सेट केलेला नाही. कृपया MO I/C (Admin) कडून पासवर्ड सेट करून घ्या.',
        });
        return;
      }

      if (!verifyPasswordHash(password, officer.credential)) {
        recordFailedLogin(rateKey);
        res.status(401).json({
          ok: false,
          error: 'चुकीचा पासवर्ड (Invalid department password).',
        });
        return;
      }

      clearFailedLogin(rateKey);
      // Transparently upgrade legacy scrypt officer hash to cross-platform PBKDF2-SHA256
      if (officer.credential && officer.credential.algo !== 'pbkdf2-sha256') {
        const nowIso = new Date().toISOString();
        officer.credential = hashPassword(password);
        officer.updatedAt = nowIso;
        authoritativeAuthStore.updatedAt = nowIso;
        persistLocalAuthStore();
        void syncManifestToGoogleDrive();
      }
      const token = signSessionToken({
        username: officer.username,
        role: 'officer',
        departmentId: officer.departmentId,
        officerName: officer.officerName,
        designation: officer.designation,
        authVersion: officer.authVersion,
      });

      res.json({
        ok: true,
        token,
        user: {
          username: officer.username,
          role: 'officer',
          departmentId: officer.departmentId,
          officerName: officer.officerName,
          designation: officer.designation,
        },
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Login failed',
      });
    }
  });

  // POST /api/auth/logout -> Revokes current session token
  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.authUser?.jti) {
      revokedTokenIds.add(req.authUser.jti);
    }
    res.json({ ok: true });
  });

  // GET /api/auth/me -> Returns currently authenticated user profile
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const u = req.authUser!;
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      user: {
        username: u.username,
        role: u.role,
        departmentId: u.departmentId,
        officerName: u.officerName,
        designation: u.designation,
      },
    });
  });

  // GET /api/auth/officers -> Admin-only list of all 6 department officer accounts (never includes hashes)
  app.get('/api/auth/officers', requireAuth, requireAdmin, (_req, res) => {
    const officers = DEPARTMENT_IDS.map((deptId) =>
      serializeOfficerSummary(authoritativeAuthStore.officers[deptId])
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, officers });
  });

  // POST /api/auth/officers/:departmentId -> Admin-only update of officer name/designation/status/password
  app.post(
    '/api/auth/officers/:departmentId',
    requireAuth,
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      activeMutations++;
      try {
        const deptParam = String(req.params.departmentId || '').toLowerCase();
        if (!isValidDepartmentId(deptParam)) {
          res.status(400).json({ ok: false, error: 'Invalid department ID.' });
          return;
        }
        const { officerName, designation, active, newPassword } = req.body as {
          officerName?: string;
          designation?: string;
          active?: boolean;
          newPassword?: string;
        };

        const existing = authoritativeAuthStore.officers[deptParam];
        const nowIso = new Date().toISOString();
        let nextAuthVersion = existing.authVersion;
        let nextCredential = existing.credential;

        if (typeof newPassword === 'string' && newPassword.length > 0) {
          if (newPassword.length < 4 || newPassword.length > 128) {
            res.status(400).json({
              ok: false,
              error: 'Password must be between 4 and 128 characters.',
            });
            return;
          }
          nextCredential = hashPassword(newPassword);
          nextAuthVersion += 1;
        }

        const nextActive = typeof active === 'boolean' ? active : existing.active;
        if (!nextActive && existing.active) {
          nextAuthVersion += 1;
        }

        const updated: StoredOfficerAccount = {
          ...existing,
          officerName:
            typeof officerName === 'string' && officerName.trim()
              ? officerName.trim().slice(0, 80)
              : existing.officerName,
          designation:
            typeof designation === 'string' && designation.trim()
              ? designation.trim().slice(0, 80)
              : existing.designation,
          active: nextActive,
          credential: nextCredential,
          authVersion: nextAuthVersion,
          updatedAt: nowIso,
        };

        authoritativeAuthStore.officers[deptParam] = updated;
        authoritativeAuthStore.updatedAt = nowIso;
        persistLocalAuthStore();
        await syncManifestToGoogleDrive();
        lastRemoteHydrateAt = Date.now();

        res.json({
          ok: true,
          officer: serializeOfficerSummary(updated),
        });
      } catch (err) {
        res.status(500).json({
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to update officer account',
        });
      } finally {
        activeMutations = Math.max(0, activeMutations - 1);
      }
    }
  );

  // POST /api/auth/change-password -> Authenticated user updates their own password
  app.post('/api/auth/change-password', requireAuth, async (req: AuthenticatedRequest, res) => {
    activeMutations++;
    try {
      const user = req.authUser!;
      const { currentPassword, newPassword } = req.body as {
        currentPassword?: string;
        newPassword?: string;
      };

      if (
        typeof currentPassword !== 'string' ||
        typeof newPassword !== 'string' ||
        newPassword.length < 4 ||
        newPassword.length > 128
      ) {
        res.status(400).json({
          ok: false,
          error: 'New password must be between 4 and 128 characters.',
        });
        return;
      }

      const nowIso = new Date().toISOString();

      if (user.role === 'admin') {
        const envPassword = getEnvAdminPassword();
        const matchesStored =
          Boolean(authoritativeAuthStore.admin?.credential) &&
          verifyPasswordHash(currentPassword, authoritativeAuthStore.admin!.credential!);
        const matchesEnv =
          envPassword.length > 0 && verifyPlaintextConstantTime(currentPassword, envPassword);

        if (!matchesStored && !matchesEnv) {
          res.status(401).json({
            ok: false,
            error: 'Current password is incorrect.',
          });
          return;
        }

        authoritativeAuthStore.admin = {
          officerName:
            authoritativeAuthStore.admin?.officerName || 'Medical Officer I/C (PHC Bhada)',
          designation:
            authoritativeAuthStore.admin?.designation || 'MO I/C · NQAS Nodal Admin',
          credential: hashPassword(newPassword),
          authVersion: (authoritativeAuthStore.admin?.authVersion || 1) + 1,
          updatedAt: nowIso,
        };
        authoritativeAuthStore.updatedAt = nowIso;
        persistLocalAuthStore();
        await syncManifestToGoogleDrive();
        lastRemoteHydrateAt = Date.now();

        const newToken = signSessionToken({
          username: 'admin',
          role: 'admin',
          departmentId: 'all',
          officerName: authoritativeAuthStore.admin.officerName,
          designation: authoritativeAuthStore.admin.designation,
          authVersion: authoritativeAuthStore.admin.authVersion,
        });

        res.json({
          ok: true,
          token: newToken,
          user: {
            username: 'admin',
            role: 'admin',
            departmentId: 'all',
            officerName: authoritativeAuthStore.admin.officerName,
            designation: authoritativeAuthStore.admin.designation,
          },
        });
        return;
      }

      if (!isValidDepartmentId(user.departmentId)) {
        res.status(403).json({ ok: false, error: 'Invalid department session.' });
        return;
      }
      const officer = authoritativeAuthStore.officers[user.departmentId];
      if (!officer?.credential || !verifyPasswordHash(currentPassword, officer.credential)) {
        res.status(401).json({
          ok: false,
          error: 'Current password is incorrect.',
        });
        return;
      }

      officer.credential = hashPassword(newPassword);
      officer.authVersion += 1;
      officer.updatedAt = nowIso;
      authoritativeAuthStore.updatedAt = nowIso;
      persistLocalAuthStore();
      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      const newToken = signSessionToken({
        username: officer.username,
        role: 'officer',
        departmentId: officer.departmentId,
        officerName: officer.officerName,
        designation: officer.designation,
        authVersion: officer.authVersion,
      });

      res.json({
        ok: true,
        token: newToken,
        user: {
          username: officer.username,
          role: 'officer',
          departmentId: officer.departmentId,
          officerName: officer.officerName,
          designation: officer.designation,
        },
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to change password',
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  // ==================== AUTHENTICATED & ISOLATED DRIVE ROUTES ====================

  // GET /api/drive/state -> Strictly returns ONLY the authenticated officer's department (or all 6 for MO I/C Admin)
  app.get('/api/drive/state', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.authUser!;
      const preferredManifestId =
        typeof req.query.manifestFileId === 'string' ? req.query.manifestFileId : undefined;
      const forceSync = req.query.forceSync === '1';
      const now = Date.now();

      if (forceSync || !hasHydratedFromDrive || now - lastRemoteHydrateAt > 2500) {
        await hydrateFromRemoteGoogleDriveOnce(preferredManifestId);
        lastRemoteHydrateAt = Date.now();
      }

      const deletedSet = new Set<string>(authoritativeServerState.deletedFileIds || []);
      const hydratedFilesByPoint: Record<
        string,
        Array<DriveSyncedFileMeta & { dataUrl: string }>
      > = {};

      const pointIds = Object.keys(authoritativeServerState.filesByPoint || {});
      for (const pointId of pointIds) {
        const pointDept = resolveDepartmentForPointId(pointId);
        if (user.role === 'officer' && pointDept !== user.departmentId) {
          continue;
        }
        const list = authoritativeServerState.filesByPoint[pointId] || [];
        const validItems: Array<DriveSyncedFileMeta & { dataUrl: string }> = [];
        for (const item of list) {
          const fileId = item.driveFileId || item.id;
          if (!fileId || deletedSet.has(fileId)) continue;
          validItems.push({
            ...item,
            id: fileId,
            driveFileId: fileId,
            storageLocation: 'cloud-drive',
            remoteUrl:
              item.remoteUrl || `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`,
            dataUrl: `/api/drive/file/${encodeURIComponent(
              fileId
            )}?mimeType=${encodeURIComponent(item.mimeType)}&name=${encodeURIComponent(
              item.name
            )}`,
          });
        }
        if (validItems.length > 0) {
          hydratedFilesByPoint[pointId] = validItems;
        }
      }

      const scopedRecordsMeta = filterRecordsMetaForUser(
        authoritativeServerState.recordsMeta || {},
        user
      );
      const scopedPointNotes = filterPointMapForUser(
        authoritativeServerState.pointNotes || {},
        user
      );
      const scopedLockedPoints = filterPointMapForUser(
        authoritativeServerState.lockedPoints || {},
        user
      );
      const scopedLockedRecords = filterRecordLockMapForUser(
        authoritativeServerState.lockedRecords || {},
        user
      );
      const scopedLockedFileIds = filterFileLockMapForUser(
        authoritativeServerState.lockedFileIds || {},
        user
      );

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        manifestFileId: currentManifestFileId,
        updatedAt: authoritativeServerState.updatedAt || new Date().toISOString(),
        filesByPoint: hydratedFilesByPoint,
        deletedFileIds: authoritativeServerState.deletedFileIds || [],
        recordsMeta: scopedRecordsMeta,
        pointNotes: scopedPointNotes,
        lockedPoints: scopedLockedPoints,
        lockedRecords: scopedLockedRecords,
        lockedFileIds: scopedLockedFileIds,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // POST /api/drive/upload -> Enforces department ownership before uploading to Drive
  app.post('/api/drive/upload', requireAuth, async (req: AuthenticatedRequest, res) => {
    activeMutations++;
    try {
      const user = req.authUser!;
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const {
        pointId,
        recordNo,
        rrNo,
        fileName,
        mimeType,
        sizeBytes,
        dataUrl,
      } = req.body as {
        pointId: string;
        recordNo: string;
        rrNo: string;
        fileName: string;
        mimeType: 'application/pdf' | 'image/png' | 'image/jpeg';
        sizeBytes?: number;
        dataUrl: string;
      };

      if (!pointId || !dataUrl || !fileName) {
        res.status(400).json({ ok: false, error: 'Missing required file upload parameters.' });
        return;
      }

      const targetDept = resolveDepartmentForPointId(pointId);
      if (!targetDept) {
        res.status(400).json({ ok: false, error: 'Unknown NQAS checklist point ID.' });
        return;
      }
      if (!canUserAccessDepartment(user, targetDept)) {
        res.status(403).json({
          ok: false,
          error:
            'तुम्हाला इतर विभागातील मुद्द्यांवर फाईल अपलोड करण्याची परवानगी नाही (Access denied for this department).',
        });
        return;
      }

      if (authoritativeServerState.lockedPoints?.[pointId]) {
        res.status(403).json({
          ok: false,
          locked: true,
          error: 'हा मुद्दा लॉक केलेला आहे. अपलोड करण्यासाठी आधी अनलॉक करा.',
        });
        return;
      }

      const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const standardizedName = `NQAS2026_${targetDept.toUpperCase()}_${(
        recordNo || 'Record'
      ).replace(/\s+/g, '_')}_${rrNo || 'RR'}_${fileName}`;

      const uploadRes = await fetch(HARDCODED_APPS_SCRIPT_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify({
          action: 'uploadNqasFile',
          recordNo: recordNo || 'General',
          rrNo: rrNo || '',
          fileName: standardizedName,
          mimeType: mimeType || 'application/pdf',
          base64Data,
        }),
      });

      const uploadJson = (await uploadRes.json()) as Record<string, unknown>;
      if (!uploadJson || !uploadJson.ok || typeof uploadJson.fileId !== 'string') {
        res.status(502).json({
          ok: false,
          error: String(
            (uploadJson && uploadJson.error) || 'Failed to upload file to Google Drive.'
          ),
        });
        return;
      }

      const driveFileId = uploadJson.fileId;
      try {
        memoryFileBufferCache.set(driveFileId, {
          buffer: Buffer.from(base64Data, 'base64'),
          mimeType: mimeType || 'application/pdf',
          fileName,
        });
      } catch {
        // ignore cache error
      }
      const newMeta: DriveSyncedFileMeta = {
        id: driveFileId,
        driveFileId,
        pointId,
        recordNo: recordNo || 'General',
        rrNo: rrNo || '',
        name: fileName,
        mimeType: mimeType || 'application/pdf',
        sizeBytes: sizeBytes || Math.round(base64Data.length * 0.75),
        uploadedAt: new Date().toISOString(),
        storageLocation: 'cloud-drive',
        remoteUrl:
          typeof uploadJson.viewUrl === 'string' ? uploadJson.viewUrl : undefined,
      };

      authoritativeServerState.filesByPoint = authoritativeServerState.filesByPoint || {};
      const existingForPoint = (authoritativeServerState.filesByPoint[pointId] || []).filter(
        (f) => f.id !== driveFileId && f.driveFileId !== driveFileId
      );
      authoritativeServerState.filesByPoint[pointId] = [...existingForPoint, newMeta];
      authoritativeServerState.deletedFileIds = (
        authoritativeServerState.deletedFileIds || []
      ).filter((id) => id !== driveFileId);

      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      res.json({
        ok: true,
        file: {
          ...newMeta,
          dataUrl: `/api/drive/file/${encodeURIComponent(
            driveFileId
          )}?mimeType=${encodeURIComponent(newMeta.mimeType)}&name=${encodeURIComponent(
            newMeta.name
          )}`,
        },
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  // GET /api/drive/file/:fileId -> Enforces department ownership before streaming evidence binary
  app.get('/api/drive/file/:fileId', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.authUser!;
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const { fileId } = req.params;
      if ((authoritativeServerState.deletedFileIds || []).includes(fileId)) {
        res.status(404).json({ ok: false, error: 'File was deleted from Google Drive.' });
        return;
      }

      const owningPointId = findOwningPointIdForFile(fileId);
      if (user.role === 'officer') {
        const fileDept = owningPointId ? resolveDepartmentForPointId(owningPointId) : null;
        if (!fileDept || fileDept !== user.departmentId) {
          res.status(403).json({
            ok: false,
            error: 'तुम्हाला इतर विभागातील फाईल पाहण्याची परवानगी नाही.',
          });
          return;
        }
      }

      const cached = memoryFileBufferCache.get(fileId);
      const mimeType =
        (typeof req.query.mimeType === 'string' && req.query.mimeType) ||
        cached?.mimeType ||
        'application/octet-stream';
      const fileName =
        (typeof req.query.name === 'string' && req.query.name) ||
        cached?.fileName ||
        `${fileId}`;

      let buffer: Buffer | null = cached ? cached.buffer : null;

      if (!buffer) {
        try {
          const scriptRes = await fetch(
            `${HARDCODED_APPS_SCRIPT_URL}?action=getNqasFile&fileId=${encodeURIComponent(fileId)}`,
            { method: 'GET', redirect: 'follow', cache: 'no-store' }
          );
          if (scriptRes.ok) {
            const scriptJson = (await scriptRes.json()) as {
              ok?: boolean;
              trashed?: boolean;
              base64Data?: string;
            };
            if (scriptJson.trashed) {
              memoryFileBufferCache.delete(fileId);
              res.status(404).json({ ok: false, error: 'File was deleted in Google Drive.' });
              return;
            }
            if (scriptJson.ok && scriptJson.base64Data) {
              buffer = Buffer.from(scriptJson.base64Data, 'base64');
              memoryFileBufferCache.set(fileId, { buffer, mimeType, fileName });
            }
          }
        } catch {
          // fall through to direct Drive download
        }
      }

      if (!buffer) {
        const driveDownloadUrl = `https://drive.google.com/uc?export=download&id=${encodeURIComponent(
          fileId
        )}`;
        const driveRes = await fetch(driveDownloadUrl, { redirect: 'follow' });
        const driveContentType = driveRes.headers.get('content-type') || '';

        if (!driveRes.ok || (driveContentType.includes('text/html') && !mimeType.includes('html'))) {
          res.status(404).json({
            ok: false,
            error: `Could not fetch file ${fileId} from Google Drive (${driveRes.status})`,
          });
          return;
        }

        const arrayBuf = await driveRes.arrayBuffer();
        buffer = Buffer.from(arrayBuf);
        memoryFileBufferCache.set(fileId, { buffer, mimeType, fileName });
      }

      if (req.query.format === 'dataUrl') {
        const base64 = buffer.toString('base64');
        res.json({
          ok: true,
          fileId,
          mimeType,
          dataUrl: `data:${mimeType};base64,${base64}`,
        });
        return;
      }

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`
      );
      res.send(buffer);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // DELETE /api/drive/file/:fileId -> Enforces department ownership & lock checks before deleting
  app.delete('/api/drive/file/:fileId', requireAuth, async (req: AuthenticatedRequest, res) => {
    activeMutations++;
    try {
      const user = req.authUser!;
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const { fileId } = req.params;
      const authoritativePointId = findOwningPointIdForFile(fileId);
      const queryPointId = typeof req.query.pointId === 'string' ? req.query.pointId : '';
      const pointId = authoritativePointId || queryPointId;

      const targetDept = pointId ? resolveDepartmentForPointId(pointId) : null;
      if (user.role === 'officer') {
        if (!authoritativePointId || !targetDept || targetDept !== user.departmentId) {
          res.status(403).json({
            ok: false,
            error: 'तुम्हाला इतर विभागातील फाईल डिलीट करण्याची परवानगी नाही.',
          });
          return;
        }
      }

      if (
        authoritativeServerState.lockedFileIds?.[fileId] ||
        (pointId && authoritativeServerState.lockedPoints?.[pointId])
      ) {
        res.status(403).json({
          ok: false,
          locked: true,
          error: 'ही फाईल किंवा मुद्दा लॉक केलेला आहे. डिलीट करण्यासाठी आधी अनलॉक करा.',
        });
        return;
      }

      memoryFileBufferCache.delete(fileId);

      try {
        await fetch(HARDCODED_APPS_SCRIPT_URL, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'deleteNqasFile',
            fileId,
          }),
        });
      } catch {
        // ignore network errors
      }

      authoritativeServerState.filesByPoint = authoritativeServerState.filesByPoint || {};
      if (pointId && authoritativeServerState.filesByPoint[pointId]) {
        authoritativeServerState.filesByPoint[pointId] = authoritativeServerState.filesByPoint[
          pointId
        ].filter((f) => f.id !== fileId && f.driveFileId !== fileId);
        if (authoritativeServerState.filesByPoint[pointId].length === 0) {
          delete authoritativeServerState.filesByPoint[pointId];
        }
      } else if (user.role === 'admin') {
        for (const pid of Object.keys(authoritativeServerState.filesByPoint)) {
          authoritativeServerState.filesByPoint[pid] = (
            authoritativeServerState.filesByPoint[pid] || []
          ).filter((f) => f.id !== fileId && f.driveFileId !== fileId);
          if (authoritativeServerState.filesByPoint[pid].length === 0) {
            delete authoritativeServerState.filesByPoint[pid];
          }
        }
      }
      const deletedSet = new Set<string>(authoritativeServerState.deletedFileIds || []);
      deletedSet.add(fileId);
      authoritativeServerState.deletedFileIds = Array.from(deletedSet);

      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      res.json({ ok: true, deletedFileId: fileId });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  // POST /api/drive/point-note -> Enforces department ownership before saving point note
  app.post('/api/drive/point-note', requireAuth, async (req: AuthenticatedRequest, res) => {
    activeMutations++;
    try {
      const user = req.authUser!;
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const { pointId, note } = req.body as {
        pointId: string;
        note: string;
      };
      if (!pointId) {
        res.status(400).json({ ok: false, error: 'Missing pointId' });
        return;
      }
      const targetDept = resolveDepartmentForPointId(pointId);
      if (!targetDept) {
        res.status(400).json({ ok: false, error: 'Unknown checklist pointId' });
        return;
      }
      if (!canUserAccessDepartment(user, targetDept)) {
        res.status(403).json({
          ok: false,
          error: 'तुम्हाला इतर विभागातील नोंदी बदलण्याची परवानगी नाही.',
        });
        return;
      }
      if (authoritativeServerState.lockedPoints?.[pointId]) {
        res.status(403).json({
          ok: false,
          locked: true,
          error: 'हा मुद्दा लॉक केलेला आहे. माहिती बदलण्यासाठी आधी अनलॉक करा.',
        });
        return;
      }
      authoritativeServerState.pointNotes = authoritativeServerState.pointNotes || {};
      const trimmed = (note || '').trim();
      if (trimmed) {
        authoritativeServerState.pointNotes[pointId] = trimmed;
      } else {
        delete authoritativeServerState.pointNotes[pointId];
      }
      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      res.json({
        ok: true,
        pointNotes: filterPointMapForUser(authoritativeServerState.pointNotes, user),
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  // POST /api/drive/records-meta -> Enforces department ownership before updating Misal Cover metadata
  app.post('/api/drive/records-meta', requireAuth, async (req: AuthenticatedRequest, res) => {
    activeMutations++;
    try {
      const user = req.authUser!;
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const { recordNo, updates } = req.body as {
        recordNo: string;
        updates: {
          department?: string;
          fileNo?: string;
          startDate?: string;
          endDate?: string;
          year?: string;
        };
      };

      if (!recordNo || !updates || recordNo.startsWith('__')) {
        res.status(400).json({ ok: false, error: 'Invalid recordNo or updates' });
        return;
      }
      const targetDept = resolveDepartmentForRecordNo(recordNo);
      if (!targetDept) {
        res.status(400).json({ ok: false, error: 'Unknown Misal Cover recordNo' });
        return;
      }
      if (!canUserAccessDepartment(user, targetDept)) {
        res.status(403).json({
          ok: false,
          error: 'तुम्हाला इतर विभागातील मिसल कव्हर बदलण्याची परवानगी नाही.',
        });
        return;
      }
      if (authoritativeServerState.lockedRecords?.[recordNo]) {
        res.status(403).json({
          ok: false,
          locked: true,
          error: 'हे मिसल कव्हर रेकॉर्ड लॉक केलेले आहे.',
        });
        return;
      }

      const safeUpdates: Record<string, string> = {};
      if (typeof updates.department === 'string') safeUpdates.department = updates.department.slice(0, 120);
      if (typeof updates.fileNo === 'string') safeUpdates.fileNo = updates.fileNo.slice(0, 80);
      if (typeof updates.startDate === 'string') safeUpdates.startDate = updates.startDate.slice(0, 40);
      if (typeof updates.endDate === 'string') safeUpdates.endDate = updates.endDate.slice(0, 40);
      if (typeof updates.year === 'string') safeUpdates.year = updates.year.slice(0, 12);

      authoritativeServerState.recordsMeta = stripAuthFromRecordsMeta(
        authoritativeServerState.recordsMeta || {}
      );
      authoritativeServerState.recordsMeta[recordNo] = {
        ...(authoritativeServerState.recordsMeta[recordNo] || {}),
        ...safeUpdates,
      };

      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      res.json({
        ok: true,
        recordsMeta: filterRecordsMetaForUser(authoritativeServerState.recordsMeta, user),
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  // POST /api/drive/locks -> Enforces department ownership before toggling data locks
  app.post('/api/drive/locks', requireAuth, async (req: AuthenticatedRequest, res) => {
    activeMutations++;
    try {
      const user = req.authUser!;
      if (!hasHydratedFromDrive) {
        await hydrateFromRemoteGoogleDriveOnce();
      }
      const { targetType, targetId, locked } = req.body as {
        targetType: 'point' | 'record' | 'file';
        targetId: string;
        locked: boolean;
      };

      if (!targetType || !targetId || typeof locked !== 'boolean') {
        res.status(400).json({ ok: false, error: 'Missing targetType, targetId, or locked' });
        return;
      }

      let targetDept: DepartmentId | null = null;
      if (targetType === 'point') {
        targetDept = resolveDepartmentForPointId(targetId);
      } else if (targetType === 'record') {
        targetDept = resolveDepartmentForRecordNo(targetId);
      } else if (targetType === 'file') {
        const owningPointId = findOwningPointIdForFile(targetId);
        targetDept = owningPointId ? resolveDepartmentForPointId(owningPointId) : null;
      } else {
        res.status(400).json({ ok: false, error: 'Invalid targetType' });
        return;
      }

      if (!targetDept || !canUserAccessDepartment(user, targetDept)) {
        res.status(403).json({
          ok: false,
          error: 'तुम्हाला इतर विभागातील लॉक बदलण्याची परवानगी नाही.',
        });
        return;
      }

      authoritativeServerState.lockedPoints = authoritativeServerState.lockedPoints || {};
      authoritativeServerState.lockedRecords = authoritativeServerState.lockedRecords || {};
      authoritativeServerState.lockedFileIds = authoritativeServerState.lockedFileIds || {};

      if (targetType === 'point') {
        if (locked) authoritativeServerState.lockedPoints[targetId] = true;
        else delete authoritativeServerState.lockedPoints[targetId];
      } else if (targetType === 'record') {
        if (locked) authoritativeServerState.lockedRecords[targetId] = true;
        else delete authoritativeServerState.lockedRecords[targetId];
      } else if (targetType === 'file') {
        if (locked) authoritativeServerState.lockedFileIds[targetId] = true;
        else delete authoritativeServerState.lockedFileIds[targetId];
      }

      await syncManifestToGoogleDrive();
      lastRemoteHydrateAt = Date.now();

      res.json({
        ok: true,
        lockedPoints: filterPointMapForUser(authoritativeServerState.lockedPoints, user),
        lockedRecords: filterRecordLockMapForUser(authoritativeServerState.lockedRecords, user),
        lockedFileIds: filterFileLockMapForUser(authoritativeServerState.lockedFileIds, user),
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      activeMutations = Math.max(0, activeMutations - 1);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vitePromise = createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NQAS 2026 Integrated 6-Department PHC Server running on http://localhost:${PORT}`);
  });
}

startServer();
