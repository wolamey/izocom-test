// Модель страницы «Всё о трубах» (обзорная страница блога).
// Секции:
//   hero        — первый экран (title/eyebrow/text + packed-JSON image_url/image_alt)
//   features    — «Сетка статей» (variant=about-pipes-grid): load_more_text/load_more_enabled/articles_per_page
//                 «Популярное» (variant=about-pipes-popular): popular_posts
//                 «Последние новости» (variant=about-pipes-news): news_items
//                 «Облако тегов» (variant=about-pipes-tags): sidebar_tags
//   cta         — финальный CTA
//
// Дизайн-поля упаковываются в packed-JSON в конец штатных строковых полей
// (heading/text/body/icon/eyebrow) с маркером "\n\n@@".

import type { AdminPageRead, PublicPage, PublicPageSection, SectionWrite } from './api';

export const ABOUT_PIPES_PAGE_SLUG = 'about-pipes';

// ---------- Типы ----------

export interface AboutPipesPopularPost {
  slug: string;
  title: string;
  views: string;
  date: string;
}

export interface AboutPipesNewsItem {
  slug: string;
  title: string;
  imageId: string;
  image: string;
}

export interface AboutPipesTag {
  name: string;
  count: string;
}

export interface AboutPipesPageModel {
  pageId: string | null;
  slug: string;
  title: string;
  status: 'draft' | 'published' | 'archived' | 'missing';
  version: number;
  publishedAt: string | null;

  heroBadge: string;
  heroTitleFirst: string;
  /** Описание страницы (одно поле, абзацы через \n\n) */
  heroText: string;
  heroImage: string;
  heroImageId: string;
  heroImageAlt: string;

  loadMoreText: string;
  loadMoreEnabled: boolean;
  articlesPerPage: string;

  popularTitle: string;
  popularItems: AboutPipesPopularPost[];

  newsTitle: string;
  newsItems: AboutPipesNewsItem[];

  tagsTitle: string;
  tags: AboutPipesTag[];

  ctaTitleFirst: string;
  ctaTitleAccent: string;
  ctaText: string;
  ctaPrimaryButtonText: string;
  ctaPrimaryButtonLink: string;
  ctaSecondaryButtonText: string;
  ctaSecondaryButtonLink: string;

  unknownSections: { type: string; sort_order: number; payload: Record<string, unknown>; enabled: boolean }[];
}

// ---------- Пустые значения ----------

export const emptyAboutPipesPopularPost = (): AboutPipesPopularPost => ({ slug: '', title: '', views: '', date: '' });
export const emptyAboutPipesNewsItem = (): AboutPipesNewsItem => ({ slug: '', title: '', imageId: '', image: '' });
export const emptyAboutPipesTag = (): AboutPipesTag => ({ name: '', count: '' });

export function emptyAboutPipesPage(): AboutPipesPageModel {
  return {
    pageId: null,
    slug: ABOUT_PIPES_PAGE_SLUG,
    title: 'Всё о трубах',
    status: 'missing',
    version: 0,
    publishedAt: null,

    heroBadge: '',
    heroTitleFirst: '',
    heroText: '',
    heroImage: '',
    heroImageId: '',
    heroImageAlt: '',

    loadMoreText: '',
    loadMoreEnabled: true,
    articlesPerPage: '',

    popularTitle: '',
    popularItems: [emptyAboutPipesPopularPost()],

    newsTitle: '',
    newsItems: [emptyAboutPipesNewsItem()],

    tagsTitle: '',
    tags: [emptyAboutPipesTag()],

    ctaTitleFirst: '',
    ctaTitleAccent: '',
    ctaText: '',
    ctaPrimaryButtonText: '',
    ctaPrimaryButtonLink: '',
    ctaSecondaryButtonText: '',
    ctaSecondaryButtonLink: '',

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
function stripAccent(full: string, accent: string): string {
  if (!accent) return full;
  const f = full.trim();
  const a = accent.trim();
  if (a && f.endsWith(a)) return f.slice(0, f.length - a.length).trim();
  return f;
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

// ---------- Разбор API → модель ----------

export function aboutPipesPageFromApi(page: PublicPage | AdminPageRead): AboutPipesPageModel {
  const m = emptyAboutPipesPage();
  m.pageId = page.id;
  m.slug = page.slug;
  m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.status = ((page as AdminPageRead).status ?? 'published') as AboutPipesPageModel['status'];
  m.publishedAt = page.published_at ?? null;

  const sections: PublicPageSection[] = [...(page.sections ?? [])].sort((a, b) => a.sort_order - b.sort_order);

  for (const sec of sections) {
    const p = (sec.payload ?? {}) as Dict;
    switch (sec.type) {
      case 'hero': {
        const ex = extraOf(p, 'text', 'eyebrow');
        m.heroBadge = str(ex.badge) || cleanPayloadString(p.eyebrow);
        m.heroTitleFirst = cleanPayloadString(str(p.title));
        m.heroText = cleanPayloadString(p.text);
        m.heroImageId = str(p.image_id);
        m.heroImage = str(ex.image_url) || (isRealUuid(m.heroImageId) ? mediaFallbackUrl(m.heroImageId) : '');
        m.heroImageAlt = str(ex.image_alt);
        break;
      }
      case 'features': {
        const ex = extraOf(p);
        if (ex.variant === 'about-pipes-grid') {
          m.loadMoreText = str(ex.load_more_text);
          m.loadMoreEnabled = ex.load_more_enabled !== false;
          m.articlesPerPage = str(ex.articles_per_page);
        } else if (ex.variant === 'about-pipes-popular') {
          m.popularTitle = cleanPayloadString(p.heading);
          const pops = Array.isArray(ex.popular_posts) ? (ex.popular_posts as Dict[]) : [];
          if (pops.length) {
            m.popularItems = pops.map((pp) => ({
              slug: str(pp.slug),
              title: str(pp.title),
              views: str(pp.views),
              date: str(pp.date),
            }));
          }
        } else if (ex.variant === 'about-pipes-news') {
          m.newsTitle = cleanPayloadString(p.heading);
          const news = Array.isArray(ex.news_items) ? (ex.news_items as Dict[]) : [];
          if (news.length) {
            m.newsItems = news.map((n) => {
              const imageId = str(n.image_id);
              const image = str(n.image_url) || (isRealUuid(imageId) ? mediaFallbackUrl(imageId) : '');
              return { slug: str(n.slug), title: str(n.title), imageId, image };
            });
          }
        } else if (ex.variant === 'about-pipes-tags') {
          m.tagsTitle = cleanPayloadString(p.heading);
          const tags = Array.isArray(ex.sidebar_tags) ? (ex.sidebar_tags as Dict[]) : [];
          if (tags.length) {
            m.tags = tags.map((t) => ({ name: str(t.name), count: str(t.count) }));
          }
        }
        break;
      }
      case 'cta': {
        const ex = extraOf(p);
        const fullHeading = cleanPayloadString(p.heading);
        const accent = str(ex.accent);
        m.ctaTitleFirst = stripAccent(fullHeading, accent);
        m.ctaTitleAccent = accent;
        m.ctaText = cleanPayloadString(p.text);
        m.ctaPrimaryButtonText = str(ex.primary_button_text) || str((p.button as Dict)?.label);
        m.ctaPrimaryButtonLink = str(ex.primary_button_link) || str((p.button as Dict)?.url);
        m.ctaSecondaryButtonText = str(ex.secondary_button_text);
        m.ctaSecondaryButtonLink = str(ex.secondary_button_link);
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

export function aboutPipesPageToSections(m: AboutPipesPageModel): SectionWrite[] {
  const sections: SectionWrite[] = [];
  const push = (enabled: boolean, type: string, payload: Dict) =>
    sections.push({ enabled, content: { type, payload } });

  // 1. HERO
  {
    const title = m.heroTitleFirst.trim() || m.title;
    const heroPayload: Dict = {
      title,
      eyebrow: m.heroBadge || undefined,
      text: m.heroText || undefined,
      image_id: isRealUuid(m.heroImageId) ? m.heroImageId : undefined,
    };
    const ex = nonEmptyExtra({
      image_url: m.heroImage || undefined,
      image_alt: m.heroImageAlt,
    });
    putPackedExtra(heroPayload, ['text', 'eyebrow'], ex);
    push(true, 'hero', heroPayload);
  }

  // 2. СЕТКА СТАТЕЙ (features, variant=about-pipes-grid)
  {
    const payload: Dict = {
      heading: 'Статьи блога',
      items: [{ title: '-', text: '-' }],
    };
    const ex = nonEmptyExtra({
      variant: 'about-pipes-grid',
      load_more_text: m.loadMoreText,
      load_more_enabled: m.loadMoreEnabled,
      articles_per_page: m.articlesPerPage,
    });
    putPackedExtra(payload, ['heading'], ex);
    push(true, 'features', payload);
  }

  // 3. ПОПУЛЯРНОЕ (features, variant=about-pipes-popular)
  {
    const items = m.popularItems.filter((p) => p.slug.trim() || p.title.trim());
    if (items.length || m.popularTitle.trim()) {
      const payload: Dict = {
        heading: m.popularTitle.trim() || 'Популярное в блоге',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'about-pipes-popular',
        popular_posts: items.map((p) => nonEmptyExtra({ slug: p.slug, title: p.title, views: p.views, date: p.date })),
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  // 4. ПОСЛЕДНИЕ НОВОСТИ (features, variant=about-pipes-news)
  {
    const items = m.newsItems.filter((n) => n.slug.trim() || n.title.trim() || n.imageId);
    if (items.length || m.newsTitle.trim()) {
      const payload: Dict = {
        heading: m.newsTitle.trim() || 'Последние новости',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'about-pipes-news',
        news_items: items.map((n) => nonEmptyExtra({
          slug: n.slug,
          title: n.title,
          image_id: isRealUuid(n.imageId) ? n.imageId : undefined,
          image_url: n.image || undefined,
        })),
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  // 5. ОБЛАКО ТЕГОВ (features, variant=about-pipes-tags)
  {
    const tags = m.tags.filter((t) => t.name.trim());
    if (tags.length || m.tagsTitle.trim()) {
      const payload: Dict = {
        heading: m.tagsTitle.trim() || 'Облако тегов',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'about-pipes-tags',
        sidebar_tags: tags.map((t) => nonEmptyExtra({ name: t.name, count: t.count })),
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  // 6. CTA
  {
    const payload: Dict = {
      heading: m.ctaTitleFirst.trim() || 'Связаться с нами',
      text: m.ctaText || undefined,
      button: {
        label: m.ctaPrimaryButtonText || 'Запросить расчёт',
        url: /^https?:\/\//i.test(m.ctaPrimaryButtonLink) ? m.ctaPrimaryButtonLink : 'https://front.izocom.dev-regiuslab.by/#/request',
      },
    };
    putPackedExtra(payload, ['text', 'heading'], nonEmptyExtra({
      variant: 'about-pipes-cta',
      accent: m.ctaTitleAccent,
      primary_button_text: m.ctaPrimaryButtonText,
      primary_button_link: m.ctaPrimaryButtonLink,
      secondary_button_text: m.ctaSecondaryButtonText,
      secondary_button_link: m.ctaSecondaryButtonLink,
    }));
    push(true, 'cta', payload);
  }

  for (const u of m.unknownSections) push(u.enabled, u.type, sanitizePayload(u.type, u.payload));

  return sections.map((sec) => ({
    ...sec,
    content: { ...sec.content, payload: sanitizePayload(sec.content.type, stripNullish(sec.content.payload)) },
  }));
}