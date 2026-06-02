export interface AuthSession {
  userId?: string;
  token?: string;
  displayName: string;
  email: string;
  role: string;
  avatar: string;
  teamId?: string | null;
}

export const AUTH_SESSION_STORAGE_KEY = "resq:auth-session:v1";
export const AUTH_SESSION_EVENT = "resq-auth-change";

let cachedSessionRaw: string | null | undefined;
let cachedSession: AuthSession | null = null;

export function getAvatarInitials(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) {
    return "RQ";
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function updateCachedSession(raw: string | null) {
  if (raw === cachedSessionRaw) {
    return cachedSession;
  }

  cachedSessionRaw = raw;

  if (!raw) {
    cachedSession = null;
    return cachedSession;
  }

  try {
    cachedSession = JSON.parse(raw) as AuthSession;
  } catch {
    cachedSession = null;
  }

  return cachedSession;
}

export function readAuthSession() {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
  return updateCachedSession(raw);
}

export function writeAuthSession(session: AuthSession | null) {
  if (typeof window === "undefined") {
    return;
  }

  const raw = session ? JSON.stringify(session) : null;

  if (session) {
    window.localStorage.setItem(AUTH_SESSION_STORAGE_KEY, raw ?? "");
  } else {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  }

  updateCachedSession(raw);
  window.dispatchEvent(new Event(AUTH_SESSION_EVENT));
}
