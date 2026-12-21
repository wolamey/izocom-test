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
  STANDARDS_PAGE_SLUG,
  standardsPageFromApi,
  standardsPageToSections,
  emptyStandardsPage,
} from './standardsPage';
import type { StandardsPageModel } from './standardsPage';

export async function loadStandardsModel(): Promise<StandardsPageModel> {
  const pages = await apiAdminListPages();
  const found = pages.find((p) => p.slug === STANDARDS_PAGE_SLUG);
  if (!found) return emptyStandardsPage();
  const page = await apiAdminGetPage(found.id);
  return standardsPageFromApi(page);
}

export async function saveStandardsModel(
  model: StandardsPageModel,
  opts: { publish?: boolean } = {},
): Promise<StandardsPageModel> {
  const sections = standardsPageToSections(model);
  const title = model.title || 'Нормативные документы';
  const slug = model.slug || STANDARDS_PAGE_SLUG;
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

  return standardsPageFromApi(page);
}