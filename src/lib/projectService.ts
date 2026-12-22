import {
  ApiError,
  apiAdminCreatePage,
  apiAdminDeletePage,
  apiAdminGetPage,
  apiAdminListPages,
  apiAdminPublishPage,
  apiAdminUpdatePage,
} from './api';
import type { AdminPageListItem, AdminPageRead } from './api';
import {
  PROJECT_SLUG_PREFIX,
  PROJECT_TEMPLATE,
  emptyProject,
  normalizeProjectSlug,
  projectFromApi,
  projectSlugFromTitle,
  projectToSections,
} from './project';
import type { ProjectModel } from './project';

export async function listProjects(): Promise<AdminPageListItem[]> {
  const pages = await apiAdminListPages();
  return pages.filter(
    (p) => p.template === PROJECT_TEMPLATE || (p.slug ?? '').startsWith(PROJECT_SLUG_PREFIX),
  );
}

export async function loadProject(id: string): Promise<ProjectModel> {
  const page = await apiAdminGetPage(id);
  return projectFromApi(page);
}

export async function saveProject(model: ProjectModel): Promise<ProjectModel> {
  const sections = projectToSections(model);
  const title = model.title || 'Объект';
  const slug =
    model.slug ||
    normalizeProjectSlug(projectSlugFromTitle(model.title)) ||
    `${PROJECT_SLUG_PREFIX}project`;
  const slugChanged = !!slug && slug !== model.originalSlug;
  let page: AdminPageRead;

  if (model.pageId) {
    page = await apiAdminUpdatePage(model.pageId, {
      version: model.version,
      title,
      sections,
      ...(slugChanged ? { new_slug: slug } : {}),
    }).catch(async (e) => {
      if (e instanceof ApiError && e.status === 409) {
        const fresh = await apiAdminGetPage(model.pageId!);
        return apiAdminUpdatePage(model.pageId!, {
          version: fresh.version,
          title,
          sections,
          ...(slugChanged ? { new_slug: slug } : {}),
        });
      }
      throw e;
    });
  } else {
    try {
      page = await apiAdminCreatePage({
        slug,
        title,
        template: PROJECT_TEMPLATE,
        sections,
      });
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        throw new ApiError(409, 'Объект с таким slug уже существует. Укажите другой slug.');
      }
      throw e;
    }
  }

  if (page.status !== 'published') {
    page = await apiAdminPublishPage(page.id, page.version);
  }

  return projectFromApi(page);
}

export async function deleteProject(model: ProjectModel): Promise<void> {
  if (!model.pageId) return;
  await apiAdminDeletePage(model.pageId, model.version);
}

export { emptyProject, normalizeProjectSlug, projectSlugFromTitle };