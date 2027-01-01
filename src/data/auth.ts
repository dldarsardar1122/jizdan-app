export interface AuthUser {
  id: string;
  name: string;
  email: string;
  provider: 'email' | 'google';
  createdAt: string;
}

interface StoredMockAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  createdAt: string;
}

const AUTH_SESSION_KEY = 'jizdan_auth_session_v1';
const AUTH_USERS_KEY = 'jizdan_auth_users_v1';

function getLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // localStorage unavailable
  }
  return null;
}

function createAuthId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function loadRegisteredAccounts(): StoredMockAccount[] {
  const storage = getLocalStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(AUTH_USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRegisteredAccounts(accounts: StoredMockAccount[]): void {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(AUTH_USERS_KEY, JSON.stringify(accounts));
  } catch {
    // best-effort
  }
}

export function loadAuthSession(): AuthUser | null {
  const storage = getLocalStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (!parsed || !parsed.email || !parsed.name) return null;
    return {
      id: parsed.id || createAuthId('usr'),
      name: parsed.name,
      email: parsed.email,
      provider: parsed.provider === 'google' ? 'google' : 'email',
      createdAt: parsed.createdAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveAuthSession(user: AuthUser): void {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
  } catch {
    // best-effort
  }
}

export function clearAuthSession(): void {
  const storage = getLocalStorage();
  if (!storage) return;
  try {
    storage.removeItem(AUTH_SESSION_KEY);
  } catch {
    // best-effort
  }
}

export type AuthErrorCode =
  | 'NAME_REQUIRED'
  | 'INVALID_EMAIL'
  | 'PASSWORD_SHORT'
  | 'EMAIL_EXISTS'
  | 'INVALID_CREDENTIALS';

export class AuthError extends Error {
  code: AuthErrorCode;
  constructor(code: AuthErrorCode) {
    super(code);
    this.code = code;
  }
}

export function signUpWithEmail(name: string, email: string, password: string): AuthUser {
  const trimmedName = name.trim();
  const normalized = normalizeEmail(email);
  if (!trimmedName) throw new AuthError('NAME_REQUIRED');
  if (!isValidEmail(normalized)) throw new AuthError('INVALID_EMAIL');
  if (password.length < 6) throw new AuthError('PASSWORD_SHORT');

  const accounts = loadRegisteredAccounts();
  if (accounts.some((acc) => normalizeEmail(acc.email) === normalized)) {
    throw new AuthError('EMAIL_EXISTS');
  }

  const now = new Date().toISOString();
  const account: StoredMockAccount = {
    id: createAuthId('usr'),
    name: trimmedName,
    email: normalized,
    password,
    createdAt: now,
  };
  saveRegisteredAccounts([...accounts, account]);

  const user: AuthUser = {
    id: account.id,
    name: account.name,
    email: account.email,
    provider: 'email',
    createdAt: now,
  };
  saveAuthSession(user);
  return user;
}

export function signInWithEmail(email: string, password: string): AuthUser {
  const normalized = normalizeEmail(email);
  if (!isValidEmail(normalized)) throw new AuthError('INVALID_EMAIL');
  if (password.length < 6) throw new AuthError('PASSWORD_SHORT');

  const accounts = loadRegisteredAccounts();
  const found = accounts.find(
    (acc) => normalizeEmail(acc.email) === normalized && acc.password === password
  );
  if (!found) {
    throw new AuthError('INVALID_CREDENTIALS');
  }

  const user: AuthUser = {
    id: found.id,
    name: found.name,
    email: found.email,
    provider: 'email',
    createdAt: found.createdAt,
  };
  saveAuthSession(user);
  return user;
}

export function signInWithGoogle(name: string, email: string): AuthUser {
  const trimmedName = name.trim();
  const normalized = normalizeEmail(email);
  if (!trimmedName) throw new AuthError('NAME_REQUIRED');
  if (!isValidEmail(normalized)) throw new AuthError('INVALID_EMAIL');

  const user: AuthUser = {
    id: createAuthId('usr-g'),
    name: trimmedName,
    email: normalized,
    provider: 'google',
    createdAt: new Date().toISOString(),
  };
  saveAuthSession(user);
  return user;
}
