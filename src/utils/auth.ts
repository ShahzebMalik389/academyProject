import type { AuthUser, UserRole } from '../types';

const SESSION_KEY = 'melca_auth_session';
export const AUTH_EXPIRED_EVENT = 'melca:auth-expired';

export interface AuthSession {
  token: string;
  user: AuthUser;
  expiresAt: number;
}

const roles: UserRole[] = ['admin', 'teacher', 'student', 'accountant'];

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') return false;

  const user = value as Record<string, unknown>;
  return (
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    typeof user.mustChangePassword === 'boolean' &&
    typeof user.role === 'string' &&
    roles.includes(user.role as UserRole)
  );
}

export function readAuthSession(): AuthSession | null {
  const stored = sessionStorage.getItem(SESSION_KEY);
  if (!stored) return null;

  try {
    const session: unknown = JSON.parse(stored);
    if (!session || typeof session !== 'object') {
      clearAuthSession();
      return null;
    }

    const value = session as Record<string, unknown>;
    if (
      typeof value.token !== 'string' ||
      !isAuthUser(value.user) ||
      typeof value.expiresAt !== 'number'
    ) {
      clearAuthSession();
      return null;
    }

    return {
      token: value.token,
      user: value.user,
      expiresAt: value.expiresAt,
    };
  } catch {
    clearAuthSession();
    return null;
  }
}

export function saveAuthSession(session: AuthSession): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearAuthSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export function authFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const session = readAuthSession();
  const headers = new Headers(init.headers);
  if (session) headers.set('Authorization', `Bearer ${session.token}`);

  return fetch(input, { ...init, headers }).then((response) => {
    if (response.status === 401 && session) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return response;
  });
}
