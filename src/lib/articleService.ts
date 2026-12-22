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
  ARTICLE_SECTION_TEMPLATE,
  articleFromApi,
  articleToSections,
  emptyArticle,
  normalizeArticleSlug,
  sectionFromSlugOrTemplate,
  slugFromTitle,
} from './article';
import type { ArticleModel, ArticleSection } from './article';

/** Список всех статей (обоих разделов) или только одного раздела */
export async function listArticles(section?: ArticleSection): Promise<AdminPageListItem[]> {
  const pages = await apiAdminListPages();
  const templates = Object.values(ARTICLE_SECTION_TEMPLATE);
  return pages.filter((p) => {
    const isArticle = p.template ? templates.includes(p.template) : false;
    if (!isArticle) return false;
    if (!section) return true;
    return p.template === ARTICLE_SECTION_TEMPLATE[section];
  });
}

export async function loadArticle(id: string): Promise<ArticleModel> {
  const page = await apiAdminGetPage(id);
  return articleFromApi(page);
}

export async function saveArticle(
  model: ArticleModel,
  opts: { publish?: boolean } = {},
): Promise<ArticleModel> {
  const sections = articleToSections(model);
  const title = model.title || 'Статья';
  const template = ARTICLE_SECTION_TEMPLATE[model.section];
  const prefix = model.section === 'energy' ? 'energy-' : 'about-pipes-';
  const slug = model.slug || normalizeArticleSlug(slugFromTitle(model.title), model.section) || `${prefix}article`;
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
        template,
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

  return articleFromApi(page);
}

export async function deleteArticle(model: ArticleModel): Promise<void> {
  if (!model.pageId) return;
  await apiAdminDeletePage(model.pageId, model.version);
}

export { emptyArticle, normalizeArticleSlug, slugFromTitle, sectionFromSlugOrTemplate };