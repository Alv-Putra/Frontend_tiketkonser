import { getItem, removeItem, setItem, StorageKeys } from '@/lib/storage';

const baseUrl = process.env.NEXT_PUBLIC_API_URL || '';

export interface ApiErrorOptions {
  code?: string;
  status?: number;
  errors?: unknown;
}

export interface ApiFetchOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
  headers?: Record<string, string>;
}

export class ApiError extends Error {
  code: string;
  status: number;
  errors?: unknown;

  constructor(message?: string, { code, status, errors }: ApiErrorOptions = {}) {
    super(message || 'Terjadi kesalahan pada server');
    this.name = 'ApiError';
    this.code = code || 'ERROR';
    this.status = status || 500;
    this.errors = errors;
  }
}

let unauthorizedHandler = null;

export function onUnauthorized(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export function clearSession() {
  removeItem(StorageKeys.AUTH_TOKEN);
  removeItem(StorageKeys.AUTH_USER);
}

export function buildUrl(path) {
  if (/^https?:\/\//.test(path)) {
    return path;
  }
  if (/^\//.test(path)) {
    return `${baseUrl}${path}`;
  }
  return `${baseUrl}/${path}`;
}

function tokenSub(token: string): string | null {
  const part = token.split('.')[1];
  if (!part) return null;
  try {
    const normalized = part.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(normalized));
    return payload && payload.sub != null ? String(payload.sub) : null;
  } catch {
    return null;
  }
}

let refreshing: Promise<boolean> | null = null;

// Satu refresh bersama: backend merotasi refresh token, jadi jangan dipanggil paralel.
function refreshAccessToken(): Promise<boolean> {
  const previousSub = tokenSub(getItem(StorageKeys.AUTH_TOKEN));
  refreshing ??= fetch(buildUrl('/api/auth/refresh-token'), {
    method: 'POST',
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })
    .then(async (res) => {
      const token = res.ok ? (await res.json())?.data?.accessToken : null;
      if (typeof token !== 'string' || !token) return false;
      const nextSub = tokenSub(token);
      if (previousSub && nextSub && previousSub !== nextSub) return false;
      setItem(StorageKeys.AUTH_TOKEN, token);
      return true;
    })
    .catch(() => false)
    .finally(() => { refreshing = null; });
  return refreshing;
}

export function apiFetch(path: string, options: ApiFetchOptions = {}) {
  return request(path, options, true);
}

async function request(path: string, options: ApiFetchOptions, canRefresh: boolean) {
  const {
    method = 'GET',
    body,
    auth = true,
    headers: extraHeaders = {},
  } = options;

  const headers: Record<string, string> = { Accept: 'application/json', ...extraHeaders };
  const token = auth ? getItem(StorageKeys.AUTH_TOKEN) : null;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  // FormData: browser yang mengisi Content-Type beserta boundary multipart.
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(buildUrl(path), {
    method,
    headers,
    credentials: 'include',
    body: isForm ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await res.json() : null;

  if (res.status === 401 && auth) {
    // Access token kedaluwarsa: perbarui lewat cookie refresh lalu ulangi sekali.
    if (canRefresh && token && await refreshAccessToken()) {
      return request(path, options, false);
    }
    clearSession();
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new ApiError('Sesi berakhir, silakan masuk kembali', {
      code: 'SESSION_EXPIRED',
      status: 401,
    });
  }

  if (!res.ok || (payload && payload.success === false)) {
    throw new ApiError(payload && payload.message ? payload.message : undefined, {
      code: payload && payload.code ? payload.code : 'ERROR',
      status: payload && payload.status ? payload.status : res.status,
      errors: payload && payload.errors ? payload.errors : undefined,
    });
  }

  return payload && 'data' in payload ? payload.data : payload;
}
/** Ubah error validasi backend ([{ field, message }]) menjadi error per kolom form. */
export function fieldErrorsFrom(error: unknown): Record<string, string> {
  const list = error instanceof ApiError && Array.isArray(error.errors) ? error.errors : [];
  const result: Record<string, string> = {};
  for (const item of list) {
    if (item && typeof item.field === 'string' && item.field && typeof item.message === 'string') {
      result[item.field] = result[item.field] ?? item.message;
    }
  }
  return result;
}
