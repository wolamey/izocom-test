// Слой данных главной страницы: загрузка и сохранение через Изоком Пласт API.
//
// Главная страница сайта — это обычная «страница» конструктора контента
// (POST/PATCH /api/v1/admin/pages, GET /api/v1/public/pages/{slug}).
// Модель HomePageModel <-> секции API конвертируется в ./homePage.ts.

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
 * Загружает главную страницу для редактора.
 * Публичная версия (если опубликована) используется как источник секций,
 * затем сервер загружается уже по id (нужен version/status для PATCH).
 */
export async function loadHomeModel(): Promise<HomePageModel> {
  let page: AdminPageRead | null = null;

  try {
    const pub = await apiPublicPage(HOME_PAGE_SLUG);
    page = await apiAdminGetPage(pub.id);
  } catch (e) {
    // 404 — страница ещё не создана/не опубликована; 401/403 пробрасываем выше.
    if (!(e instanceof ApiError) || (e.status !== 404 && e.status !== 422)) throw e;
    page = null;
  }

  if (!page) {
    // Пробуем найти страницу напрямую (она может существовать как черновик).
    // Отдельного списка страниц API пока не предоставляет — используем
    // известный id из localStorage (сохраняется после первого создания).
    const storedId = getStoredPageId();
    if (storedId) {
      try {
        page = await apiAdminGetPage(storedId);
      } catch (e) {
        if (!(e instanceof ApiError) || e.status !== 404) throw e;
        page = null;
      }
    }
  }

  return page ? homePageFromApi(page) : emptyHomePage();
}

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

/**
 * Сохраняет модель как ДРАФТ страницы: создаёт страницу (если её ещё нет)
 * либо обновляет существующую с оптимистичной блокировкой по версии.
 * publish=true — сразу публикует (изменения видны на сайте).
 */
export async function saveHomeModel(model: HomePageModel, opts: { publish?: boolean } = {}): Promise<HomePageModel> {
  const sections = homePageToSections(model);
  let page: AdminPageRead;

  if (model.pageId) {
    try {
      page = await apiAdminUpdatePage(model.pageId, {
        version: model.version,
        title: model.title || 'Главная страница',
        sections,
      });
    } catch (e) {
      // Конфликт версии: перечитываем страницу и повторяем попытку один раз.
      if (e instanceof ApiError && e.status === 409) {
        const fresh = await apiAdminGetPage(model.pageId);
        page = await apiAdminUpdatePage(model.pageId, {
          version: fresh.version,
          title: model.title || 'Главная страница',
          sections,
        });
      } else {
        throw e;
      }
    }
  } else {
    try {
      page = await apiAdminCreatePage({
        slug: model.slug || HOME_PAGE_SLUG,
        title: model.title || 'Главная страница',
        template: 'default',
        sections,
      });
    } catch (e) {
      // 409 — страница с таким slug уже существует: берём её и обновляем.
      if (e instanceof ApiError && e.status === 409) {
        const pub = await apiPublicPage(model.slug || HOME_PAGE_SLUG);
        const existing = await apiAdminGetPage(pub.id);
        page = await apiAdminUpdatePage(existing.id, {
          version: existing.version,
          title: model.title || 'Главная страница',
          sections,
        });
      } else {
        throw e;
      }
    }
  }

  if (opts.publish && page.status !== 'published') {
    page = await apiAdminPublishPage(page.id, page.version);
  }

  storePageId(page.id);
  return homePageFromApi(page);
}

/**
 * Публикует страницу. Если страницы на сервере ещё нет — сначала создаёт её
 * из текущей модели (POST /api/v1/admin/pages), затем публикует
 * (POST /api/v1/admin/pages/{id}/publish) с актуальной version.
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
    // Конфликт версии или изменившийся статус: перечитываем и повторяем
    if (e instanceof ApiError && e.status === 409) {
      const fresh = await apiAdminGetPage(model.pageId);
      const page = await apiAdminPublishPage(fresh.id, fresh.version);
      return homePageFromApi(page);
    }
    throw e;
  }
}

/**
 * Сохраняет модель и публикует её одной операцией (используется кнопкой
 * «Опубликовать» — внутри учитывает создание страницы при её отсутствии).
 */
export async function saveAndPublishHomeModel(model: HomePageModel): Promise<HomePageModel> {
  return saveHomeModel(model, { publish: true });
}
