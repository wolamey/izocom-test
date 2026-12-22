// Модель страницы «Отдел снабжения» (contacts-supply).
// Секции:
//   hero             — title/eyebrow/text + packed-JSON accent
//   features         — supply-contacts: phone, phone_label, email_1, email_2, skype_1, skype_2, hours_title, hours_text, quick_title, quick_phone_text, quick_email_text
//                      supply-schedule: schedule[], help_title, help_text, stats[]
//                      supply-cta: badge, text, button_text, button_link, stats[]
//
// Дизайн-поля упаковываются в packed-JSON в конец штатных строковых полей
// (heading/text/body/icon/eyebrow) с маркером "\n\n@@".

import type { AdminPageRead, PublicPage, PublicPageSection, SectionWrite } from './api';

export const SUPPLY_PAGE_SLUG = 'contacts-supply';

export interface SupplyScheduleItem {
  days: string;
  time: string;
  active: boolean;
}

export interface SupplyStat {
  value: string;
  label: string;
}

export interface SupplyPageModel {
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

  contactsTitle: string;
  phone: string;
  phoneLabel: string;
  email1: string;
  email2: string;
  skype1: string;
  skype2: string;
  hoursTitle: string;
  hoursText: string;
  quickTitle: string;
  quickPhoneText: string;
  quickEmailText: string;

  scheduleTitle: string;
  schedule: SupplyScheduleItem[];
  helpTitle: string;
  helpText: string;
  scheduleStats: SupplyStat[];

  ctaTitle: string;
  ctaBadge: string;
  ctaText: string;
  ctaButtonText: string;
  ctaButtonLink: string;
  ctaStats: SupplyStat[];

  unknownSections: { type: string; sort_order: number; payload: Record<string, unknown>; enabled: boolean }[];
}

export const emptySupplyScheduleItem = (): SupplyScheduleItem => ({ days: '', time: '', active: false });
export const emptySupplyStat = (): SupplyStat => ({ value: '', label: '' });

export function emptySupplyPage(): SupplyPageModel {
  return {
    pageId: null,
    slug: SUPPLY_PAGE_SLUG,
    title: 'Отдел снабжения',
    status: 'missing',
    version: 0,
    publishedAt: null,

    heroBadge: '',
    heroTitleFirst: '',
    heroTitleAccent: '',
    heroText1: '',
    heroText2: '',

    contactsTitle: '',
    phone: '',
    phoneLabel: '',
    email1: '',
    email2: '',
    skype1: '',
    skype2: '',
    hoursTitle: '',
    hoursText: '',
    quickTitle: '',
    quickPhoneText: '',
    quickEmailText: '',

    scheduleTitle: '',
    schedule: [emptySupplyScheduleItem(), emptySupplyScheduleItem()],
    helpTitle: '',
    helpText: '',
    scheduleStats: [emptySupplyStat(), emptySupplyStat(), emptySupplyStat()],

    ctaTitle: '',
    ctaBadge: '',
    ctaText: '',
    ctaButtonText: '',
    ctaButtonLink: '',
    ctaStats: [emptySupplyStat(), emptySupplyStat(), emptySupplyStat(), emptySupplyStat()],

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

export function supplyPageFromApi(page: PublicPage | AdminPageRead): SupplyPageModel {
  const m = emptySupplyPage();
  m.pageId = page.id;
  m.slug = page.slug;
  m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.status = ((page as AdminPageRead).status ?? 'published') as SupplyPageModel['status'];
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
        if (ex.variant === 'supply-contacts') {
          m.contactsTitle = cleanPayloadString(p.heading);
          m.phone = str(ex.phone);
          m.phoneLabel = str(ex.phone_label);
          m.email1 = str(ex.email_1);
          m.email2 = str(ex.email_2);
          m.skype1 = str(ex.skype_1);
          m.skype2 = str(ex.skype_2);
          m.hoursTitle = str(ex.hours_title);
          m.hoursText = str(ex.hours_text);
          m.quickTitle = str(ex.quick_title);
          m.quickPhoneText = str(ex.quick_phone_text);
          m.quickEmailText = str(ex.quick_email_text);
        } else if (ex.variant === 'supply-schedule') {
          m.scheduleTitle = cleanPayloadString(p.heading);
          const sch = Array.isArray(ex.schedule) ? (ex.schedule as Dict[]) : [];
          if (sch.length) {
            m.schedule = sch.map((s) => ({
              days: str(s.days),
              time: str(s.time),
              active: s.active === true,
            }));
          }
          m.helpTitle = str(ex.help_title);
          m.helpText = str(ex.help_text);
          const stats = Array.isArray(ex.stats) ? (ex.stats as Dict[]) : [];
          if (stats.length) m.scheduleStats = stats.map((s) => ({ value: str(s.value), label: str(s.label) }));
        } else if (ex.variant === 'supply-cta') {
          m.ctaTitle = cleanPayloadString(p.heading);
          m.ctaBadge = str(ex.badge);
          m.ctaText = str(ex.text);
          m.ctaButtonText = str(ex.button_text);
          m.ctaButtonLink = str(ex.button_link);
          const stats = Array.isArray(ex.stats) ? (ex.stats as Dict[]) : [];
          if (stats.length) m.ctaStats = stats.map((s) => ({ value: str(s.value), label: str(s.label) }));
        }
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

  return out;
}

export function supplyPageToSections(m: SupplyPageModel): SectionWrite[] {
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

  // 2. КОНТАКТЫ (features, variant=supply-contacts)
  {
    if (m.phone.trim() || m.email1.trim() || m.contactsTitle.trim()) {
      const payload: Dict = {
        heading: m.contactsTitle.trim() || 'Контактная информация',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'supply-contacts',
        phone: m.phone,
        phone_label: m.phoneLabel,
        email_1: m.email1,
        email_2: m.email2,
        skype_1: m.skype1,
        skype_2: m.skype2,
        hours_title: m.hoursTitle,
        hours_text: m.hoursText,
        quick_title: m.quickTitle,
        quick_phone_text: m.quickPhoneText,
        quick_email_text: m.quickEmailText,
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  // 3. РЕЖИМ РАБОТЫ (features, variant=supply-schedule)
  {
    const sch = m.schedule.filter((s) => s.days.trim() || s.time.trim());
    if (sch.length || m.scheduleTitle.trim() || m.helpTitle.trim()) {
      const payload: Dict = {
        heading: m.scheduleTitle.trim() || 'Режим работы',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'supply-schedule',
        schedule: sch.map((s) => nonEmptyExtra({ days: s.days, time: s.time, active: s.active })),
        help_title: m.helpTitle,
        help_text: m.helpText,
        stats: m.scheduleStats.filter((s) => s.value.trim() || s.label.trim()).map((s) => nonEmptyExtra({ value: s.value, label: s.label })),
      });
      putPackedExtra(payload, ['heading'], ex);
      push(true, 'features', payload);
    }
  }

  // 4. CTA / снабжение (features, variant=supply-cta)
  {
    if (m.ctaTitle.trim() || m.ctaText.trim() || m.ctaBadge.trim()) {
      const payload: Dict = {
        heading: m.ctaTitle.trim() || 'Комплексное снабжение вашего проекта',
        items: [{ title: '-', text: '-' }],
      };
      const ex = nonEmptyExtra({
        variant: 'supply-cta',
        badge: m.ctaBadge,
        text: m.ctaText,
        button_text: m.ctaButtonText,
        button_link: m.ctaButtonLink,
        stats: m.ctaStats.filter((s) => s.value.trim() || s.label.trim()).map((s) => nonEmptyExtra({ value: s.value, label: s.label })),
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