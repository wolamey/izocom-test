// Слой данных главной страницы: загрузка и сохранение через Изоком Пласт API.
//
// Главная страница сайта — обычная «страница» конструктора контента
// (POST/PATCH /api/v1/admin/pages, GET /api/v1/public/pages/{slug}).
// Модель HomePageModel <-> секции API конвертируется в ./homePage.ts.
//
// ВАЖНО про поиск страницы:
// - Публичный эндпоинт GET /api/v1/public/pages/{slug} отдаёт ТОЛЬКО
//   опубликованные страницы. Черновик им не находится (404).
// - Отдельного «списка страниц» / поиска по slug в admin-API нет.
// - Поэтому порядок поиска существующей страницы такой:
//     1) id из localStorage (после первого успешного сохранения);
//     2) KNOWN_HOME_PAGE_ID — известный id главной на dev-стенде
//        (бекендер подтвердил: 968f3696-f819-4bc4-843f-7f54f2422983);
//     3) публичный эндпоинт по slug (если страница уже опубликована);
//     4) иначе — считаем, что страницы нет (pageId = null).
// - При POST 409 (slug занят) НЕ идём в публичный эндпоинт (он 404 для
//   черновика), а пробуем admin GET по известным id и делаем PATCH.

import {
  ApiError,
  apiAdminCreatePage,
  apiAdminGetPage,
  apiAdminPublishPage,
  apiAdminUpdatePage,
  apiPublicPage,
} from './api';
import type { AdminPageRead } from './api';
import { HOME_PAGE_SLUG, emptyHomePage, homePageFromApi, homePageToSections } from './homePage';
import type { HomePageModel } from './homePage';

/**
 * Известный id главной страницы на dev-стенде.
 * Нужен как fallback, пока бэкенд не отдаёт список страниц / поиск по slug.
 * Если страницу пересоздадут — id надо обновить (или он подхватится из
 * localStorage после первого успешного сохранения).
 */
const KNOWN_HOME_PAGE_ID = '968f3696-f819-4bc4-843f-7f54f2422983';

const PAGE_ID_KEY = 'izocom_home_page_id';

export function getStoredPageId(): string | null {
  try {
    return localStorage.getItem(PAGE_ID_KEY);
  } catch {
    return null;
  }
}

function storePageId(id: string): void {
  try {
    localStorage.setItem(PAGE_ID_KEY, id);
  } catch {
    /* ignore */
  }
}

function clearStoredPageId(): void {
  try {
    localStorage.removeItem(PAGE_ID_KEY);
  } catch {
    /* ignore */
  }
}

/** Все известные кандидаты id главной: localStorage → известный dev-id. */
function candidatePageIds(): string[] {
  const ids: string[] = [];
  const stored = getStoredPageId();
  if (stored) ids.push(stored);
  if (KNOWN_HOME_PAGE_ID && !ids.includes(KNOWN_HOME_PAGE_ID)) ids.push(KNOWN_HOME_PAGE_ID);
  return ids;
}

async function tryAdminGet(id: string): Promise<AdminPageRead | null> {
  try {
    return await apiAdminGetPage(id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

/**
 * Загружает главную страницу для редактора.
 * Порядок: localStorage id → KNOWN_HOME_PAGE_ID → публичный по slug → пустая модель.
 * 401/403 пробрасываются выше (сессия/права), 404 — «страницы нет».
 */
export async function loadHomeModel(): Promise<HomePageModel> {
  // 1–2. Пробуем известные id через admin GET (это работает и для черновика).
  for (const id of candidatePageIds()) {
    const page = await tryAdminGet(id);
    if (page) {
      storePageId(page.id);
      return homePageFromApi(page);
    }
  }

  // 3. Публичный эндпоинт — только если страница уже опубликована.
  try {
    const pub = await apiPublicPage(HOME_PAGE_SLUG);
    const page = await apiAdminGetPage(pub.id);
    storePageId(page.id);
    return homePageFromApi(page);
  } catch (e) {
    if (!(e instanceof ApiError) || (e.status !== 404 && e.status !== 422)) throw e;
  }

  // 4. Страницы нет.
  return emptyHomePage();
}

/**
 * Сохраняет модель как ДРАФТ страницы:
 * - если pageId известен — PATCH с optimistic lock по version (409 → перечитать
 *   version и повторить один раз);
 * - если pageId нет — POST (создать), при 409 (slug занят) — найти страницу
 *   по известным id и сделать PATCH.
 * publish=true — сразу публикует.
 */
export async function saveHomeModel(
  model: HomePageModel,
  opts: { publish?: boolean } = {},
): Promise<HomePageModel> {
  const sections = homePageToSections(model);
  const title = model.title || 'Главная страница';
  const slug = model.slug || HOME_PAGE_SLUG;

  let page: AdminPageRead;

  if (model.pageId) {
    page = await updateWithRetry(model.pageId, model.version, title, sections);
  } else {
    // Пробуем найти существующую страницу по известным id, чтобы не ловить 409.
    let existing: AdminPageRead | null = null;
    for (const id of candidatePageIds()) {
      existing = await tryAdminGet(id);
      if (existing) break;
    }

    if (existing) {
      page = await updateWithRetry(existing.id, existing.version, title, sections);
    } else {
      try {
        page = await apiAdminCreatePage({ slug, title, template: 'default', sections });
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          // Slug занят, но среди известных id страницы не было — пробуем
          // ещё раз найти по кандидатам (мог появиться параллельно).
          let found: AdminPageRead | null = null;
          for (const id of candidatePageIds()) {
            found = await tryAdminGet(id);
            if (found) break;
          }
          if (!found) {
            throw new ApiError(
              409,
              'Страница с таким адресом уже существует, но её id неизвестен. ' +
                'Попросите бэкенд вернуть список страниц или сообщите id главной.',
            );
          }
          page = await updateWithRetry(found.id, found.version, title, sections);
        } else {
          throw e;
        }
      }
    }
  }

  if (opts.publish && page.status !== 'published') {
    page = await apiAdminPublishPage(page.id, page.version);
  }

  storePageId(page.id);
  return homePageFromApi(page);
}

/** PATCH с обработкой 409: перечитываем version и повторяем один раз. */
async function updateWithRetry(
  id: string,
  version: number,
  title: string,
  sections: ReturnType<typeof homePageToSections>,
): Promise<AdminPageRead> {
  try {
    return await apiAdminUpdatePage(id, { version, title, sections });
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      const fresh = await apiAdminGetPage(id);
      return apiAdminUpdatePage(id, { version: fresh.version, title, sections });
    }
    if (e instanceof ApiError && e.status === 404) {
      clearStoredPageId();
    }
    throw e;
  }
}

/**
 * Публикует страницу. Если страницы ещё нет — сначала создаёт её
 * (POST /api/v1/admin/pages), затем публикует с актуальной version.
 */
export async function publishHomeModel(model: HomePageModel): Promise<HomePageModel> {
  if (!model.pageId) {
    return saveHomeModel(model, { publish: true });
  }
  try {
    const page = await apiAdminPublishPage(model.pageId, model.version);
    storePageId(page.id);
    return homePageFromApi(page);
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      const fresh = await apiAdminGetPage(model.pageId);
      const page = await apiAdminPublishPage(fresh.id, fresh.version);
      storePageId(page.id);
      return homePageFromApi(page);
    }
    if (e instanceof ApiError && e.status === 404) {
      clearStoredPageId();
    }
    throw e;
  }
}

/** Сохранить и опубликовать одной операцией (учитывает создание страницы). */
export async function saveAndPublishHomeModel(model: HomePageModel): Promise<HomePageModel> {
  return saveHomeModel(model, { publish: true });
}