// Модель страницы «Энергоэффективность» поверх конструктора страниц API.
// Секции:
//   hero        — первый экран (title/eyebrow/text + packed-JSON accent/stats)
//   features    — «Сертификация» (variant=energy-cert): выбранная статья + сайдбар
//                 «Технология» (variant=energy-tech): выбранная статья
//                 «Статьи» (variant=energy-news): заголовок/подзаголовок + слайдер
//   cta         — финальный CTA
//
// Дизайн-поля упаковываются в packed-JSON в конец штатных строковых полей
// (heading/text/body/icon) с маркером "\n\n@@" — как в homePage.ts/aboutPage.ts.

import type { AdminPageRead, PublicPage, PublicPageSection, SectionWrite } from './api';

export const ENERGY_PAGE_SLUG = 'energy';

// ---------- Типы ----------

export interface EnergyHeroStat {
  value: string;
  label: string;
  iconId: string;
  iconUrl: string;
}

export interface EnergyTag {
  name: string;
  count: string;
}

export interface EnergyPopularPost {
  title: string;
  views: string;
  category: string;
  link: string;
}

export interface EnergyCertCard {
  /** slug выбранной статьи (energy-article) для блока «Сертификация» */
  articleSlug: string;
  categoryIcon: string;
  categoryLabel: string;
  title: string;
  text: string;
  views: string;
  date: string;
  tags: string[];
}

export interface EnergyTechSection {
  /** slug выбранной статьи (energy-article) для блока «Технология» */
  articleSlug: string;
  categoryIcon: string;
  categoryLabel: string;
  title: string;
  paragraphs: string[];
  tags: string[];
}

export interface EnergyNewsCard {
  imageId: string;
  imageUrl: string;
  date: string;
  title: string;
  link: string;
}

export interface EnergyPageModel {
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
  heroStats: EnergyHeroStat[];

  certCard: EnergyCertCard;
  popularTitle: string;
  popularPosts: EnergyPopularPost[];
  tagsTitle: string;
  sidebarTags: EnergyTag[];

  techSection: EnergyTechSection;

  newsTitle: string;
  newsSubtitle: string;
  newsCards: EnergyNewsCard[];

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

export const emptyEnergyHeroStat = (): EnergyHeroStat => ({ value: '', label: '', iconId: '', iconUrl: '' });
export const emptyEnergyTag = (): EnergyTag => ({ name: '', count: '' });
export const emptyEnergyPopularPost = (): EnergyPopularPost => ({ title: '', views: '', category: '', link: '' });
export const emptyEnergyCertCard = (): EnergyCertCard => ({
  articleSlug: '', categoryIcon: '', categoryLabel: '',
  title: '', text: '', views: '', date: '', tags: [''],
});
export const emptyEnergyTechSection = (): EnergyTechSection => ({
  articleSlug: '', categoryIcon: '', categoryLabel: '',
  title: '', paragraphs: [''], tags: [''],
});
export const emptyEnergyNewsCard = (): EnergyNewsCard => ({ imageId: '', imageUrl: '', date: '', title: '', link: '' });

export function emptyEnergyPage(): EnergyPageModel {
  return {
    pageId: null,
    slug: ENERGY_PAGE_SLUG,
    title: 'Энергоэффективность',
    status: 'missing',
    version: 0,
    publishedAt: null,

    heroBadge: '',
    heroTitleFirst: '',
    heroTitleAccent: '',
    heroText1: '',
    heroText2: '',
    heroStats: [emptyEnergyHeroStat(), emptyEnergyHeroStat(), emptyEnergyHeroStat(), emptyEnergyHeroStat()],

    certCard: emptyEnergyCertCard(),
    popularTitle: '',
    popularPosts: [emptyEnergyPopularPost()],
    tagsTitle: '',
    sidebarTags: [emptyEnergyTag()],

    techSection: emptyEnergyTechSection(),

    newsTitle: '',
    newsSubtitle: '',
    newsCards: [emptyEnergyNewsCard()],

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
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => String(x ?? '')) : []);

const PACK_SEP = '\n\n@@';
const PACK_PREFIX = '{"__p":1,';
const EXTRA_STRING_FIELDS = ['heading', 'text', 'body', 'icon', 'eyebrow'];

function extraOf(obj: Dict | null | undefined, ...stringFields: string[]): Dict {
  if (!obj) return {};
  const candidates = stringFields.length ? stringFields : EXTRA_STRING_FIELDS;
  const legacy = parsePackedInString(obj.__x) ?? parsePackedInString(obj.extra);
  if (legacy) return unpackExtras(legacy);
  const legacyObj = obj.extra;
  if (legacyObj && typeof legacyObj === 'object' && !Array.isArray(legacyObj)) return unpackExtras(legacyObj as Dict);
  for (const f of candidates) { const parsed = parsePackedInString(obj[f]); if (parsed) return unpackExtras(parsed); }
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
      const obj = v as Dict; const keys = Object.keys(obj);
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
function parsePackedInString(v: unknown): Dict | null {
  if (typeof v !== 'string') return null;
  const idx = v.indexOf(PACK_SEP + PACK_PREFIX);
  if (idx === -1) return null;
  try {
    const parsed = JSON.parse(v.slice(idx + PACK_SEP.length));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) { const { __p, ...rest } = parsed as Dict; void __p; return rest; }
  } catch { /* ignore */ }
  return null;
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
    if (typeof v === 'object' && !Array.isArray(v)) { const nested = stripNullish(v as Dict); if (Object.keys(nested).length) out[k] = nested; }
    else out[k] = v;
  });
  return out;
}

function stripAccent(full: string, accent: string): string {
  if (!accent) return full;
  const f = full.trim(); const a = accent.trim();
  if (a && f.endsWith(a)) return f.slice(0, f.length - a.length).trim();
  return f;
}

// ---------- Разбор API → модель ----------

export function energyPageFromApi(page: PublicPage | AdminPageRead): EnergyPageModel {
  const m = emptyEnergyPage();
  m.pageId = page.id; m.slug = page.slug; m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.status = ((page as AdminPageRead).status ?? 'published') as EnergyPageModel['status'];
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
        const stats = Array.isArray(ex.stats) ? (ex.stats as Dict[]) : [];
        if (stats.length) m.heroStats = stats.map((s) => ({ value: str(s.value), label: str(s.label), iconId: str(s.icon_id), iconUrl: str(s.icon_url) }));
        break;
      }
      case 'features': {
        const ex = extraOf(p);
        const items = (p.items as Dict[]) ?? [];
        if (ex.variant === 'energy-cert') {
          m.certCard = {
            articleSlug: str(ex.article_slug),
            categoryIcon: str(ex.category_icon),
            categoryLabel: str(ex.category_label),
            title: cleanPayloadString(p.heading),
            text: cleanPayloadString(p.text),
            views: str(ex.views),
            date: str(ex.date),
            tags: strList(ex.tags),
          };
          if (!m.certCard.tags.length) m.certCard.tags = [''];
          m.popularTitle = str(ex.popular_title);
          const pops = Array.isArray(ex.popular_posts) ? (ex.popular_posts as Dict[]) : [];
          m.popularPosts = pops.length
            ? pops.map((pp) => ({ title: str(pp.title), views: str(pp.views), category: str(pp.category), link: str(pp.link) }))
            : m.popularPosts;
          m.tagsTitle = str(ex.tags_title);
          const stags = Array.isArray(ex.sidebar_tags) ? (ex.sidebar_tags as Dict[]) : [];
          m.sidebarTags = stags.length
            ? stags.map((t) => ({ name: str(t.name), count: str(t.count) }))
            : m.sidebarTags;
          void items;
        } else if (ex.variant === 'energy-tech') {
          m.techSection = {
            articleSlug: str(ex.article_slug),
            categoryIcon: str(ex.category_icon),
            categoryLabel: str(ex.category_label),
            title: cleanPayloadString(p.heading),
            paragraphs: items.length
              ? items.map((it) => cleanPayloadString(it.text)).filter((t) => t !== '')
              : [''],
            tags: strList(ex.tags),
          };
          if (!m.techSection.tags.length) m.techSection.tags = [''];
          if (!m.techSection.paragraphs.length) m.techSection.paragraphs = [''];
        } else if (ex.variant === 'energy-news') {
          m.newsTitle = cleanPayloadString(p.heading);
          m.newsSubtitle = str(ex.subtitle);
          m.newsCards = items.length
            ? items.map((it) => ({
                imageId: str(it.image_id),
                imageUrl: str(it.image_url),
                date: str(it.date),
                title: str(it.title),
                link: str(it.link),
              }))
            : m.newsCards;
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
        const cc = c as Dict; const label = str(cc.label).trim(); const url = str(cc.url).trim();
        if (label && /^https?:\/\//i.test(url)) out[ctaKey] = { label, url }; else delete out[ctaKey];
      } else if (c !== undefined && c !== null) delete out[ctaKey];
    }
    if (out.image_id && !isRealUuid(String(out.image_id))) delete out.image_id;
  }

  if (type === 'features' && Array.isArray(out.items)) {
    out.items = (out.items as Dict[]).map((it) => {
      const o: Dict = { ...it }; const clean: Dict = {};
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
      const bb = b as Dict; const label = str(bb.label).trim() || 'Подробнее'; const url = str(bb.url).trim();
      out.button = { label, url: /^https?:\/\//i.test(url) ? url : '#' };
    } else out.button = { label: 'Подробнее', url: '#' };
    if (out.background !== undefined && typeof out.background !== 'object') delete out.background;
  }

  return out;
}

export function energyPageToSections(m: EnergyPageModel): SectionWrite[] {
  const sections: SectionWrite[] = [];
  const push = (enabled: boolean, type: string, payload: Dict) =>
    sections.push({ enabled, content: { type, payload } });

  // 1. HERO
  {
    const text = [m.heroText1, m.heroText2].map((s) => s.trim()).filter(Boolean).join('\n\n');
    const title = m.heroTitleFirst.trim() || m.title;
    const heroPayload: Dict = { title, eyebrow: m.heroBadge || undefined, text: text || undefined };
    const ex = nonEmptyExtra({
      accent: m.heroTitleAccent,
      stats: m.heroStats.filter((s) => s.value || s.label).map((s) => nonEmptyExtra({ value: s.value, label: s.label, icon_id: s.iconId, icon_url: s.iconUrl })),
    });
    putPackedExtra(heroPayload, ['text', 'eyebrow'], ex);
    push(true, 'hero', heroPayload);
  }

  // 2. СЕРТИФИКАЦИЯ + САЙДБАР (features, variant=energy-cert)
  {
    const c = m.certCard;
    const hasContent =
      c.articleSlug.trim() || c.title.trim() || c.text.trim() || m.popularTitle.trim() ||
      m.popularPosts.some((p) => p.title.trim()) || m.tagsTitle.trim() || m.sidebarTags.some((t) => t.name.trim());
    if (hasContent) {
      const payload: Dict = {
        heading: c.title.trim() || '-',
        text: c.text.trim() || '-',
        // features требует min_length:1 для items
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'energy-cert',
        article_slug: c.articleSlug.trim(),
        category_icon: c.categoryIcon,
        category_label: c.categoryLabel,
        views: c.views,
        date: c.date,
        tags: c.tags.filter((t) => t.trim()),
        popular_title: m.popularTitle,
        popular_posts: m.popularPosts.filter((p) => p.title.trim()).map((p) => nonEmptyExtra({ title: p.title, views: p.views, category: p.category, link: p.link })),
        tags_title: m.tagsTitle,
        sidebar_tags: m.sidebarTags.filter((t) => t.name.trim()).map((t) => nonEmptyExtra({ name: t.name, count: t.count })),
      });
putPackedExtra(payload, ['heading'], ex);      push(true, 'features', payload);
    }
  }

  // 3. ТЕХНОЛОГИЯ (features, variant=energy-tech)
  {
    const t = m.techSection;
    const hasContent = t.articleSlug.trim() || t.title.trim() || t.paragraphs.some((p) => p.trim());
    if (hasContent) {
      const payload: Dict = {
        heading: t.title.trim() || '-',
        items: t.paragraphs.filter((p) => p.trim()).map((p) => ({ title: '-', text: p })),
      };
      // features требует min_length:1 для items
      if (!payload.items.length) payload.items = [{ title: '-', text: '-' }];
      const ex = nonEmptyExtra({
        variant: 'energy-tech',
        article_slug: t.articleSlug.trim(),
        category_icon: t.categoryIcon,
        category_label: t.categoryLabel,
        tags: t.tags.filter((x) => x.trim()),
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  // 4. СТАТЬИ (features, variant=energy-news)
  {
    const cards = m.newsCards.filter((n) => n.title.trim() || n.imageId);
    if (m.newsTitle.trim() || m.newsSubtitle.trim() || cards.length) {
      const payload: Dict = {
        heading: m.newsTitle.trim() || '-',
        items: cards.map((n) => ({
          title: n.title || '-',
          image_id: isRealUuid(n.imageId) ? n.imageId : undefined,
          image_url: n.imageUrl || (isRealUuid(n.imageId) ? mediaFallbackUrl(n.imageId) : undefined),
          date: n.date || undefined,
          link: n.link || undefined,
        })),
      };
      if (!payload.items.length) payload.items = [{ title: '-' }];
      putPackedExtra(payload, ['heading'], nonEmptyExtra({ variant: 'energy-news', subtitle: m.newsSubtitle }));
      push(true, 'features', payload);
    }
  }

  // 5. CTA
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
      variant: 'energy-cta',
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