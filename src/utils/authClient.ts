import { DepartmentId } from '../data/nqasData';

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

// Held strictly in JavaScript memory (never written to localStorage or sessionStorage).
let inMemoryAuthToken: string | null = null;

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token && token.trim() ? token.trim() : null;
}

export function clearAuthToken(): void {
  inMemoryAuthToken = null;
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

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  const res = await fetch('/api/auth/status', { cache: 'no-store' });
  const data = (await res.json()) as AuthStatusResponse & { error?: string };
  if (!res.ok || !data.ok) {
    throw new Error(data.error || 'Could not load authentication status.');
  }
  return data;
}

export async function submitInitialSetup(
  payload: InitialSetupPayload
): Promise<{ token: string; user: AuthUserSession }> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    token?: string;
    user?: AuthUserSession;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.token || !data.user) {
    throw new Error(data.error || 'Initial setup failed.');
  }
  setAuthToken(data.token);
  return { token: data.token, user: data.user };
}

export async function loginWithPassword(
  username: string,
  password: string
): Promise<{ token: string; user: AuthUserSession }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username.trim().toLowerCase(), password }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    token?: string;
    user?: AuthUserSession;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.token || !data.user) {
    throw new Error(data.error || 'Invalid username or password.');
  }
  setAuthToken(data.token);
  return { token: data.token, user: data.user };
}

export async function logoutSession(): Promise<void> {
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
  try {
    const res = await authFetch('/api/auth/me', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; user?: AuthUserSession };
    return data.ok && data.user ? data.user : null;
  } catch {
    return null;
  }
}

export async function fetchOfficerAccounts(): Promise<OfficerAccountSummary[]> {
  const res = await authFetch('/api/auth/officers', { cache: 'no-store' });
  const data = (await res.json()) as {
    ok?: boolean;
    officers?: OfficerAccountSummary[];
    error?: string;
  };
  if (!res.ok || !data.ok || !data.officers) {
    throw new Error(data.error || 'Could not load department officer accounts.');
  }
  return data.officers;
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
  const res = await authFetch(`/api/auth/officers/${encodeURIComponent(departmentId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    officer?: OfficerAccountSummary;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.officer) {
    throw new Error(data.error || 'Could not update officer account.');
  }
  return data.officer;
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ token: string; user: AuthUserSession }> {
  const res = await authFetch('/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    token?: string;
    user?: AuthUserSession;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.token || !data.user) {
    throw new Error(data.error || 'Could not change password.');
  }
  setAuthToken(data.token);
  return { token: data.token, user: data.user };
}
