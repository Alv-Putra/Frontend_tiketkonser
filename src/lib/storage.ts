const PREFIX = 'conserid.';

export const StorageKeys = {
  AUTH_USER: `${PREFIX}auth.user`,
  AUTH_TOKEN: `${PREFIX}auth.token`,
  THEME_LANDING: `${PREFIX}theme.landing`,
  THEME_WORKSPACE: `${PREFIX}theme.workspace`,
};

function isBrowser() {
  return typeof window !== 'undefined';
}

export function getAuthScope() {
  if (!isBrowser()) return '';
  const path = window.location.pathname;
  if (path.startsWith('/admin')) return '.admin';
  if (path.startsWith('/organizer')) return '.organizer';
  return '';
}

export function resolveStorageKey(key: string) {
  if (key === StorageKeys.AUTH_TOKEN || key === StorageKeys.AUTH_USER) {
    return `${key}${getAuthScope()}`;
  }
  return key;
}

export function getItem(key) {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(resolveStorageKey(key));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setItem(key, value) {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(resolveStorageKey(key), JSON.stringify(value));
  } catch {
    // storage may be unavailable (private mode / quota)
  }
}

export function removeItem(key) {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(resolveStorageKey(key));
  } catch {
    // ignore
  }
}

export function clearAll() {
  if (!isBrowser()) return;
  try {
    const extraKeys = ['.admin', '.organizer'].flatMap((scope) => [
      `${StorageKeys.AUTH_USER}${scope}`,
      `${StorageKeys.AUTH_TOKEN}${scope}`,
    ]);
    [...Object.values(StorageKeys), ...extraKeys].forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // ignore
  }
}