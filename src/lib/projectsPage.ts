// Модель страницы «Наши объекты» (projects).
// Секции:
//   hero        — первый экран (title/eyebrow/text + packed-JSON accent)
//   features    — «Статистика» (variant=projects-stats): stats: [{ value, label }]
//                 «Сетка объектов» (variant=projects-grid): articles_per_page (сколько показывать до кнопки «Показать ещё»)
//
// Дизайн-поля упаковываются в packed-JSON в конец штатных строковых полей
// (heading/text/body/icon/eyebrow) с маркером "\n\n@@".

import type { AdminPageRead, PublicPage, PublicPageSection, SectionWrite } from './api';

export const PROJECTS_PAGE_SLUG = 'projects';

// ---------- Типы ----------

export interface ProjectsStat {
  value: string;
  label: string;
}

export interface ProjectsPageModel {
  pageId: string | null;
  slug: string;
  title: string;
  status: 'draft' | 'published' | 'archived' | 'missing';
  version: number;
  publishedAt: string | null;

  heroBadge: string;
  heroTitleFirst: string;
  heroTitleAccent: string;
  heroText1: string;
  heroText2: string;

  stats: ProjectsStat[];

  /** Сколько объектов показывать до кнопки «Показать ещё» */
  articlesPerPage: string;

  unknownSections: { type: string; sort_order: number; payload: Record<string, unknown>; enabled: boolean }[];
}

// ---------- Пустые значения ----------

export const emptyProjectsStat = (): ProjectsStat => ({ value: '', label: '' });
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (s: string) => UUID_RE.test(s);
const isRealUuid = (s: string) => isUuid(s) && !/^0{8}-0{4}-0{4}-0{4}-0{12}$/i.test(s);
export function emptyProjectsPage(): ProjectsPageModel {
  return {
    pageId: null,
    slug: PROJECTS_PAGE_SLUG,
    title: 'Наши объекты',
    status: 'missing',
    version: 0,
    publishedAt: null,

    heroBadge: '',
    heroTitleFirst: '',
    heroTitleAccent: '',
    heroText1: '',
    heroText2: '',

    stats: [emptyProjectsStat(), emptyProjectsStat(), emptyProjectsStat(), emptyProjectsStat()],

    articlesPerPage: '',

    unknownSections: [],
  };
}

// ---------- Утилиты packed-JSON ----------

type Dict = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

const PACK_SEP = '\n\n@@';
const PACK_PREFIX = '{"__p":1,';
const EXTRA_STRING_FIELDS = ['heading', 'text', 'body', 'icon', 'eyebrow'];

function parsePackedInString(v: unknown): Dict | null {
  if (typeof v !== 'string') return null;
  const idx = v.indexOf(PACK_SEP + PACK_PREFIX);
  if (idx === -1) return null;
  try {
    const parsed = JSON.parse(v.slice(idx + PACK_SEP.length));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const { __p, ...rest } = parsed as Dict;
      void __p;
      return rest;
    }
  } catch { /* ignore */ }
  return null;
}

function extraOf(obj: Dict | null | undefined, ...stringFields: string[]): Dict {
  if (!obj) return {};
  const candidates = stringFields.length ? stringFields : EXTRA_STRING_FIELDS;
  const legacy = parsePackedInString(obj.__x) ?? parsePackedInString(obj.extra);
  if (legacy) return unpackExtras(legacy);
  const legacyObj = obj.extra;
  if (legacyObj && typeof legacyObj === 'object' && !Array.isArray(legacyObj)) return unpackExtras(legacyObj as Dict);
  for (const f of candidates) {
    const parsed = parsePackedInString(obj[f]);
    if (parsed) return unpackExtras(parsed);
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

export function unpackExtras(d: Dict | null | undefined): Dict {
  const out: Dict = {};
  Object.entries(d ?? {}).forEach(([k, v]) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const obj = v as Dict;
      const keys = Object.keys(obj);
      if (keys.length && keys.every((kk) => /^(0|[1-9][0-9]*)$/.test(kk))) {
        const arr: unknown[] = [];
        keys.slice().sort((a, b) => Number(a) - Number(b)).forEach((kk) => arr.push(unpackValue(obj[kk])));
        out[k] = arr;
      } else out[k] = unpackExtras(obj);
    } else out[k] = v;
  });
  return out;
}
function unpackValue(v: unknown): unknown {
  if (v && typeof v === 'object' && !Array.isArray(v)) return unpackExtras(v as Dict);
  if (Array.isArray(v)) return v.map(unpackValue);
  return v;
}

export function cleanPayloadString(v: unknown): string {
  if (typeof v !== 'string') return '';
  const idx = v.indexOf(PACK_SEP + PACK_PREFIX);
  if (idx === -1) return v;
  return v.slice(0, idx).replace(/\n+$/, '');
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

function stripAccent(full: string, accent: string): string {
  if (!accent) return full;
  const f = full.trim();
  const a = accent.trim();
  if (a && f.endsWith(a)) return f.slice(0, f.length - a.length).trim();
  return f;
}

// ---------- Разбор API → модель ----------

export function projectsPageFromApi(page: PublicPage | AdminPageRead): ProjectsPageModel {
  const m = emptyProjectsPage();
  m.pageId = page.id;
  m.slug = page.slug;
  m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.status = ((page as AdminPageRead).status ?? 'published') as ProjectsPageModel['status'];
  m.publishedAt = page.published_at ?? null;

  const sections: PublicPageSection[] = [...(page.sections ?? [])].sort((a, b) => a.sort_order - b.sort_order);

  for (const sec of sections) {
    const p = (sec.payload ?? {}) as Dict;
    switch (sec.type) {
      case 'hero': {
        const ex = extraOf(p, 'text', 'eyebrow');
        const paras = cleanPayloadString(p.text).split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
        const fullTitle = cleanPayloadString(str(p.title));
        const accent = str(ex.accent);
        m.heroBadge = str(ex.badge) || cleanPayloadString(p.eyebrow);
        m.heroTitleFirst = stripAccent(fullTitle, accent);
        m.heroTitleAccent = accent;
        m.heroText1 = paras[0] ?? '';
        m.heroText2 = paras[1] ?? '';
        break;
      }
      case 'features': {
        const ex = extraOf(p);
        if (ex.variant === 'projects-stats') {
          const stats = Array.isArray(ex.stats) ? (ex.stats as Dict[]) : [];
          if (stats.length) {
            m.stats = stats.map((s) => ({ value: str(s.value), label: str(s.label) }));
          }
        } else if (ex.variant === 'projects-grid') {
          m.articlesPerPage = str(ex.articles_per_page);
        }
        break;
      }
      default:
        m.unknownSections.push({ type: sec.type, sort_order: sec.sort_order, payload: p, enabled: (sec as { enabled?: boolean }).enabled ?? true });
    }
  }

  return m;
}

// ---------- Сборка секций для POST/PATCH ----------

const PAYLOAD_FIELDS: Record<string, string[]> = {
  hero: ['title', 'eyebrow', 'text', 'image_id', 'video_url', 'primary_cta', 'secondary_cta'],
  rich_text: ['heading', 'body'],
  features: ['heading', 'items'],
  numbers: ['items'],
  products_grid: ['heading', 'category_id', 'product_ids', 'filter', 'limit'],
  documents: ['heading', 'document_ids', 'category'],
  gallery: ['heading', 'media_ids'],
  dealers: ['heading', 'country', 'region'],
  news_feed: ['heading', 'limit', 'tags'],
  cta: ['heading', 'text', 'button', 'background'],
  contacts: ['contact_group', 'map'],
  faq: ['items'],
};

function sanitizePayload(type: string, p: Dict): Dict {
  const out: Dict = { ...p };
  const fields = PAYLOAD_FIELDS[type];
  if (fields) for (const k of Object.keys(out)) if (!fields.includes(k)) delete out[k];

  if (type === 'hero') {
    if (out.video_url && !/^https?:\/\//i.test(String(out.video_url))) delete out.video_url;
    for (const ctaKey of ['primary_cta', 'secondary_cta']) {
      const c = out[ctaKey];
      if (c && typeof c === 'object') {
        const cc = c as Dict;
        const label = str(cc.label).trim();
        const url = str(cc.url).trim();
        if (label && /^https?:\/\//i.test(url)) out[ctaKey] = { label, url };
        else delete out[ctaKey];
      } else if (c !== undefined && c !== null) delete out[ctaKey];
    }
    if (out.image_id && !isRealUuid(String(out.image_id))) delete out.image_id;
  }

  if (type === 'features' && Array.isArray(out.items)) {
    out.items = (out.items as Dict[]).map((it) => {
      const o: Dict = { ...it };
      const clean: Dict = {};
      if (typeof o.title === 'string' && o.title.trim()) clean.title = o.title;
      if (typeof o.text === 'string' && o.text) clean.text = o.text;
      if (typeof o.icon === 'string' && o.icon) {
        const iconHead = o.icon.split(PACK_SEP)[0].trim();
        if (isRealUuid(iconHead) || parsePackedInString(o.icon)) clean.icon = o.icon;
      }
      if (typeof o.image_id === 'string' && isRealUuid(o.image_id)) clean.image_id = o.image_id;
      if (typeof o.image_url === 'string' && o.image_url) clean.image_url = o.image_url;
      if (typeof o.date === 'string' && o.date) clean.date = o.date;
      if (typeof o.link === 'string' && o.link) clean.link = o.link;
      return clean;
    });
  }

  if (type === 'cta') {
    const b = out.button;
    if (b && typeof b === 'object') {
      const bb = b as Dict;
      const label = str(bb.label).trim() || 'Подробнее';
      const url = str(bb.url).trim();
      out.button = { label, url: /^https?:\/\//i.test(url) ? url : '#' };
    } else out.button = { label: 'Подробнее', url: '#' };
    if (out.background !== undefined && typeof out.background !== 'object') delete out.background;
  }

  return out;
}

export function projectsPageToSections(m: ProjectsPageModel): SectionWrite[] {
  const sections: SectionWrite[] = [];
  const push = (enabled: boolean, type: string, payload: Dict) =>
    sections.push({ enabled, content: { type, payload } });

  // 1. HERO
  {
    const text = [m.heroText1, m.heroText2].map((s) => s.trim()).filter(Boolean).join('\n\n');
    const title = m.heroTitleFirst.trim() || m.title;
    const heroPayload: Dict = { title, eyebrow: m.heroBadge || undefined, text: text || undefined };
    const ex = nonEmptyExtra({ accent: m.heroTitleAccent });
    putPackedExtra(heroPayload, ['text', 'eyebrow'], ex);
    push(true, 'hero', heroPayload);
  }

  // 2. СТАТИСТИКА (features, variant=projects-stats)
  {
    const stats = m.stats.filter((s) => s.value.trim() || s.label.trim());
    if (stats.length) {
      const payload: Dict = {
        heading: '-',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'projects-stats',
        stats: stats.map((s) => nonEmptyExtra({ value: s.value, label: s.label })),
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  // 3. СЕТКА ОБЪЕКТОВ (features, variant=projects-grid)
  {
    if (m.articlesPerPage.trim()) {
      const payload: Dict = {
        heading: '-',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'projects-grid',
        articles_per_page: m.articlesPerPage,
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  for (const u of m.unknownSections) push(u.enabled, u.type, sanitizePayload(u.type, u.payload));

  return sections.map((sec) => ({
    ...sec,
    content: { ...sec.content, payload: sanitizePayload(sec.content.type, stripNullish(sec.content.payload)) },
  }));
}