// Клиент API Изоком Пласт (https://api.izocom.dev-regiuslab.by/).
// Единая точка доступа к бэкенду: авторизация, хранилище токенов,
// автоматический рефреш access-токена при 401 и логаут при просроке сессии.

export const API_BASE_URL: string =
  ((import.meta as any).env?.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
  'https://api.izocom.dev-regiuslab.by';

// ---------- Типы (соответствуют openapi.json) ----------

export interface TokenResponse {
  access_token: string;
  token_type: string; // "bearer"
}

export interface CurrentUser {
  id: string;
  email: string;
  roles: string[];
}

export class ApiError extends Error {
  status: number;
  detail?: unknown;

  constructor(status: number, detail?: unknown) {
    super(ApiError.buildMessage(status, detail));
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }

  private static buildMessage(status: number, detail?: unknown): string {
    if (typeof detail === 'string' && detail) return detail;
    const d = (detail as { detail?: unknown })?.detail;
    if (typeof d === 'string' && d) return d;
    if (Array.isArray(d) && d.length > 0) {
      // Pydantic ValidationError — покажем первую ошибку поля
      const first = d[0] as { loc?: (string | number)[]; msg?: string };
      const field = Array.isArray(first?.loc) ? first.loc.filter((x) => x !== 'body').join('.') : '';
      return field ? `${first?.msg ?? 'Ошибка данных'} (${field})` : (first?.msg ?? 'Ошибка валидации');
    }
    switch (status) {
      case 401:
        return 'Требуется авторизация';
      case 403:
        return 'Недостаточно прав или источник запроса не разрешен';
      case 429:
        return 'Слишком много попыток входа, попробуйте позже';
      default:
        return `Ошибка запроса (${status})`;
    }
  }
}

// ---------- Хранилище токенов ----------

const STORAGE_KEY = 'izocom_auth';

interface StoredAuth {
  accessToken: string | null;
  refreshToken: string | null;
}

function readStorage(): StoredAuth {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { accessToken: null, refreshToken: null };
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;
    return { accessToken: parsed.accessToken ?? null, refreshToken: parsed.refreshToken ?? null };
  } catch {
    return { accessToken: null, refreshToken: null };
  }
}

function writeStorage(next: StoredAuth): void {
  try {
    if (!next.accessToken && !next.refreshToken) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    /* приватный режим браузера — токены будут только в памяти */
  }
  notifyListeners();
}

// Держим копию в памяти на случай недоступности localStorage
let memory: StoredAuth = readStorage();

export function getAccessToken(): string | null {
  return memory.accessToken;
}

export function getRefreshToken(): string | null {
  return memory.refreshToken;
}

export function setTokens(accessToken: string | null, refreshToken: string | null): void {
  memory = { accessToken, refreshToken };
  writeStorage(memory);
}

// ---------- Подписчики изменений состояния ----------

type Listener = () => void;
const listeners = new Set<Listener>();

export function subscribeAuth(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

let notifyScheduled = false;
function notifyListeners(): void {
  if (notifyScheduled) return;
  notifyScheduled = true;
  queueMicrotask(() => {
    notifyScheduled = false;
    listeners.forEach((l) => l());
  });
}

// ---------- Низкоуровневый fetch ----------

async function parseError(res: Response): Promise<ApiError> {
  let detail: unknown;
  try {
    detail = await res.json();
  } catch {
    detail = undefined;
  }
  return new ApiError(res.status, detail);
}

interface RequestOptions {
  method?: string;
  body?: unknown; // объект сериализуется в JSON; FormData отправляется как есть
  auth?: boolean; // добавлять Authorization + пытаться рефрешить при 401
  headers?: Record<string, string>;
}

async function rawRequest(path: string, opts: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { ...opts.headers };
  const token = getAccessToken();
  if (opts.auth && token) headers['Authorization'] = `Bearer ${token}`;

  let body: BodyInit | undefined;
  if (opts.body instanceof FormData) {
    body = opts.body; // Content-Type (multipart boundary) поставит браузер
  } else if (opts.body !== undefined && opts.body !== null) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }

  return fetch(`${API_BASE_URL}${path}`, {
    method: opts.method ?? 'GET',
    headers,
    body,
    credentials: 'include', // refresh-токен может продаться и в httpOnly-cookie
  });
}

// Одна общая очередь рефреша: параллельные 401 не вызовут несколько /refresh
let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const tokens = await apiRefresh();
        setTokens(tokens.access_token, getRefreshToken());
        return true;
      } catch {
        return false;
      } finally {
        // сбросить после завершения, чтобы следующая волна 401 рефрешилась заново
        setTimeout(() => {
          refreshPromise = null;
        }, 0);
      }
    })();
  }
  return refreshPromise;
}

/**
 * Выполняет запрос; при 401 один раз пытается обновить access-токен и повторить.
 * Если рефреш не удался — сессия считается просроченной: очищаем токены,
 * подписчики (AuthProvider) перенаправят на страницу входа.
 */
export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res = await rawRequest(path, opts);

  if (res.status === 401 && opts.auth) {
    const refreshed = await tryRefresh();
    if (!refreshed) {
      setTokens(null, null); // логаут при просроке сессии
      throw await parseError(res);
    }
    res = await rawRequest(path, opts);
    if (res.status === 401) {
      setTokens(null, null);
      throw await parseError(res);
    }
  }

  if (!res.ok) throw await parseError(res);

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

// ---------- Авторизация (эндпоинты API) ----------

export async function apiLogin(email: string, password: string): Promise<TokenResponse> {
  const tokens: TokenResponse = await apiRequest('/api/v1/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  setTokens(tokens.access_token, getRefreshToken());
  return tokens;
}

export async function apiMe(): Promise<CurrentUser> {
  return apiRequest<CurrentUser>('/api/v1/auth/me', { auth: true });
}

export async function apiChangePassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiRequest('/api/v1/auth/change-password', {
    method: 'POST',
    auth: true,
    body: { current_password: currentPassword, new_password: newPassword },
  });
}

export async function apiRefresh(): Promise<TokenResponse> {
  return apiRequest<TokenResponse>('/api/v1/auth/refresh', { method: 'POST' });
}

export async function apiLogout(): Promise<void> {
  try {
    await apiRequest('/api/v1/auth/logout', { method: 'POST' });
  } finally {
    setTokens(null, null);
  }
}
