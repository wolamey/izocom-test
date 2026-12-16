// Модель страницы «О компании» поверх конструктора страниц API («Изоком Пласт API»).
//
// Бэкенд отдаёт страницу как набор секций: { type, sort_order, enabled, payload }.
// Страница «about» собирается из типов:
//   hero        — первый экран (title/eyebrow/text + packed-JSON accent/stats)
//   features    — «Наши принципы» (variant=about-values), «Процесс» (variant=about-process),
//                 «Сертификация» (variant=about-cert)
//   rich_text   — заголовки «Корпоративной презентации» (variant=about-presentation)
//   gallery     — слайды презентации (media_ids + packed-JSON image_url_i/alt_i)
//   cta         — финальный CTA (heading/text/button + packed-JSON accent/buttons)
//
// Схемы additionalProperties: false — дизайн-поля упаковываются в packed-JSON в конец
// штатных строковых полей (heading/text/icon) с маркером "\n\n@@" — как в homePage.ts.
//
// accent заголовков: в title/heading кладётся ТОЛЬКО первая часть, accent — в packed-JSON.
// При чтении accent вырезается из title/heading, если там оказался (обратная совместимость).

import type { AdminPageRead, PublicPage, PublicPageSection, SectionWrite } from './api';

export const ABOUT_PAGE_SLUG = 'about';

// ---------- Типы блоков ----------

export interface AboutHeroStat {
  value: string;
  label: string;
  iconId: string;
  iconUrl: string;
}

export interface AboutValue {
  title: string;
  desc: string;
  iconId: string;
  iconUrl: string;
}

export interface AboutStep {
  step: string;
  title: string;
  desc: string;
}

export interface AboutSlide {
  imageId: string;
  imageUrl: string;
  alt: string;
}

export interface AboutPageModel {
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
  heroText3: string;
  heroStats: AboutHeroStat[];

  valuesTitle: string;
  valuesSubtitle: string;
  values: AboutValue[];

  processTitle: string;
  processSubtitle: string;
  steps: AboutStep[];

  certTitle: string;
  certSubtitle: string;
  certItems: string[];
  certButtonText: string;
  certButtonLink: string;

  presBadge: string;
  presTitle: string;
  presSubtitle: string;
  slides: AboutSlide[];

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

export const emptyAboutHeroStat = (): AboutHeroStat => ({ value: '', label: '', iconId: '', iconUrl: '' });
export const emptyAboutValue = (): AboutValue => ({ title: '', desc: '', iconId: '', iconUrl: '' });
export const emptyAboutStep = (): AboutStep => ({ step: '', title: '', desc: '' });
export const emptyAboutSlide = (): AboutSlide => ({ imageId: '', imageUrl: '', alt: '' });

export function emptyAboutPage(): AboutPageModel {
  return {
    pageId: null,
    slug: ABOUT_PAGE_SLUG,
    title: 'О компании',
    status: 'missing',
    version: 0,
    publishedAt: null,

    heroBadge: '',
    heroTitleFirst: '',
    heroTitleAccent: '',
    heroText1: '',
    heroText2: '',
    heroText3: '',
    heroStats: [emptyAboutHeroStat(), emptyAboutHeroStat(), emptyAboutHeroStat(), emptyAboutHeroStat()],

    valuesTitle: '',
    valuesSubtitle: '',
    values: [emptyAboutValue()],

    processTitle: '',
    processSubtitle: '',
    steps: [emptyAboutStep()],

    certTitle: '',
    certSubtitle: '',
    certItems: [''],
    certButtonText: '',
    certButtonLink: '',

    presBadge: '',
    presTitle: '',
    presSubtitle: '',
    slides: [emptyAboutSlide()],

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

// ---------- Утилиты чтения/записи payload ----------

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
    fields.find((f) => f in payload) ??
    fields[0];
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
        keys
          .slice()
          .sort((a, b) => Number(a) - Number(b))
          .forEach((kk) => arr.push(unpackValue(obj[kk])));
        out[k] = arr;
      } else {
        out[k] = unpackExtras(obj);
      }
    } else {
      out[k] = v;
    }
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
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const { __p, ...rest } = parsed as Dict;
      void __p;
      return rest;
    }
  } catch {
    /* ignore */
  }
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

/** Fallback URL для медиа: /media/<uuid без дефисов>.png (как отдаёт upload) */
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
    } else {
      out[k] = v;
    }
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

// ---------- Разбор страницы API в модель ----------

export function aboutPageFromApi(page: PublicPage | AdminPageRead): AboutPageModel {
  const m = emptyAboutPage();
  m.pageId = page.id;
  m.slug = page.slug;
  m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.status = ((page as AdminPageRead).status ?? 'published') as AboutPageModel['status'];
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
        m.heroText3 = paras[2] ?? '';
        const stats = Array.isArray(ex.stats) ? (ex.stats as Dict[]) : [];
        m.heroStats = stats.length
          ? stats.map((s) => ({
              value: str(s.value),
              label: str(s.label),
              iconId: str(s.icon_id),
              iconUrl: str(s.icon_url),
            }))
          : m.heroStats;
        break;
      }
      case 'features': {
        const ex = extraOf(p);
        const items = (p.items as Dict[]) ?? [];
        if (ex.variant === 'about-values') {
          m.valuesTitle = cleanPayloadString(p.heading);
          m.valuesSubtitle = str(ex.subtitle);
          m.values = items.map((it) => {
            const iex = extraOf(it, 'icon');
            return {
              title: str(it.title),
              desc: cleanPayloadString(it.text),
              iconId: str(iex.icon_id ?? it.icon_id),
              iconUrl: str(iex.icon_url ?? it.icon_url),
            };
          });
          if (!m.values.length) m.values = [emptyAboutValue()];
        } else if (ex.variant === 'about-process') {
          m.processTitle = cleanPayloadString(p.heading);
          m.processSubtitle = str(ex.subtitle);
          m.steps = items.map((it) => {
            const title = str(it.title);
            const mStep = title.match(/^(\d+)\s*[·\-—.]\s*(.*)$/);
            return {
              step: mStep ? mStep[1] : '',
              title: mStep ? mStep[2] : title,
              desc: cleanPayloadString(it.text),
            };
          });
          if (!m.steps.length) m.steps = [emptyAboutStep()];
        } else if (ex.variant === 'about-cert') {
          m.certTitle = cleanPayloadString(p.heading);
          m.certSubtitle = str(ex.subtitle);
          m.certItems = items.map((it) => str(it.title));
          if (!m.certItems.length) m.certItems = [''];
          m.certButtonText = str(ex.button_text);
          m.certButtonLink = str(ex.button_link);
        }
        break;
      }
      case 'rich_text': {
        const ex = extraOf(p);
        if (ex.variant === 'about-presentation') {
          m.presBadge = str(ex.badge);
          m.presTitle = cleanPayloadString(p.heading);
          m.presSubtitle = (str(ex.subtitle) || cleanPayloadString(p.body)).trim();
        } else {
          m.unknownSections.push({
            type: sec.type,
            sort_order: sec.sort_order,
            payload: p,
            enabled: (sec as { enabled?: boolean }).enabled ?? true,
          });
        }
        break;
      }
      case 'gallery': {
        const ex = extraOf(p);
        if (!m.presTitle) m.presTitle = cleanPayloadString(p.heading);
        if (!m.presBadge) m.presBadge = str(ex.badge);
        if (!m.presSubtitle) m.presSubtitle = str(ex.subtitle);
        const ids = Array.isArray(p.media_ids) ? (p.media_ids as unknown[]).map(String) : [];
        m.slides = ids.map((id, i) => {
          const url = str(ex[`image_url_${i}`]);
          return {
            imageId: id,
            imageUrl: url || mediaFallbackUrl(id),
            alt: str(ex[`alt_${i}`]),
          };
        });
        if (!m.slides.length) m.slides = [emptyAboutSlide()];
        break;
      }
      case 'cta': {
        const ex = extraOf(p);
        const fullHeading = cleanPayloadString(p.heading);
        const ctaAccent = str(ex.accent);
        m.ctaTitleFirst = stripAccent(fullHeading, ctaAccent);
        m.ctaTitleAccent = ctaAccent;
        m.ctaText = cleanPayloadString(p.text);
        m.ctaPrimaryButtonText = str(ex.primary_button_text) || str((p.button as Dict)?.label);
        m.ctaPrimaryButtonLink = str(ex.primary_button_link) || str((p.button as Dict)?.url);
        m.ctaSecondaryButtonText = str(ex.secondary_button_text);
        m.ctaSecondaryButtonLink = str(ex.secondary_button_link);
        break;
      }
      default:
        m.unknownSections.push({
          type: sec.type,
          sort_order: sec.sort_order,
          payload: p,
          enabled: (sec as { enabled?: boolean }).enabled ?? true,
        });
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
  if (fields) {
    for (const k of Object.keys(out)) {
      if (!fields.includes(k)) delete out[k];
    }
  }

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
      } else if (c !== undefined && c !== null) {
        delete out[ctaKey];
      }
    }
    if (out.image_id && !isRealUuid(String(out.image_id))) delete out.image_id;
  }

  if (type === 'features' && Array.isArray(out.items)) {
    out.items = (out.items as Dict[]).map((it) => {
      const o: Dict = { ...it };
      const clean: Dict = {};
      if (typeof o.title === 'string') clean.title = o.title;
      if (typeof o.text === 'string' && o.text) clean.text = o.text;
      if (typeof o.icon === 'string' && o.icon) {
        const iconHead = o.icon.split(PACK_SEP)[0].trim();
        if (isRealUuid(iconHead) || parsePackedInString(o.icon)) clean.icon = o.icon;
      }
      return clean;
    });
  }

  if (type === 'gallery') {
    if (Array.isArray(out.media_ids)) {
      const ids = (out.media_ids as unknown[]).map(String).filter(isRealUuid);
      if (ids.length) out.media_ids = ids;
      else delete out.media_ids;
    }
  }

  if (type === 'cta') {
    const b = out.button;
    if (b && typeof b === 'object') {
      const bb = b as Dict;
      const label = str(bb.label).trim() || 'Подробнее';
      const url = str(bb.url).trim();
      out.button = { label, url: /^https?:\/\//i.test(url) ? url : '#' };
    } else {
      out.button = { label: 'Подробнее', url: '#' };
    }
    if (out.background !== undefined && typeof out.background !== 'object') delete out.background;
  }

  return out;
}

export function aboutPageToSections(m: AboutPageModel): SectionWrite[] {
  const sections: SectionWrite[] = [];
  const push = (enabled: boolean, type: string, payload: Dict) =>
    sections.push({ enabled, content: { type, payload } });

  // 1. HERO
  {
    const text = [m.heroText1, m.heroText2, m.heroText3].map((s) => s.trim()).filter(Boolean).join('\n\n');
    const title = m.heroTitleFirst.trim() || m.title;
    const heroPayload: Dict = {
      title,
      eyebrow: m.heroBadge || undefined,
      text: text || undefined,
    };
    const ex = nonEmptyExtra({
      accent: m.heroTitleAccent,
      stats: m.heroStats
        .filter((s) => s.value || s.label)
        .map((s) => nonEmptyExtra({ value: s.value, label: s.label, icon_id: s.iconId, icon_url: s.iconUrl })),
    });
    putPackedExtra(heroPayload, ['text', 'eyebrow'], ex);
    push(true, 'hero', heroPayload);
  }

  // 2. НАШИ ПРИНЦИПЫ
  {
    const items = m.values
      .filter((v) => v.title.trim())
      .map((v) => {
        const it: Dict = { title: v.title, text: v.desc || undefined };
        const iex = nonEmptyExtra({ icon_id: v.iconId, icon_url: v.iconUrl });
        if (isRealUuid(v.iconId)) it.icon = v.iconId;
        putPackedExtra(it, ['icon'], iex);
        return it;
      });
    if (items.length) {
      const payload: Dict = { heading: m.valuesTitle || undefined, items };
      putPackedExtra(payload, ['heading'], nonEmptyExtra({ variant: 'about-values', subtitle: m.valuesSubtitle }));
      push(true, 'features', payload);
    }
  }

  // 3. ПРОИЗВОДСТВЕННЫЙ ПРОЦЕСС
  {
    const items = m.steps
      .filter((s) => s.title.trim() || s.step.trim())
      .map((s) => ({ title: [s.step, s.title].filter(Boolean).join(' · '), text: s.desc || undefined }));
    if (items.length) {
      const payload: Dict = { heading: m.processTitle || undefined, items };
      putPackedExtra(payload, ['heading'], nonEmptyExtra({ variant: 'about-process', subtitle: m.processSubtitle }));
      push(true, 'features', payload);
    }
  }

  // 4. СЕРТИФИКАЦИЯ
  {
    const items = m.certItems.filter((t) => t.trim()).map((t) => ({ title: t }));
    if (items.length) {
      const payload: Dict = { heading: m.certTitle || undefined, items };
      putPackedExtra(
        payload,
        ['heading'],
        nonEmptyExtra({
          variant: 'about-cert',
          subtitle: m.certSubtitle,
          button_text: m.certButtonText,
          button_link: m.certButtonLink,
        }),
      );
      push(true, 'features', payload);
    }
  }

  // 5a. Заголовки презентации — rich_text. body ОБЯЗАТЕЛЕН по схеме (даже пустой) → ' '
  if (m.presTitle.trim() || m.presSubtitle.trim() || m.presBadge.trim()) {
    const payload: Dict = {
      heading: m.presTitle.trim() || ' ',
      body: m.presSubtitle.trim() || ' ',
    };
    putPackedExtra(payload, ['body', 'heading'], nonEmptyExtra({ variant: 'about-presentation', badge: m.presBadge }));
    push(true, 'rich_text', payload);
  }

  // 5b. Слайды — gallery, только если есть media_ids. image_url_i/alt_i — в packed-JSON.
  {
    const withImages = m.slides.filter((s) => isRealUuid(s.imageId));
    if (withImages.length) {
      const mediaIds = withImages.map((s) => s.imageId);
      const ex: Dict = {};
      withImages.forEach((s, i) => {
        const url = s.imageUrl.trim() || mediaFallbackUrl(s.imageId);
        if (url) ex[`image_url_${i}`] = url;
        if (s.alt.trim()) ex[`alt_${i}`] = s.alt;
      });
      const payload: Dict = { media_ids: mediaIds };
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'gallery', payload);
    }
  }

  // 6. CTA
  {
    const payload: Dict = {
      heading: m.ctaTitleFirst.trim() || 'Связаться с нами',
      text: m.ctaText || undefined,
      button: {
        label: m.ctaPrimaryButtonText || 'Запросить расчёт',
        url: /^https?:\/\//i.test(m.ctaPrimaryButtonLink)
          ? m.ctaPrimaryButtonLink
          : 'https://front.izocom.dev-regiuslab.by/#/request',
      },
    };
    putPackedExtra(
      payload,
      ['text', 'heading'],
      nonEmptyExtra({
        variant: 'about-cta',
        accent: m.ctaTitleAccent,
        primary_button_text: m.ctaPrimaryButtonText,
        primary_button_link: m.ctaPrimaryButtonLink,
        secondary_button_text: m.ctaSecondaryButtonText,
        secondary_button_link: m.ctaSecondaryButtonLink,
      }),
    );
    push(true, 'cta', payload);
  }

  for (const u of m.unknownSections) {
    push(u.enabled, u.type, sanitizePayload(u.type, u.payload));
  }

  return sections.map((sec) => ({
    ...sec,
    content: { ...sec.content, payload: sanitizePayload(sec.content.type, stripNullish(sec.content.payload)) },
  }));
}