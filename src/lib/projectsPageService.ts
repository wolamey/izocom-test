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
  PROJECTS_PAGE_SLUG,
  projectsPageFromApi,
  projectsPageToSections,
  emptyProjectsPage,
} from './projectsPage';
import type { ProjectsPageModel } from './projectsPage';

export async function loadProjectsPageModel(): Promise<ProjectsPageModel> {
  const pages = await apiAdminListPages();
  const found = pages.find((p) => p.slug === PROJECTS_PAGE_SLUG);
  if (!found) return emptyProjectsPage();
  const page = await apiAdminGetPage(found.id);
  return projectsPageFromApi(page);
}

export async function saveProjectsPageModel(
  model: ProjectsPageModel,
  opts: { publish?: boolean } = {},
): Promise<ProjectsPageModel> {
  const sections = projectsPageToSections(model);
  const title = model.title || 'Наши объекты';
  const slug = model.slug || PROJECTS_PAGE_SLUG;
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

  return projectsPageFromApi(page);
}