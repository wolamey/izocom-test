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
  ENERGY_ARTICLE_TEMPLATE,
  ENERGY_SLUG_PREFIX,
  emptyEnergyArticle,
  energyArticleFromApi,
  energyArticleToSections,
} from './energyArticle';
import type { EnergyArticleModel } from './energyArticle';

export async function listEnergyArticles(): Promise<AdminPageListItem[]> {
  const pages = await apiAdminListPages();
  return pages.filter(
    (p) => p.slug.startsWith(ENERGY_SLUG_PREFIX) || p.template === ENERGY_ARTICLE_TEMPLATE,
  );
}

export async function loadEnergyArticle(id: string): Promise<EnergyArticleModel> {
  const page = await apiAdminGetPage(id);
  return energyArticleFromApi(page);
}

export async function saveEnergyArticle(
  model: EnergyArticleModel,
  opts: { publish?: boolean } = {},
): Promise<EnergyArticleModel> {
  const sections = energyArticleToSections(model);
  const title = model.title || 'Статья';
  const slug = model.slug || `${ENERGY_SLUG_PREFIX}article`;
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
        template: ENERGY_ARTICLE_TEMPLATE,
        sections,
      });
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        throw new ApiError(409, 'Статья с таким slug уже существует. Укажите другой slug.');
      }
      throw e;
    }
  }

  if (opts.publish && page.status !== 'published') {
    page = await apiAdminPublishPage(page.id, page.version);
  }

  return energyArticleFromApi(page);
}

export async function deleteEnergyArticle(model: EnergyArticleModel): Promise<void> {
  if (!model.pageId) return;
  await apiAdminDeletePage(model.pageId, model.version);
}

export function slugFromTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9а-яё\s-]/gi, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'article';
}

export function normalizeSlug(raw: string): string {
  const s = raw.trim().replace(/^\/+/, '');
  if (!s) return '';
  if (s.startsWith(ENERGY_SLUG_PREFIX)) return s;
  return `${ENERGY_SLUG_PREFIX}${s}`;
}
export { emptyEnergyArticle };