import {
  ApiError,
  apiAdminCreateDocument,
  apiAdminDeleteDocument,
  apiAdminDocumentCategories,
  apiAdminGetDocument,
  apiAdminListDocuments,
  apiAdminPublishDocument,
  apiAdminUpdateDocument,
} from './api';
import type { AdminDocumentRead } from './api';
import type { AdminDocumentItem } from './documentsAdmin';

function fromApi(d: AdminDocumentRead): AdminDocumentItem {
  return {
    id: d.id,
    title: d.title ?? '',
    description: d.description ?? '',
    number: d.number ?? '',
    type: d.type ?? 'gost',
    fileId: d.file_id ?? '',
    category: d.category ?? '',
    sortOrder: d.sort_order ?? 0,
    status: d.status,
    version: d.version,
  };
}

export async function listAdminDocuments(params: {
  page?: number; limit?: number; q?: string; type?: string; category?: string;
} = {}): Promise<AdminDocumentItem[]> {
  const res = await apiAdminListDocuments({ page: 1, limit: 100, ...params });
  return res.data.map(fromApi);
}

export async function listDocumentCategories(): Promise<string[]> {
  return apiAdminDocumentCategories();
}

export async function loadAdminDocument(id: string): Promise<AdminDocumentItem> {
  const d = await apiAdminGetDocument(id);
  return fromApi(d);
}

/**
 * Создать документ и СРАЗУ опубликовать.
 * Черновиков нет: после POST сразу POST /publish с полученной version.
 */
export async function createAdminDocument(model: AdminDocumentItem): Promise<AdminDocumentItem> {
  const created = await apiAdminCreateDocument({
    title: model.title || 'Документ',
    description: model.description || undefined,
    number: model.number || undefined,
    type: model.type,
    file_id: model.fileId || undefined,
    category: model.category || undefined,
    sort_order: model.sortOrder || 0,
  });
  // Авто-публикация: сразу после создания
  const published = await apiAdminPublishDocument(created.id, created.version);
  return fromApi(published);
}

/**
 * Обновить документ (PATCH) и, если ещё не опубликован — сразу опубликовать.
 * При 409 (устаревшая version) — перечитать и повторить PATCH.
 */
export async function updateAdminDocument(model: AdminDocumentItem): Promise<AdminDocumentItem> {
  const payload = {
    title: model.title || 'Документ',
    description: model.description || undefined,
    number: model.number || undefined,
    type: model.type,
    file_id: model.fileId || undefined,
    category: model.category || undefined,
    sort_order: model.sortOrder || 0,
  };

  let doc: AdminDocumentRead;
  try {
    doc = await apiAdminUpdateDocument(model.id, { version: model.version, ...payload });
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      const fresh = await apiAdminGetDocument(model.id);
      doc = await apiAdminUpdateDocument(model.id, { version: fresh.version, ...payload });
    } else {
      throw e;
    }
  }

  // Авто-публикация, если статус не published
  if (doc.status !== 'published') {
    doc = await apiAdminPublishDocument(doc.id, doc.version);
  }
  return fromApi(doc);
}

export async function deleteAdminDocument(model: AdminDocumentItem): Promise<void> {
  if (!model.id) return;
  await apiAdminDeleteDocument(model.id, model.version);
}