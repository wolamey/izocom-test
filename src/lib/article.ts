// Общая модель статьи для двух статейных страниц: «Энергоэффективность» и «Всё о трубах».
// Раздел определяется полем section: 'energy' | 'about-pipes'.
// Slug хранится с префиксом: energy-<slug> / about-pipes-<slug>.
// Шаблон: energy-article / about-pipes-article.

import type { AdminPageRead, PublicPage, PublicPageSection, SectionWrite } from '../lib/api';

export type ArticleSection = 'energy' | 'about-pipes';

export const ARTICLE_SECTION_PREFIX: Record<ArticleSection, string> = {
  energy: 'energy-',
  'about-pipes': 'about-pipes-',
};

export const ARTICLE_SECTION_TEMPLATE: Record<ArticleSection, string> = {
  energy: 'energy-article',
  'about-pipes': 'about-pipes-article',
};

export const ARTICLE_SECTION_LABEL: Record<ArticleSection, string> = {
  energy: 'Энергоэффективность',
  'about-pipes': 'Всё о трубах',
};

export type ArticleBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'image'; imageId: string; imageUrl: string; alt: string; caption: string }
  | { type: 'quote'; text: string }
  | { type: 'link'; label: string; url: string }
  | { type: 'list'; items: string[] };

export interface ArticleModel {
  pageId: string | null;
  section: ArticleSection;
  /** Полный slug: `<prefix><slug>` */
  slug: string;
  /** Исходный slug (при загрузке) — для определения, изменился ли slug */
  originalSlug: string;
  title: string;
  excerpt: string;
  blocks: ArticleBlock[];
  imageId: string;
  imageUrl: string;
  category: string;
  author: string;
  views: string;
  date: string;
  tags: string[];
  /** Slug'и похожих статей (выбранные в админке) */
  relatedSlugs: string[];
  status: 'draft' | 'published' | 'archived' | 'missing';
  version: number;
  publishedAt: string | null;
}

export function emptyArticle(section: ArticleSection = 'energy'): ArticleModel {
  return {
    pageId: null,
    section,
    slug: '',
    originalSlug: '',
    title: '',
    excerpt: '',
    blocks: [{ type: 'paragraph', text: '' }],
    imageId: '',
    imageUrl: '',
    category: section === 'energy' ? 'Энергоэффективность' : 'Всё о трубах',
    author: '',
    views: '',
    date: '',
    tags: [''],
    relatedSlugs: [],
    status: 'missing',
    version: 0,
    publishedAt: null,
  };
}

// ---------- Утилиты ----------

type Dict = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

const PACK_SEP = '\n\n@@';
const PACK_PREFIX = '{"__p":1,';
const PACK_MARKER = '@@{"__p":1,';
const EXTRA_STRING_FIELDS = ['heading', 'text', 'body', 'icon', 'eyebrow'];

function parsePackedInString(v: unknown): Dict | null {
  if (typeof v !== 'string') return null;
  const idx = v.indexOf(PACK_MARKER);
  if (idx === -1) return null;
  try {
    const parsed = JSON.parse(v.slice(idx + 2));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const { __p, ...rest } = parsed as Dict;
      void __p;
      return rest;
    }
  } catch { /* ignore */ }
  return null;
}

export function cleanPayloadString(v: unknown): string {
  if (typeof v !== 'string') return '';
  const idx = v.indexOf(PACK_MARKER);
  if (idx === -1) return v;
  return v.slice(0, idx).replace(/\n+$/, '').trim();
}

function extraOf(obj: Dict | null | undefined, ...stringFields: string[]): Dict {
  if (!obj) return {};
  const candidates = stringFields.length ? stringFields : EXTRA_STRING_FIELDS;
  const legacy = parsePackedInString(obj.__x) ?? parsePackedInString(obj.extra);
  if (legacy) return legacy;
  const legacyObj = obj.extra;
  if (legacyObj && typeof legacyObj === 'object' && !Array.isArray(legacyObj)) return legacyObj as Dict;
  for (const f of candidates) {
    const parsed = parsePackedInString(obj[f]);
    if (parsed) return parsed;
  }
  return {};
}

const nonEmptyExtra = (d: Dict): Dict => {
  const out: Dict = {};
  Object.entries(d).forEach(([k, v]) => {
    if (v === '' || v === null || v === undefined) return;
    if (Array.isArray(v) && v.length === 0) return;
    out[k] = v;
  });
  return out;
};

function packExtra(d: Dict): string {
  const out = nonEmptyExtra(d);
  for (const [k, v] of Object.entries(out)) {
    if (Array.isArray(v)) out[k] = Object.assign({}, ...v.map((x, i) => ({ [i]: x })));
  }
  return JSON.stringify(out).slice(1, -1);
}

function putPackedExtra(payload: Dict, fields: string[], ex: Dict, maxLen = 49000): void {
  if (!Object.keys(ex).length || !fields.length) return;
  const packed = PACK_SEP + PACK_PREFIX + packExtra(ex) + '}';
  const field =
    fields.find((f) => typeof payload[f] === 'string' && (payload[f] as string).trim()) ??
    fields.find((f) => f in payload) ?? fields[0];
  const base = typeof payload[field] === 'string' ? (payload[field] as string) : '';
  if ((base + packed).length > maxLen) return;
  payload[field] = base + packed;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (s: string) => UUID_RE.test(s);
const isRealUuid = (s: string) => isUuid(s) && !/^0{8}-0{4}-0{4}-0{4}-0{12}$/i.test(s);

function mediaFallbackUrl(id: string): string {
  return isRealUuid(id) ? `/media/${id.replace(/-/g, '')}.png` : '';
}

function stripNullish(d: Dict): Dict {
  const out: Dict = {};
  Object.entries(d).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === 'object' && !Array.isArray(v)) {
      const nested = stripNullish(v as Dict);
      if (Object.keys(nested).length) out[k] = nested;
    } else out[k] = v;
  });
  return out;
}

/** Определить раздел по slug (energy-... / about-pipes-...) или по template */
export function sectionFromSlugOrTemplate(slug: string, template?: string): ArticleSection {
  if (slug.startsWith('about-pipes-') || template === 'about-pipes-article') return 'about-pipes';
  return 'energy';
}

/** Нормализовать slug: добавить префикс раздела, если его нет */
export function normalizeArticleSlug(raw: string, section: ArticleSection): string {
  const s = raw.trim().replace(/^\/+/, '');
  if (!s) return '';
  const prefix = ARTICLE_SECTION_PREFIX[section];
  if (s.startsWith(prefix)) return s;
  for (const other of Object.values(ARTICLE_SECTION_PREFIX)) {
    if (s.startsWith(other)) return prefix + s.slice(other.length);
  }
  return prefix + s;
}

/** Убрать префикс раздела для публичного URL */
export function stripArticlePrefix(slug: string, section: ArticleSection): string {
  const prefix = ARTICLE_SECTION_PREFIX[section];
  return slug.startsWith(prefix) ? slug.slice(prefix.length) : slug;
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

// ---------- Блоки ----------

function normalizeBlock(raw: unknown): ArticleBlock | null {
  if (!raw || typeof raw !== 'object') return null;
  const b = raw as Dict;
  const t = str(b.type);
  switch (t) {
    case 'paragraph':
      return { type: 'paragraph', text: str(b.text) };
    case 'heading':
      return { type: 'heading', level: (b.level === 3 ? 3 : 2) as 2 | 3, text: str(b.text) };
    case 'image':
      return {
        type: 'image',
        imageId: str(b.imageId),
        imageUrl: str(b.imageUrl) || (isRealUuid(str(b.imageId)) ? mediaFallbackUrl(str(b.imageId)) : ''),
        alt: str(b.alt),
        caption: str(b.caption),
      };
    case 'quote':
      return { type: 'quote', text: str(b.text) };
    case 'link':
      return { type: 'link', label: str(b.label), url: str(b.url) };
    case 'list':
      return { type: 'list', items: Array.isArray(b.items) ? b.items.map((x) => String(x ?? '')) : [''] };
    default:
      return null;
  }
}

function parseBlocks(raw: string): ArticleBlock[] {
  if (!raw.trim()) return [{ type: 'paragraph', text: '' }];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const blocks = parsed.map(normalizeBlock).filter((b): b is ArticleBlock => b !== null);
      return blocks.length ? blocks : [{ type: 'paragraph', text: '' }];
    }
  } catch {
    /* не JSON — считаем, что это один абзац */
  }
  return [{ type: 'paragraph', text: raw }];
}

// ---------- Разбор API → модель ----------

export function articleFromApi(page: PublicPage | AdminPageRead): ArticleModel {
  const section = sectionFromSlugOrTemplate(page.slug, page.template);
  const m = emptyArticle(section);
  m.pageId = page.id;
  m.slug = page.slug;
  m.originalSlug = page.slug;
  m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.status = ((page as AdminPageRead).status ?? 'published') as ArticleModel['status'];
  m.publishedAt = page.published_at ?? null;

  const sections: PublicPageSection[] = [...(page.sections ?? [])].sort((a, b) => a.sort_order - b.sort_order);

  for (const sec of sections) {
    const p = (sec.payload ?? {}) as Dict;
    switch (sec.type) {
      case 'hero': {
        const ex = extraOf(p, 'text', 'eyebrow');
        m.title = cleanPayloadString(str(p.title)) || m.title;
        m.category = str(ex.category) || cleanPayloadString(p.eyebrow) || m.category;
        m.excerpt = cleanPayloadString(p.text);
        m.imageId = str(p.image_id);
        m.imageUrl = str(ex.image_url) || (isRealUuid(m.imageId) ? mediaFallbackUrl(m.imageId) : '');
        m.author = str(ex.author);
        m.views = str(ex.views);
        m.date = str(ex.date);
        break;
      }
      case 'rich_text': {
        const raw = cleanPayloadString(p.body);
        m.blocks = parseBlocks(raw);
        break;
      }
      case 'features': {
        const ex = extraOf(p);
        if (ex.variant === 'energy-article-tags' || ex.variant === 'about-pipes-article-tags') {
          const items = (p.items as Dict[]) ?? [];
          const tags = items.map((it) => str(it.title)).filter((t) => t);
          m.tags = tags.length ? tags : [''];
        } else if (ex.variant === 'energy-article-related' || ex.variant === 'about-pipes-article-related') {
          const items = (p.items as Dict[]) ?? [];
          m.relatedSlugs = items.map((it) => str(it.title)).filter((t) => t);
        }
        break;
      }
      default:
        break;
    }
  }

  return m;
}

// ---------- Сборка секций ----------

export function articleToSections(m: ArticleModel): SectionWrite[] {
  const sections: SectionWrite[] = [];
  const push = (enabled: boolean, type: string, payload: Dict) =>
    sections.push({ enabled, content: { type, payload } });

  // 1. HERO
  {
    const heroPayload: Dict = {
      title: m.title.trim() || '-',
      eyebrow: m.category.trim() || ARTICLE_SECTION_LABEL[m.section],
      text: m.excerpt.trim() || ' ',
      image_id: isRealUuid(m.imageId) ? m.imageId : undefined,
    };
    const ex = nonEmptyExtra({
      category: m.category,
      image_url: m.imageUrl || (isRealUuid(m.imageId) ? mediaFallbackUrl(m.imageId) : undefined),
      author: m.author,
      views: m.views,
      date: m.date,
    });
    putPackedExtra(heroPayload, ['text', 'eyebrow'], ex);
    push(true, 'hero', heroPayload);
  }

  // 2. RICH_TEXT
  {
    const blocks = m.blocks.length ? m.blocks : [{ type: 'paragraph' as const, text: '' }];
    push(true, 'rich_text', {
      heading: m.title.trim() || '-',
      body: JSON.stringify(blocks),
    });
  }

  // 3. FEATURES — теги
  {
    const tags = m.tags.filter((t) => t.trim());
    if (tags.length) {
      const payload: Dict = { heading: '-', items: tags.map((t) => ({ title: t, text: '-' })) };
      putPackedExtra(payload, ['heading'], { variant: `${m.section}-article-tags` });
      push(true, 'features', payload);
    }
  }

  // 4. FEATURES — похожие статьи
  {
    const related = m.relatedSlugs.filter((s) => s.trim());
    if (related.length) {
      const payload: Dict = { heading: '-', items: related.map((slug) => ({ title: slug, text: '-' })) };
      putPackedExtra(payload, ['heading'], { variant: `${m.section}-article-related` });
      push(true, 'features', payload);
    }
  }

  return sections.map((sec) => ({
    ...sec,
    content: { ...sec.content, payload: stripNullish(sec.content.payload) },
  }));
}