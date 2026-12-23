// Модель новости для админки.
// Блочный контент + мета (category, tags, views, author, date, relatedIds)
// хранятся в body как JSON-обёртка:
//   { blocks: [...], category, tags, views, author, date, relatedIds }
// Штатные поля API: title, slug, excerpt, cover_id.

export type NewsBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'image'; imageId: string; imageUrl: string; alt: string; caption: string }
  | { type: 'quote'; text: string }
  | { type: 'link'; label: string; url: string }
  | { type: 'list'; items: string[] };

export interface AdminNewsItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverId: string;
  coverUrl: string;
  status: string;
  version: number;
  publishedAt: string | null;

  // из body-JSON:
  blocks: NewsBlock[];
  category: string;
  tags: string[];
  views: string;
  author: string;
  date: string;
  relatedIds: string[];
}

export function emptyAdminNews(): AdminNewsItem {
  return {
    id: '',
    slug: '',
    title: '',
    excerpt: '',
    coverId: '',
    coverUrl: '',
    status: 'draft',
    version: 0,
    publishedAt: null,
    blocks: [{ type: 'paragraph', text: '' }],
    category: '',
    tags: [''],
    views: '',
    author: '',
    date: '',
    relatedIds: [],
  };
}

export function normalizeNewsSlug(raw: string): string {
  return raw.trim().replace(/^\/+/, '');
}

export function newsSlugFromTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9а-яё\s-]/gi, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'news';
}

// ---------- Блоки: нормализация ----------

function normalizeBlock(raw: unknown): NewsBlock | null {
  if (!raw || typeof raw !== 'object') return null;
  const b = raw as Record<string, unknown>;
  const t = typeof b.type === 'string' ? b.type : '';
  const s = (v: unknown) => (typeof v === 'string' ? v : '');
  switch (t) {
    case 'paragraph':
      return { type: 'paragraph', text: s(b.text) };
    case 'heading':
      return { type: 'heading', level: (b.level === 3 ? 3 : 2) as 2 | 3, text: s(b.text) };
    case 'image':
      return {
        type: 'image',
        imageId: s(b.imageId),
        imageUrl: s(b.imageUrl),
        alt: s(b.alt),
        caption: s(b.caption),
      };
    case 'quote':
      return { type: 'quote', text: s(b.text) };
    case 'link':
      return { type: 'link', label: s(b.label), url: s(b.url) };
    case 'list':
      return { type: 'list', items: Array.isArray(b.items) ? b.items.map((x) => String(x ?? '')) : [''] };
    default:
      return null;
  }
}

export interface NewsBodyEnvelope {
  blocks: NewsBlock[];
  category: string;
  tags: string[];
  views: string;
  author: string;
  date: string;
  relatedIds: string[];
}

export function parseNewsBody(body: string | null | undefined): NewsBodyEnvelope {
  const empty: NewsBodyEnvelope = {
    blocks: [{ type: 'paragraph', text: '' }],
    category: '',
    tags: [''],
    views: '',
    author: '',
    date: '',
    relatedIds: [],
  };
  if (!body || !body.trim()) return empty;
  try {
    const parsed = JSON.parse(body);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const o = parsed as Record<string, unknown>;
      const blocksRaw = Array.isArray(o.blocks) ? o.blocks : [];
      const blocks = blocksRaw.map(normalizeBlock).filter((b): b is NewsBlock => b !== null);
      return {
        blocks: blocks.length ? blocks : [{ type: 'paragraph', text: '' }],
        category: typeof o.category === 'string' ? o.category : '',
        tags: Array.isArray(o.tags) ? o.tags.map((x) => String(x ?? '')) : [''],
        views: typeof o.views === 'string' ? o.views : '',
        author: typeof o.author === 'string' ? o.author : '',
        date: typeof o.date === 'string' ? o.date : '',
        relatedIds: Array.isArray(o.relatedIds) ? o.relatedIds.map((x) => String(x ?? '')) : [],
      };
    }
  } catch {
    /* не JSON — считаем, что это один абзац */
  }
  return { ...empty, blocks: [{ type: 'paragraph', text: body }] };
}

export function serializeNewsBody(m: AdminNewsItem): string {
  const env: NewsBodyEnvelope = {
    blocks: m.blocks.length ? m.blocks : [{ type: 'paragraph', text: '' }],
    category: m.category,
    tags: m.tags.filter((t) => t.trim()),
    views: m.views,
    author: m.author,
    date: m.date,
    relatedIds: m.relatedIds,
  };
  return JSON.stringify(env);
}