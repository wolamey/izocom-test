// Модель страницы «Запрос расчёта» (request).
// Секции:
//   hero        — title/eyebrow/text + packed-JSON accent
//   features    — request-benefits: items: [{ text, icon_id, icon_url }]
//                 request-contact: text, phone, email, hours
//                 request-faq: items: [{ question, answer }]
//   cta         — heading/text + packed-JSON accent/primary/secondary buttons
//
// Дизайн-поля упаковываются в packed-JSON в конец штатных строковых полей
// (heading/text/body/icon/eyebrow) с маркером "\n\n@@".

import type { AdminPageRead, PublicPage, PublicPageSection, SectionWrite } from './api';

export const REQUEST_PAGE_SLUG = 'request';

export interface RequestBenefit {
  text: string;
  iconId: string;
  iconUrl: string;
}

export interface RequestFaqItem {
  question: string;
  answer: string;
}

export interface RequestPageModel {
  pageId: string | null;
  slug: string;
  title: string;
  status: 'draft' | 'published' | 'archived' | 'missing';
  version: number;
  publishedAt: string | null;

  heroBadge: string;
  heroTitleFirst: string;
  heroTitleAccent: string;
  heroText: string;

  benefitsTitle: string;
  benefits: RequestBenefit[];

  contactTitle: string;
  contactText: string;
  contactPhone: string;
  contactEmail: string;
  contactHours: string;

  faqTitle: string;
  faq: RequestFaqItem[];

  ctaTitleFirst: string;
  ctaTitleAccent: string;
  ctaText: string;
  ctaPrimaryButtonText: string;
  ctaPrimaryButtonLink: string;
  ctaSecondaryButtonText: string;
  ctaSecondaryButtonLink: string;

  unknownSections: { type: string; sort_order: number; payload: Record<string, unknown>; enabled: boolean }[];
}

export const emptyRequestBenefit = (): RequestBenefit => ({ text: '', iconId: '', iconUrl: '' });
export const emptyRequestFaqItem = (): RequestFaqItem => ({ question: '', answer: '' });

export function emptyRequestPage(): RequestPageModel {
  return {
    pageId: null,
    slug: REQUEST_PAGE_SLUG,
    title: 'Запрос расчёта',
    status: 'missing',
    version: 0,
    publishedAt: null,

    heroBadge: '',
    heroTitleFirst: '',
    heroTitleAccent: '',
    heroText: '',

    benefitsTitle: '',
    benefits: [emptyRequestBenefit(), emptyRequestBenefit(), emptyRequestBenefit(), emptyRequestBenefit()],

    contactTitle: '',
    contactText: '',
    contactPhone: '',
    contactEmail: '',
    contactHours: '',

    faqTitle: '',
    faq: [emptyRequestFaqItem(), emptyRequestFaqItem(), emptyRequestFaqItem()],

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

function stripAccent(full: string, accent: string): string {
  if (!accent) return full;
  const f = full.trim();
  const a = accent.trim();
  if (a && f.endsWith(a)) return f.slice(0, f.length - a.length).trim();
  return f;
}

// ---------- Разбор API → модель ----------

export function requestPageFromApi(page: PublicPage | AdminPageRead): RequestPageModel {
  const m = emptyRequestPage();
  m.pageId = page.id;
  m.slug = page.slug;
  m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.status = ((page as AdminPageRead).status ?? 'published') as RequestPageModel['status'];
  m.publishedAt = page.published_at ?? null;

  const sections: PublicPageSection[] = [...(page.sections ?? [])].sort((a, b) => a.sort_order - b.sort_order);

  for (const sec of sections) {
    const p = (sec.payload ?? {}) as Dict;
    switch (sec.type) {
      case 'hero': {
        const ex = extraOf(p, 'text', 'eyebrow');
        const fullTitle = cleanPayloadString(str(p.title));
        const accent = str(ex.accent);
        m.heroBadge = str(ex.badge) || cleanPayloadString(p.eyebrow);
        m.heroTitleFirst = stripAccent(fullTitle, accent);
        m.heroTitleAccent = accent;
        m.heroText = cleanPayloadString(p.text);
        break;
      }
      case 'features': {
        const ex = extraOf(p);
        if (ex.variant === 'request-benefits') {
          m.benefitsTitle = cleanPayloadString(p.heading);
          const items = Array.isArray(ex.items) ? (ex.items as Dict[]) : [];
          if (items.length) {
            m.benefits = items.map((it) => {
              const iconId = str(it.icon_id);
              const iconUrl = str(it.icon_url) || (isRealUuid(iconId) ? mediaFallbackUrl(iconId) : '');
              return { text: str(it.text), iconId, iconUrl };
            });
          }
        } else if (ex.variant === 'request-contact') {
          m.contactTitle = cleanPayloadString(p.heading);
          m.contactText = str(ex.text);
          m.contactPhone = str(ex.phone);
          m.contactEmail = str(ex.email);
          m.contactHours = str(ex.hours);
        } else if (ex.variant === 'request-faq') {
          m.faqTitle = cleanPayloadString(p.heading);
          const items = Array.isArray(ex.items) ? (ex.items as Dict[]) : [];
          if (items.length) {
            m.faq = items.map((it) => ({ question: str(it.question), answer: str(it.answer) }));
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

// ---------- Сборка секций ----------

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
      return clean;
    });
  }

if (type === 'cta') {
  const b = out.button;
  if (b && typeof b === 'object') {
    const bb = b as Dict;
    const label = str(bb.label).trim() || 'Подробнее';
    const url = str(bb.url).trim();
    out.button = {
      label,
      url: /^https?:\/\//i.test(url) ? url : 'https://front.izocom.dev-regiuslab.by/#/contacts',
    };
  } else out.button = { label: 'Подробнее', url: 'https://front.izocom.dev-regiuslab.by/#/contacts' };
  if (out.background !== undefined && typeof out.background !== 'object') delete out.background;
}

  return out;
}

export function requestPageToSections(m: RequestPageModel): SectionWrite[] {
  const sections: SectionWrite[] = [];
  const push = (enabled: boolean, type: string, payload: Dict) =>
    sections.push({ enabled, content: { type, payload } });

  // 1. HERO
  {
    const title = m.heroTitleFirst.trim() || m.title;
    const heroPayload: Dict = { title, eyebrow: m.heroBadge || undefined, text: m.heroText || undefined };
    const ex = nonEmptyExtra({ accent: m.heroTitleAccent });
    putPackedExtra(heroPayload, ['text', 'eyebrow'], ex);
    push(true, 'hero', heroPayload);
  }

  // 2. ЧТО ВЫ ПОЛУЧИТЕ (features, variant=request-benefits)
  {
    const items = m.benefits.filter((b) => b.text.trim() || b.iconId);
    if (items.length || m.benefitsTitle.trim()) {
      const payload: Dict = {
        heading: m.benefitsTitle.trim() || 'Что вы получите',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'request-benefits',
        items: items.map((b) => nonEmptyExtra({
          text: b.text,
          icon_id: isRealUuid(b.iconId) ? b.iconId : undefined,
          icon_url: b.iconUrl || undefined,
        })),
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  // 3. ИЛИ ПОЗВОНИТЕ (features, variant=request-contact)
  {
    if (m.contactTitle.trim() || m.contactPhone.trim() || m.contactEmail.trim()) {
      const payload: Dict = {
        heading: m.contactTitle.trim() || 'Или позвоните',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'request-contact',
        text: m.contactText,
        phone: m.contactPhone,
        email: m.contactEmail,
        hours: m.contactHours,
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  // 4. ЧАСТЫЕ ВОПРОСЫ (features, variant=request-faq)
  {
    const items = m.faq.filter((f) => f.question.trim() || f.answer.trim());
    if (items.length || m.faqTitle.trim()) {
      const payload: Dict = {
        heading: m.faqTitle.trim() || 'Частые вопросы',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'request-faq',
        items: items.map((f) => nonEmptyExtra({ question: f.question, answer: f.answer })),
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  // 5. CTA
  {
    const payload: Dict = {
      heading: m.ctaTitleFirst.trim() || 'Остались вопросы?',
      text: m.ctaText || undefined,
      button: {
        label: m.ctaPrimaryButtonText || 'Позвонить',
        url: m.ctaPrimaryButtonLink || 'tel:+74951234567',
      },
    };
    putPackedExtra(payload, ['text', 'heading'], nonEmptyExtra({
      variant: 'request-cta',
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