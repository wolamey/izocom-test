// Модель проекта (объекта) «Наши объекты» (projects).
// Шаблон: project. Slug: projects-<slug>. Публичный URL: /projects/<slug>.
// Секции:
//   hero        — title/eyebrow/text + packed-JSON category/date/image_url
//   rich_text   — блочный контент (JSON блоков в body)
//
// Дизайн-поля упаковываются в packed-JSON в конец штатных строковых полей
// (heading/text/body/icon/eyebrow) с маркером "\n\n@@".

import type { AdminPageRead, PublicPage, PublicPageSection, SectionWrite } from './api';

export const PROJECT_TEMPLATE = 'project';
export const PROJECT_SLUG_PREFIX = 'projects-';

export type ProjectBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'image'; imageId: string; imageUrl: string; alt: string; caption: string }
  | { type: 'quote'; text: string }
  | { type: 'link'; label: string; url: string }
  | { type: 'list'; items: string[] };

export interface ProjectModel {
  pageId: string | null;
  slug: string;
  originalSlug: string;
  title: string;
  category: string;
  date: string;
  intro: string;
  imageId: string;
  imageUrl: string;
  blocks: ProjectBlock[];
  version: number;
  publishedAt: string | null;
}

export function emptyProject(): ProjectModel {
  return {
    pageId: null,
    slug: '',
    originalSlug: '',
    title: '',
    category: 'Объекты',
    date: '',
    intro: '',
    imageId: '',
    imageUrl: '',
    blocks: [{ type: 'paragraph', text: '' }],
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

export function normalizeProjectSlug(raw: string): string {
  const s = raw.trim().replace(/^\/+/, '');
  if (!s) return '';
  if (s.startsWith(PROJECT_SLUG_PREFIX)) return s;
  return PROJECT_SLUG_PREFIX + s;
}

export function stripProjectPrefix(slug: string): string {
  return slug.startsWith(PROJECT_SLUG_PREFIX) ? slug.slice(PROJECT_SLUG_PREFIX.length) : slug;
}

export function projectSlugFromTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9а-яё\s-]/gi, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'project';
}

// ---------- Блоки ----------

function normalizeBlock(raw: unknown): ProjectBlock | null {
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

function parseBlocks(raw: string): ProjectBlock[] {
  if (!raw.trim()) return [{ type: 'paragraph', text: '' }];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const blocks = parsed.map(normalizeBlock).filter((b): b is ProjectBlock => b !== null);
      return blocks.length ? blocks : [{ type: 'paragraph', text: '' }];
    }
  } catch {
    /* не JSON — считаем, что это один абзац */
  }
  return [{ type: 'paragraph', text: raw }];
}

// ---------- Разбор API → модель ----------

export function projectFromApi(page: PublicPage | AdminPageRead): ProjectModel {
  const m = emptyProject();
  m.pageId = page.id;
  m.slug = page.slug;
  m.originalSlug = page.slug;
  m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.publishedAt = page.published_at ?? null;

  const sections: PublicPageSection[] = [...(page.sections ?? [])].sort((a, b) => a.sort_order - b.sort_order);

  for (const sec of sections) {
    const p = (sec.payload ?? {}) as Dict;
    switch (sec.type) {
      case 'hero': {
        const ex = extraOf(p, 'text', 'eyebrow');
        m.title = cleanPayloadString(str(p.title)) || m.title;
        m.category = str(ex.category) || cleanPayloadString(p.eyebrow) || m.category;
        m.date = str(ex.date);
        m.intro = cleanPayloadString(p.text);
        m.imageId = str(p.image_id);
        m.imageUrl = str(ex.image_url) || (isRealUuid(m.imageId) ? mediaFallbackUrl(m.imageId) : '');
        break;
      }
      case 'rich_text': {
        const raw = cleanPayloadString(p.body);
        m.blocks = parseBlocks(raw);
        break;
      }
      default:
        break;
    }
  }

  return m;
}

// ---------- Сборка секций ----------

export function projectToSections(m: ProjectModel): SectionWrite[] {
  const sections: SectionWrite[] = [];
  const push = (enabled: boolean, type: string, payload: Dict) =>
    sections.push({ enabled, content: { type, payload } });

  // 1. HERO
  {
const heroPayload: Dict = {
  title: m.title.trim() || '-',
  eyebrow: m.category.trim() || '-',
  text: m.intro.trim() || ' ',
  image_id: isRealUuid(m.imageId) ? m.imageId : undefined,
};
    const ex = nonEmptyExtra({
      category: m.category,
      date: m.date,
      image_url: m.imageUrl || (isRealUuid(m.imageId) ? mediaFallbackUrl(m.imageId) : undefined),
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

  return sections.map((sec) => ({
    ...sec,
    content: { ...sec.content, payload: stripNullish(sec.content.payload) },
  }));
}