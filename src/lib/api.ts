// Клиент API Изоком Пласт (https://api.izocom.dev-regiuslab.by/).
// Единая точка доступа к бэкенду: авторизация, хранилище токенов,
// автоматический рефреш access-токена при 401 и логаут при просроке сессии.

import type { Dict } from './types';

export const API_BASE_URL: string =
  ((import.meta as any).env?.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
  'https://api.izocom.dev-regiuslab.by';

// ---------- Типы (соответствуют openapi.json) ----------
export interface AdminNewsRead {
  id: string;
  slug: string;
  title: string;
  status: string;
  version: number;
  excerpt: string;
  published_at: string | null;
  cover_id: string | null;
  body?: string;
  tag_ids?: string[];
  seo?: Record<string, unknown> | null;
}

export interface AdminNewsListResult {
  data: AdminNewsRead[];
  meta: { total: number; page: number; limit: number };
}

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

export interface FormSubmitResult {
  id: string;
  status: string;
}

export interface ContactFormPayload {
  name: string;
  consent: boolean;
  consent_version: string;
  source_url: string;
  phone?: string;
  message?: string;
  email?: string;
}

export interface QuoteFormPayload {
  name: string;
  consent: boolean;
  consent_version: string;
  source_url: string;
  company?: string;
  message?: string;
  phone?: string;
  email?: string;
  product?: string;
  context?: string;
}

export interface ConsultationFormPayload {
  name: string;
  consent: boolean;
  consent_version: string;
  source_url: string;
  phone?: string;
  email?: string;
  question?: string;
}

/** Убирает пустые строки/undefined из payload (бэкенд не любит пустые поля, если они optional) */
function compact<T extends object>(obj: T): Partial<T> {
    const out: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'string' && !v.trim()) return;
    out[k] = v;
  });
  return out as Partial<T>;
}

export async function apiSubmitContactForm(payload: ContactFormPayload): Promise<FormSubmitResult> {
  return apiRequest<FormSubmitResult>('/api/v1/public/forms/contact', {
    method: 'POST',
    body: compact(payload),
  });
}

export async function apiSubmitQuoteForm(payload: QuoteFormPayload): Promise<FormSubmitResult> {
  return apiRequest<FormSubmitResult>('/api/v1/public/forms/quote', {
    method: 'POST',
    body: compact(payload),
  });
}

export async function apiSubmitConsultationForm(payload: ConsultationFormPayload): Promise<FormSubmitResult> {
  return apiRequest<FormSubmitResult>('/api/v1/public/forms/consultation', {
    method: 'POST',
    body: compact(payload),
  });
}
/** Список всех страниц (без секций) — для списка статей/страниц в админке */
export async function apiAdminListPages(): Promise<AdminPageListItem[]> {
  const res = await apiRequest<{ data: AdminPageListItem[] }>('/api/v1/admin/pages', { auth: true });
  return res.data;
}

/** Удалить страницу навсегда (только superadmin; черновик/архивная) */
export async function apiAdminDeletePage(contentId: string, version: number): Promise<void> {
  await apiRequest<void>(`/api/v1/admin/pages/${contentId}?version=${version}`, {
    method: 'DELETE',
    auth: true,
  });
}
/** Публичная страница по slug (например «home»). 404 — если страница не создана/не опубликована */
export async function apiPublicPage(slug: string): Promise<PublicPage> {
  const res = await apiRequest<{ data: PublicPage }>(
    `/api/v1/public/pages/${encodeURIComponent(slug)}`,
  );
  return res.data;
}


/** Публичный список опубликованных статей раздела «Энергоэффективность» (template=energy-article) */
export async function apiPublicEnergyArticles(): Promise<AdminPageListItem[]> {
  const res = await apiRequest<{ data: AdminPageListItem[] }>('/api/v1/admin/pages');
  return res.data.filter(
    (p) => p.template === 'energy-article' && p.status === 'published'
  );
}
/** Quote с вложением: multipart/form-data, поле data — JSON-строка QuoteFormPayload, attachment — файл */
export async function apiSubmitQuoteWithAttachment(
  payload: QuoteFormPayload,
  file: File,
): Promise<FormSubmitResult> {
  const fd = new FormData();
  fd.append('data', JSON.stringify(compact(payload)));
  fd.append('attachment', file);
  return apiRequest<FormSubmitResult>('/api/v1/public/forms/quote/attachment', {
    method: 'POST',
    body: fd,
  });
}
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
setTokens(tokens.access_token, null);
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
  // refresh-токен приходит в httpOnly-cookie (credentials: 'include' уже в rawRequest),
  // в JS его не храним — только access.
  setTokens(tokens.access_token, null);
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

// ---------- Медиафайлы ----------

export interface MediaRead {
  id: string;
  original_name: string;
  mime: string;
  size: number;
  url: string;
  created_at: string;
  updated_at: string;
  width?: number | null;
  height?: number | null;
  alt?: string | null;
  title?: string | null;
}

/** Загружает файл в медиохранилище, возвращает id и публичный url (/media/{storage_key}) */
export async function apiUploadMedia(file: File, meta: { alt?: string; title?: string } = {}): Promise<MediaRead> {
  const fd = new FormData();
  fd.append('file', file);
  if (meta.alt) fd.append('alt', meta.alt);
  if (meta.title) fd.append('title', meta.title);
  const res = await apiRequest<{ data: MediaRead }>('/api/v1/admin/media/upload', {
    method: 'POST',
    auth: true,
    body: fd,
  });
  return res.data;
}

export async function apiAdminListNews(params: { page?: number; limit?: number; q?: string; status?: string } = {}): Promise<AdminNewsListResult> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.q) qs.set('q', params.q);
  if (params.status) qs.set('status', params.status);
  return apiRequest<AdminNewsListResult>(`/api/v1/admin/news${qs.toString() ? `?${qs}` : ''}`, { auth: true });
}

export async function apiAdminGetNews(id: string): Promise<AdminNewsRead> {
  const res = await apiRequest<{ data: AdminNewsRead }>(`/api/v1/admin/news/${id}`, { auth: true });
  return res.data;
}

export interface CreateNewsRequest {
  slug: string;
  title: string;
  excerpt?: string;
  body?: string;
  cover_id?: string | null;
}

export async function apiAdminCreateNews(body: CreateNewsRequest): Promise<AdminNewsRead> {
  const res = await apiRequest<{ data: AdminNewsRead }>('/api/v1/admin/news', {
    method: 'POST',
    auth: true,
    body,
  });
  return res.data;
}

export interface UpdateNewsRequest {
  version: number;
  title?: string | null;
  excerpt?: string | null;
  body?: string | null;
  cover_id?: string | null;
}

export async function apiAdminUpdateNews(id: string, body: UpdateNewsRequest): Promise<AdminNewsRead> {
  const res = await apiRequest<{ data: AdminNewsRead }>(`/api/v1/admin/news/${id}`, {
    method: 'PATCH',
    auth: true,
    body,
  });
  return res.data;
}

export async function apiAdminPublishNews(id: string, version: number): Promise<AdminNewsRead> {
  const res = await apiRequest<{ data: AdminNewsRead }>(`/api/v1/admin/news/${id}/publish`, {
    method: 'POST',
    auth: true,
    body: { version },
  });
  return res.data;
}

export async function apiAdminDeleteNews(id: string, version: number): Promise<void> {
  await apiRequest<void>(`/api/v1/admin/news/${id}?version=${version}`, {
    method: 'DELETE',
    auth: true,
  });
}
/** Абсолютный URL для относительных ссылок вида /media/... из ответов API */
export function resolveApiUrl(url: string | null | undefined): string {
  if (!url) return '';
  return /^https?:\/\//i.test(url) ? url : `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

// ---------- Публичные данные (страницы / сайт / справочники) ----------

export interface SectionLink {
  label: string;
  url: string;
}

export interface SectionBackground {
  color?: string | null;
  image_id?: string | null;
}

export interface PublicSeo {
  title?: string | null;
  description?: string | null;
  canonical?: string | null;
  robots: string;
  og_image_url?: string | null;
}

export interface PublicPageSection {
  id: string;
  type: string;
  sort_order: number;
  payload: Record<string, unknown>;
}

export interface PublicPage {
  id: string;
  slug: string;
  title: string;
  template: string;
  published_at: string;
  seo?: PublicSeo | null;
  sections: PublicPageSection[];
}

export interface PublicMenuItem {
  id: string;
  label: string;
  url: string;
  sort_order: number;
  children?: PublicMenuItem[];
}

export interface PublicMenu {
  key: string;
  title: string;
  items?: PublicMenuItem[];
}

export interface SiteRead {
  settings: Record<string, unknown>;
  menus: PublicMenu[];
}

/** Публичная страница по slug (например «home»). 404 — если страница не создана/не опубликована */
/** Публичный список страниц (если бэкенд поддерживает). Например, все опубликованные страницы. */
export async function apiPublicPages(): Promise<AdminPageListItem[]> {
  const res = await apiRequest<{ data: AdminPageListItem[] }>('/api/v1/public/pages');
  return res.data;
}

export async function apiSite(): Promise<SiteRead> {
  const res = await apiRequest<{ data: SiteRead }>('/api/v1/public/site');
  return res.data;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
}

export interface PublicCategory {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  sort_order: number;
  image?: { url: string; alt?: string | null } | null;
  children?: PublicCategory[];
}

export async function apiCategories(): Promise<PublicCategory[]> {
  const res = await apiRequest<{ data: PublicCategory[] }>('/api/v1/public/categories');
  return res.data;
}

export interface PublicDealer {
  id: string;
  country: string;
  region?: string | null;
  city: string;
  name: string;
  description?: string | null;
  logo?: string | null;
  logo_url?: string | null;
  contacts: Record<string, unknown>;
  address?: string | null;
  website?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  sort_order: number;
}

export async function apiDealers(params: { country?: string; region?: string; city?: string } = {}): Promise<PublicDealer[]> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
  const res = await apiRequest<{ data: PublicDealer[] }>(`/api/v1/public/dealers${qs.toString() ? `?${qs}` : ''}`);
  return res.data;
}

export interface PublicNewsItem {
  id: string;
  slug: string;
  title: string;
  excerpt?: string | null;
  cover?: { url: string; alt?: string | null } | null;
  tags: { id?: string; name?: string; slug?: string }[];
  published_at: string;
}

export async function apiNews(params: { page?: number; limit?: number; tag?: string } = {}): Promise<{ data: PublicNewsItem[]; meta: PaginationMeta }> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.tag) qs.set('tag', params.tag);
  return apiRequest(`/api/v1/public/news${qs.toString() ? `?${qs}` : ''}`);
}

export interface PublicProductListItem {
  id: string;
  slug: string;
  title: string;
  category: { id: string; slug: string; title: string };
  summary?: string | null;
  image?: { url: string; alt?: string | null } | null;
}

export async function apiProducts(
  params: { page?: number; limit?: number; category?: string; featured?: boolean } = {},
): Promise<{ data: PublicProductListItem[]; meta: PaginationMeta }> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.category) qs.set('category', params.category);
  if (params.featured !== undefined) qs.set('featured', String(params.featured));
  return apiRequest(`/api/v1/public/products${qs.toString() ? `?${qs}` : ''}`);
}

// ---------- Админка: страницы (конструктор контента) ----------

export type PageStatus = 'draft' | 'published' | 'archived';

/** Секция в формате записи (то, что возвращает API) */
export interface AdminPageSectionRead {
  id: string;
  type: string;
  sort_order: number;
  payload: Record<string, unknown>;
  enabled: boolean;
}

export interface AdminPageRead {
  id: string;
  slug: string;
  title: string;
  template: string;
  status: PageStatus;
  version: number;
  published_at: string | null;
  sections: AdminPageSectionRead[];
}

/** Краткое представление страницы в списке админки */
export interface AdminPageListItem {
  id: string;
  slug: string;
  title: string;
  template?: string;
  status?: PageStatus;
  version?: number;
  published_at?: string | null;
  updated_at?: string | null;
}

/** Секция в формате записи клиента (Create/UpdatePageRequest.sections[]) */
export interface SectionWrite {
  enabled: boolean;
  content: { type: string; payload: Record<string, unknown> };
}

export interface CreatePageRequest {
  slug: string;
  title: string;
  template?: string;
  sections?: SectionWrite[];
}
export interface UpdatePageRequest {
  version: number;
  new_slug?: string | null;
  title?: string | null;
  template?: string | null;
  sections?: SectionWrite[] | null;
}

export async function apiAdminCreatePage(body: CreatePageRequest): Promise<AdminPageRead> {
  const res = await apiRequest<{ data: AdminPageRead }>('/api/v1/admin/pages', {
    method: 'POST',
    auth: true,
    body,
  });
  return res.data;
}

export async function apiAdminGetPage(contentId: string): Promise<AdminPageRead> {
  const res = await apiRequest<{ data: AdminPageRead }>(`/api/v1/admin/pages/${contentId}`, { auth: true });
  return res.data;
}

export async function apiAdminUpdatePage(contentId: string, body: UpdatePageRequest): Promise<AdminPageRead> {
  const res = await apiRequest<{ data: AdminPageRead }>(`/api/v1/admin/pages/${contentId}`, {
    method: 'PATCH',
    auth: true,
    body,
  });
  return res.data;
}

async function apiAdminPageAction(contentId: string, action: 'publish' | 'unpublish' | 'archive' | 'restore', version: number): Promise<AdminPageRead> {
  const res = await apiRequest<{ data: AdminPageRead }>(`/api/v1/admin/pages/${contentId}/${action}`, {
    method: 'POST',
    auth: true,
    body: { version },
  });
  return res.data;
}

export const apiAdminPublishPage = (id: string, version: number) => apiAdminPageAction(id, 'publish', version);
export const apiAdminUnpublishPage = (id: string, version: number) => apiAdminPageAction(id, 'unpublish', version);
export const apiAdminArchivePage = (id: string, version: number) => apiAdminPageAction(id, 'archive', version);
export const apiAdminRestorePage = (id: string, version: number) => apiAdminPageAction(id, 'restore', version);

/** Превью черновика (отрендеренные секции так же, как их увидит публичная страница) */
export async function apiAdminPreviewPage(contentId: string): Promise<PublicPage & { status: PageStatus; version: number }> {
  const res = await apiRequest<{ data: PublicPage & { status: PageStatus; version: number } }>(
    `/api/v1/admin/pages/${contentId}/preview`,
    { auth: true },
  );
  return res.data;
}
 /** Публичный список опубликованных статей раздела «Всё о трубах» (template=about-pipes-article) */
export async function apiPublicAboutPipesArticles(): Promise<AdminPageListItem[]> {
  const res = await apiRequest<{ data: AdminPageListItem[] }>('/api/v1/admin/pages');
  return res.data.filter(
    (p) => p.template === 'about-pipes-article' && p.status === 'published'
  );
}

/** Публичный список опубликованных объектов (template=project) */
export async function apiPublicProjects(): Promise<AdminPageListItem[]> {
  const res = await apiRequest<{ data: AdminPageListItem[] }>('/api/v1/admin/pages');
  return res.data.filter(
    (p) => p.template === 'project' && p.status === 'published'
  );
}// ---------- Админка: дилеры ----------

export interface AdminDealerRead {
  id: string;
  country: string;
  region?: string | null;
  city: string;
  name: string;
  description?: string | null;
  logo?: string | null;
  contacts: Record<string, unknown>;
  address?: string | null;
  website?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  sort_order: number;
  active: boolean;
  version: number;
}

export interface AdminDealersListResult {
  data: AdminDealerRead[];
  meta: { total: number; page: number; limit: number };
}

export async function apiAdminListDealers(params: { page?: number; limit?: number; q?: string } = {}): Promise<AdminDealersListResult> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.q) qs.set('q', params.q);
  return apiRequest<AdminDealersListResult>(`/api/v1/admin/dealers${qs.toString() ? `?${qs}` : ''}`, { auth: true });
}

export async function apiAdminGetDealer(id: string): Promise<AdminDealerRead> {
  const res = await apiRequest<{ data: AdminDealerRead }>(`/api/v1/admin/dealers/${id}`, { auth: true });
  return res.data;
}

export interface CreateDealerRequest {
  country: string;
  region?: string;
  city: string;
  name: string;
  description?: string;
  logo?: string | null;
  contacts?: Record<string, unknown>;
  address?: string;
  website?: string;
  latitude?: number;
  longitude?: number;
  active?: boolean;
  sort_order?: number;
}

export async function apiAdminCreateDealer(body: CreateDealerRequest): Promise<AdminDealerRead> {
  const res = await apiRequest<{ data: AdminDealerRead }>('/api/v1/admin/dealers', {
    method: 'POST',
    auth: true,
    body,
  });
  return res.data;
}

export interface UpdateDealerRequest extends Partial<CreateDealerRequest> {
  version: number;
}

export async function apiAdminUpdateDealer(id: string, body: UpdateDealerRequest): Promise<AdminDealerRead> {
  const res = await apiRequest<{ data: AdminDealerRead }>(`/api/v1/admin/dealers/${id}`, {
    method: 'PATCH',
    auth: true,
    body,
  });
  return res.data;
}

export async function apiAdminDeleteDealer(id: string, version: number): Promise<void> {
  await apiRequest<void>(`/api/v1/admin/dealers/${id}?version=${version}`, {
    method: 'DELETE',
    auth: true,
  });
}

// ---------- Админка: документы ----------

export interface AdminDocumentRead {
  id: string;
  status: string;
  version: number;
  title: string;
  description: string;
  number: string;
  type: string;
  file_id: string;
  sort_order: number;
  category: string;
  product_ids: string[];
  page_ids: string[];
}

export interface AdminDocumentsListResult {
  data: AdminDocumentRead[];
  meta: { total: number; page: number; limit: number };
}

export interface DocumentCategories {
  // по OpenAPI — DocumentCategories; структура зависит от бэкенда,
  // обычно { data: string[] } или { data: { name: string }[] }
  data: string[];
}

















// ---------- Админка: документы ----------

export interface AdminDocumentRead {
  id: string;
  status: string;
  version: number;
  title: string;
  description: string;
  number: string;
  type: string;
  file_id: string;
  sort_order: number;
  category: string;
  product_ids: string[];
  page_ids: string[];
}

export interface AdminDocumentsListResult {
  data: AdminDocumentRead[];
  meta: { total: number; page: number; limit: number };
}

export async function apiAdminListDocuments(params: {
  page?: number; limit?: number; q?: string;
  type?: string; category?: string; status?: string;
} = {}): Promise<AdminDocumentsListResult> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.q) qs.set('q', params.q);
  if (params.type) qs.set('type', params.type);
  if (params.category) qs.set('category', params.category);
  if (params.status) qs.set('status', params.status);
  return apiRequest<AdminDocumentsListResult>(
    `/api/v1/admin/documents${qs.toString() ? `?${qs}` : ''}`,
    { auth: true },
  );
}

export async function apiAdminDocumentCategories(): Promise<string[]> {
  const res = await apiRequest<unknown>('/api/v1/admin/documents/categories', { auth: true });
  const raw = (res as { data?: unknown })?.data ?? res;
  if (Array.isArray(raw)) {
    return raw
      .map((x) => (typeof x === 'string' ? x : String((x as { name?: string })?.name ?? '')))
      .filter(Boolean);
  }
  return [];
}

export async function apiAdminGetDocument(id: string): Promise<AdminDocumentRead> {
  const res = await apiRequest<{ data: AdminDocumentRead }>(`/api/v1/admin/documents/${id}`, { auth: true });
  return res.data;
}

export interface CreateDocumentRequest {
  title: string;
  description?: string;
  number?: string;
  type: string;
  file_id?: string;
  category?: string;
  sort_order?: number;
}

export async function apiAdminCreateDocument(body: CreateDocumentRequest): Promise<AdminDocumentRead> {
  const res = await apiRequest<{ data: AdminDocumentRead }>('/api/v1/admin/documents', {
    method: 'POST',
    auth: true,
    body,
  });
  return res.data;
}

export interface UpdateDocumentRequest extends Partial<CreateDocumentRequest> {
  version: number;
}

export async function apiAdminUpdateDocument(id: string, body: UpdateDocumentRequest): Promise<AdminDocumentRead> {
  const res = await apiRequest<{ data: AdminDocumentRead }>(`/api/v1/admin/documents/${id}`, {
    method: 'PATCH',
    auth: true,
    body,
  });
  return res.data;
}

export async function apiAdminDeleteDocument(id: string, version: number): Promise<void> {
  await apiRequest<void>(`/api/v1/admin/documents/${id}?version=${version}`, {
    method: 'DELETE',
    auth: true,
  });
}

export async function apiAdminPublishDocument(id: string, version: number): Promise<AdminDocumentRead> {
  const res = await apiRequest<{ data: AdminDocumentRead }>(`/api/v1/admin/documents/${id}/publish`, {
    method: 'POST',
    auth: true,
    body: { version },
  });
  return res.data;
}