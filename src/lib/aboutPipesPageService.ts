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
  ABOUT_PIPES_PAGE_SLUG,
  aboutPipesPageFromApi,
  aboutPipesPageToSections,
  emptyAboutPipesPage,
} from './aboutPipesPage';
import type { AboutPipesPageModel } from './aboutPipesPage';

export async function loadAboutPipesModel(): Promise<AboutPipesPageModel> {
  const pages = await apiAdminListPages();
  const found = pages.find((p) => p.slug === ABOUT_PIPES_PAGE_SLUG);
  if (!found) return emptyAboutPipesPage();
  const page = await apiAdminGetPage(found.id);
  return aboutPipesPageFromApi(page);
}

export async function saveAboutPipesModel(
  model: AboutPipesPageModel,
  opts: { publish?: boolean } = {},
): Promise<AboutPipesPageModel> {
  const sections = aboutPipesPageToSections(model);
  const title = model.title || 'Всё о трубах';
  const slug = model.slug || ABOUT_PIPES_PAGE_SLUG;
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

  return aboutPipesPageFromApi(page);
}