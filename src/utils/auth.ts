export interface LocalAuthAccount {
  email: string;
  name: string;
  salt: string;
  passwordHash: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface LocalAuthSession {
  email: string;
  name: string;
  isDemo?: boolean;
  remember: boolean;
  loggedInAt: string;
}

const ACCOUNTS_KEY = 'fintrack_local_accounts_v1';
const SESSION_KEY = 'fintrack_session_v1';

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return bufferToHex(arr.buffer);
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const payload = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return bufferToHex(digest);
  }
  // Minimal deterministic fallback for non-secure contexts
  let hash = 0;
  for (let i = 0; i < payload.length; i += 1) {
    hash = (hash << 5) - hash + payload.charCodeAt(i);
    hash |= 0;
  }
  return `fb_${Math.abs(hash).toString(16)}`;
}

export function loadLocalAccounts(): LocalAuthAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalAuthAccount[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalAccounts(accounts: LocalAuthAccount[]): boolean {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return true;
  } catch {
    return false;
  }
}

export function loadSession(): LocalAuthSession | null {
  try {
    const fromLocal = localStorage.getItem(SESSION_KEY);
    if (fromLocal) {
      return JSON.parse(fromLocal) as LocalAuthSession;
    }
    const fromSession = sessionStorage.getItem(SESSION_KEY);
    if (fromSession) {
      return JSON.parse(fromSession) as LocalAuthSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: LocalAuthSession): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (session.remember) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors silently
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors silently
  }
}

export async function createLocalAccount(
  name: string,
  email: string,
  password: string
): Promise<{ ok: true; account: LocalAuthAccount } | { ok: false; error: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedName = name.trim();
  const accounts = loadLocalAccounts();

  if (accounts.some((a) => a.email === normalizedEmail)) {
    return { ok: false, error: 'Já existe uma conta cadastrada com este e-mail.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const account: LocalAuthAccount = {
    email: normalizedEmail,
    name: trimmedName,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  const saved = saveLocalAccounts([...accounts, account]);
  if (!saved) {
    return { ok: false, error: 'Não foi possível salvar a conta neste navegador.' };
  }

  return { ok: true, account };
}

export async function verifyLocalAccount(
  email: string,
  password: string
): Promise<{ ok: true; account: LocalAuthAccount } | { ok: false; error: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const accounts = loadLocalAccounts();
  const found = accounts.find((a) => a.email === normalizedEmail);

  if (!found) {
    return { ok: false, error: 'E-mail ou senha inválidos. Se ainda não tem conta, crie uma em "Criar conta".' };
  }

  const candidateHash = await hashPassword(password, found.salt);
  if (candidateHash !== found.passwordHash) {
    return { ok: false, error: 'E-mail ou senha inválidos.' };
  }

  return { ok: true, account: found };
}

export function syncLocalAccountProfile(oldEmail: string, nextName: string, nextEmail: string): void {
  const accounts = loadLocalAccounts();
  const normalizedOld = oldEmail.trim().toLowerCase();
  const normalizedNew = nextEmail.trim().toLowerCase();
  const idx = accounts.findIndex((a) => a.email === normalizedOld);
  if (idx === -1) return;

  accounts[idx] = {
    ...accounts[idx],
    name: nextName.trim() || accounts[idx].name,
    email: normalizedNew || accounts[idx].email,
  };
  saveLocalAccounts(accounts);
}
