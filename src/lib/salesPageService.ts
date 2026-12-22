import {
  ApiError,
  apiAdminCreatePage,
  apiAdminGetPage,
  apiAdminListPages,
  apiAdminPublishPage,
  apiAdminUpdatePage,
} from './api';
import type { AdminPageRead } from './api';
import {
  SALES_PAGE_SLUG,
  salesPageFromApi,
  salesPageToSections,
  emptySalesPage,
} from './salesPage';
import type { SalesPageModel } from './salesPage';

export async function loadSalesModel(): Promise<SalesPageModel> {
  const pages = await apiAdminListPages();
  const found = pages.find((p) => p.slug === SALES_PAGE_SLUG);
  if (!found) return emptySalesPage();
  const page = await apiAdminGetPage(found.id);
  return salesPageFromApi(page);
}

export async function saveSalesModel(
  model: SalesPageModel,
  opts: { publish?: boolean } = {},
): Promise<SalesPageModel> {
  const sections = salesPageToSections(model);
  const title = model.title || 'Отдел продаж';
  const slug = model.slug || SALES_PAGE_SLUG;
  let page: AdminPageRead;

  if (model.pageId) {
    page = await apiAdminUpdatePage(model.pageId, {
      version: model.version,
      title,
      sections,
    }).catch(async (e) => {
      if (e instanceof ApiError && e.status === 409) {
        const fresh = await apiAdminGetPage(model.pageId!);
        return apiAdminUpdatePage(model.pageId!, {
          version: fresh.version,
          title,
          sections,
        });
      }
      throw e;
    });
  } else {
    try {
      page = await apiAdminCreatePage({
        slug,
        title,
        template: 'default',
        sections,
      });
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        const pages = await apiAdminListPages();
        const found = pages.find((p) => p.slug === slug);
        if (found) {
          const fresh = await apiAdminGetPage(found.id);
          page = await apiAdminUpdatePage(found.id, {
            version: fresh.version,
            title,
            sections,
          });
        } else {
          throw new ApiError(409, 'Страница с таким slug уже существует.');
        }
      } else {
        throw e;
      }
    }
  }

  if (opts.publish && page.status !== 'published') {
    page = await apiAdminPublishPage(page.id, page.version);
  }

  return salesPageFromApi(page);
}