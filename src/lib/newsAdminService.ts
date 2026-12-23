import {
  ApiError,
  apiAdminCreateNews,
  apiAdminDeleteNews,
  apiAdminGetNews,
  apiAdminListNews,
  apiAdminPublishNews,
  apiAdminUpdateNews,
} from './api';
import type { AdminNewsRead } from './api';
import {
  emptyAdminNews,
  newsSlugFromTitle,
  normalizeNewsSlug,
  parseNewsBody,
  serializeNewsBody,
} from './newsAdmin';
import type { AdminNewsItem } from './newsAdmin';

function fromApi(n: AdminNewsRead): AdminNewsItem {
  const env = parseNewsBody(n.body ?? '');
  return {
    id: n.id,
    slug: n.slug,
    title: n.title,
    excerpt: n.excerpt ?? '',
    coverId: n.cover_id ?? '',
    coverUrl: '',
    status: n.status,
    version: n.version,
    publishedAt: n.published_at ?? null,
    blocks: env.blocks,
    category: env.category,
    tags: env.tags,
    views: env.views,
    author: env.author,
    date: env.date,
    relatedIds: env.relatedIds,
  };
}

export async function listAdminNews(): Promise<AdminNewsItem[]> {
  const res = await apiAdminListNews({ page: 1, limit: 100 });
  return res.data.map(fromApi);
}

export async function loadAdminNews(id: string): Promise<AdminNewsItem> {
  const n = await apiAdminGetNews(id);
  return fromApi(n);
}

export async function createAdminNews(model: AdminNewsItem): Promise<AdminNewsItem> {
  const slug = normalizeNewsSlug(model.slug) || newsSlugFromTitle(model.title);
  const created = await apiAdminCreateNews({
    slug,
    title: model.title || 'Новость',
    excerpt: model.excerpt || undefined,
    body: serializeNewsBody(model),
    cover_id: model.coverId || undefined,
  });
  const published = await apiAdminPublishNews(created.id, created.version);
  return fromApi(published);
}

export async function updateAdminNews(model: AdminNewsItem): Promise<AdminNewsItem> {
  const body = serializeNewsBody(model);
  const updated = await apiAdminUpdateNews(model.id, {
    version: model.version,
    title: model.title || 'Новость',
    excerpt: model.excerpt || undefined,
    body,
    cover_id: model.coverId || undefined,
  }).catch(async (e) => {
    if (e instanceof ApiError && e.status === 409) {
      const fresh = await apiAdminGetNews(model.id);
      return apiAdminUpdateNews(model.id, {
        version: fresh.version,
        title: model.title || 'Новость',
        excerpt: model.excerpt || undefined,
        body,
        cover_id: model.coverId || undefined,
      });
    }
    throw e;
  });
  let page = updated;
  if (page.status !== 'published') {
    page = await apiAdminPublishNews(page.id, page.version);
  }
  return fromApi(page);
}

export async function deleteAdminNews(model: AdminNewsItem): Promise<void> {
  if (!model.id) return;
  await apiAdminDeleteNews(model.id, model.version);
}

export { emptyAdminNews, normalizeNewsSlug, newsSlugFromTitle };