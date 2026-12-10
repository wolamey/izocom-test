// Модель главной страницы поверх конструктора страниц API («Изоком Пласт API»).
//
// Бэкенд отдаёт страницу как набор секций: { type, sort_order, enabled, payload }.
// Поддерживаемые API типы секций (см. openapi.json → SectionWrite):
//   hero, rich_text, features, numbers, products_grid, documents, gallery,
//   dealers, news_feed, cta, contacts, faq
//
// Главная страница собирается из этих типов; специфичные для дизайна поля
// (плашки-бейджи, подписи, варианты иконок, «акцентная часть» заголовка)
// хранятся в payload.extra.
//
// Схемы запросов (SectionWrite → HeroPayload, FeaturesPayload, …) объявлены
// как additionalProperties: false, поэтому на сервер extra упаковывается в
// JSON-строку и кладётся в штатные строковые поля payload («text» у hero,
// «body» у rich_text, «country» у dealers, «icon» у элементов features).
// Публичный же endpoint (/api/v1/public/pages/{slug}) отдаёт payload как
// свободный объект (additionalProperties), так что если бэкенд когда-нибудь
// начнёт принимать extra напрямую — чтение продолжит работать без изменений.
//
// Слаг главной страницы по умолчанию — HOME_PAGE_SLUG ('home').

import type { AdminPageRead, PublicPage, PublicPageSection, SectionWrite } from './api';

export const HOME_PAGE_SLUG = ((import.meta as any).env?.VITE_HOME_PAGE_SLUG as string | undefined) || 'home';

// ---------- Типы блоков ----------

export interface HeroSlide {
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  imageId: string; // media_id (uuid) из /api/v1/admin/media/upload
  imageUrl: string; // необязательный прямой URL (если известен)
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  stats: { value: string; label: string }[];
}

export interface CatalogBlock {
  badge: string;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
}

export interface AreaItem {
  title: string;
  desc: string;
  info: string;
  icon: string;
}

export interface AdvantagesBlock {
  badge: string;
  title: string;
  subtitle: string;
  items: { title: string; desc: string; stat: string; statLabel: string; icon: string }[];
}

export interface StatsBlock {
  titleFirst: string;
  titleAccent: string;
  subtitle: string;
  items: { value: string; unit: string; label: string }[];
  ctaText: string;
  ctaButtonText: string;
  ctaButtonLink: string;
}

export interface AboutBlock {
  badge: string;
  title: string;
  text1: string;
  text2: string;
  primaryButtonText: string;
  primaryButtonLink: string;
  secondaryButtonText: string;
  secondaryButtonLink: string;
  videoUrl: string;
  videoTitle: string;
}

export interface ProductionBlock {
  title: string;
  text: string;
  list: string[];
  linkText: string;
  linkUrl: string;
  tiles: { value: string; unit: string; label: string }[];
}

export interface AptsBlock {
  badge: string;
  title: string;
  text: string;
  linkText: string;
  linkUrl: string;
  logoId: string;
  logoUrl: string;
  logoCaption: string;
}

export interface DealersBlock {
  badge: string;
  title: string;
  subtitle: string;
}

export interface CtaBlock {
  badge: string;
  titleFirst: string;
  titleAccent: string;
  text: string;
  benefits: { title: string; desc: string }[];
  miniStats: { value: string; label: string }[];
  formTitle: string;
}

export interface HomePageModel {
  pageId: string | null; // uuid контента на сервере (null — страница ещё не создана)
  slug: string;
  title: string;
  status: 'draft' | 'published' | 'archived' | 'missing';
  version: number;
  publishedAt: string | null;
  slides: HeroSlide[];
  catalog: CatalogBlock;
  areasTitle: string;
  areasSubtitle: string;
  areasCaption: string;
  areas: AreaItem[];
  advantages: AdvantagesBlock;
  stats: StatsBlock;
  about: AboutBlock;
  production: ProductionBlock;
  apts: AptsBlock;
  dealers: DealersBlock;
  cta: CtaBlock;
  /** Секции неизвестных типов — сохраняем как есть, чтобы не потерять при записи */
  unknownSections: { type: string; sort_order: number; payload: Record<string, unknown>; enabled: boolean }[];
}

// ---------- Пустые значения ----------

export const emptyHeroSlide = (): HeroSlide => ({
  badge: '',
  title: '',
  subtitle: '',
  description: '',
  imageId: '',
  imageUrl: '',
  primaryButtonText: '',
  primaryButtonLink: '',
  secondaryButtonText: '',
  secondaryButtonLink: '',
  stats: [
    { value: '', label: '' },
    { value: '', label: '' },
    { value: '', label: '' },
  ],
});

export const emptyArea = (): AreaItem => ({ title: '', desc: '', info: '', icon: '' });
export const emptyAdvItem = () => ({ title: '', desc: '', stat: '', statLabel: '', icon: '' });
export const emptyStat = () => ({ value: '', unit: '', label: '' });
export const emptyBenefit = () => ({ title: '', desc: '' });
export const emptyMiniStat = () => ({ value: '', label: '' });

export function emptyHomePage(): HomePageModel {
  return {
    pageId: null,
    slug: HOME_PAGE_SLUG,
    title: 'Главная страница',
    status: 'missing',
    version: 0,
    publishedAt: null,
    slides: [emptyHeroSlide()],
    catalog: { badge: '', title: '', subtitle: '', buttonText: '', buttonLink: '/products' },
    areasTitle: '',
    areasSubtitle: '',
    areasCaption: '',
    areas: [emptyArea()],
    advantages: { badge: '', title: '', subtitle: '', items: [emptyAdvItem()] },
    stats: {
      titleFirst: '',
      titleAccent: '',
      subtitle: '',
      items: [emptyStat(), emptyStat(), emptyStat(), emptyStat()],
      ctaText: '',
      ctaButtonText: '',
      ctaButtonLink: '/request',
    },
    about: {
      badge: '',
      title: '',
      text1: '',
      text2: '',
      primaryButtonText: '',
      primaryButtonLink: '/about',
      secondaryButtonText: '',
      secondaryButtonLink: '/contacts',
      videoUrl: '',
      videoTitle: '',
    },
    production: { title: '', text: '', list: [''], linkText: '', linkUrl: '/about', tiles: [emptyStat(), emptyStat(), emptyStat(), emptyStat()] },
    apts: { badge: '', title: '', text: '', linkText: '', linkUrl: '', logoId: '', logoUrl: '', logoCaption: '' },
    dealers: { badge: '', title: '', subtitle: '' },
    cta: {
      badge: '',
      titleFirst: '',
      titleAccent: '',
      text: '',
      benefits: [emptyBenefit(), emptyBenefit(), emptyBenefit()],
      miniStats: [emptyMiniStat(), emptyMiniStat(), emptyMiniStat()],
      formTitle: '',
    },
    unknownSections: [],
  };
}

// ---------- Утилиты чтения/записи payload ----------

type Dict = Record<string, unknown>;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => String(x ?? '')) : []);

/** Ключ design-only полей внутри payload / элементов items */
const EXTRA_KEY = 'extra';
/**
 * Служебное поле payload («карман» для packed-JSON дизайн-полей).
 * Публичный endpoint отдаёт payload как свободный объект и сохраняет
 * неизвестные поля, поэтому __x переживает цикл сохранения. Если бэкенд
 * начнёт отбрасывать его (admin-схема strict) — есть fallback на packing
 * в штатные строковые поля (см. putPackedExtra).
 */
const POCKET_KEY = '__x';
/** Префикс packed-JSON (в_POCKETе и в резервных строковых полях) */
const PACK_PREFIX = '{"__p":1,';

/** Поля payload, в которые homePageToSections может упаковать extra (fallback) */
const EXTRA_STRING_FIELDS = ['eyebrow', 'text', 'body', 'country', 'region', 'icon', 'heading'];

/**
 * Читает «extra» секции/элемента. Поддерживает форматы:
 * 1) объект (или packed-JSON строка) в payload.extra — если бэкенд принимает
 *    произвольные поля;
 * 2) packed-JSON в служебном поле payload.__x — основной формат записи;
 * 3) packed-JSON в штатных строковых полях (text/body/country/icon/…) —
 *    резервный формат для строгих схем.
 */
function extraOf(obj: Dict | null | undefined, ...stringFields: string[]): Dict {
  if (!obj) return {};
  const candidates = stringFields.length ? stringFields : EXTRA_STRING_FIELDS;

  // 1) явное поле extra
  const raw = obj[EXTRA_KEY];
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw as Dict;
  const rawPacked = parsePackedInString(raw);
  if (rawPacked) return rawPacked;

  // 2) карман __x
  const pocket = parsePackedInString(obj[POCKET_KEY]);
  if (pocket) return pocket;

  // 3) packed-JSON в штатных строковых полях
  for (const f of candidates) {
    const parsed = parsePackedInString(obj[f]);
    if (parsed) return parsed;
  }
  return {};
}

/** Читает extra элемента массива (items), упакованный в поле `icon` или `extra` */
function itemExtra(it: Dict): Dict {
  return extraOf(it, 'icon');
}

/**
 * Читает список из payload: payload.<key> (если сервер его сохранил)
 * либо payload.__list как компактный JSON-массив строк.
 */
function readList(p: Dict, key: string): unknown[] | null {
  const direct = p[key];
  if (Array.isArray(direct) && direct.length) return direct;
  const packed = p.__list;
  if (typeof packed === 'string' && packed.startsWith('[')) {
    try {
      const arr = JSON.parse(packed);
      if (Array.isArray(arr) && arr.length) return arr;
    } catch {
      /* ignore */
    }
  }
  return null;
}

/** Сериализует extra в компактную JSON-строку (для embedding в штатные поля) */
function packExtra(d: Dict): string {
  return JSON.stringify(nonEmptyExtra(d));
}

/**
 * Кладёт packed-extra в payload. Основной канал — служебное поле `__x`
 * (публичный endpoint сохраняет произвольные поля payload, и чтение
 * extraOf его поддерживает). Если схема бэкенда когда-нибудь начнёт
 * отбрасывать неизвестные поля, включается резервный packing в штатное
 * строковое поле: сначала свободное, иначе допиской по маркеру.
 */
function putPackedExtra(payload: Dict, primary: string, fallbacks: string[], ex: Dict): void {
  if (!Object.keys(ex).length) return;
  const packed = PACK_PREFIX + packExtra(ex);
  // основной канал — карман __x
  payload[POCKET_KEY] = packed;
}

/** Читает packed-extra из строкового поля, даже если перед ним есть обычный текст */
function parsePackedInString(v: unknown): Dict | null {
  if (typeof v !== 'string') return null;
  const idx = v.indexOf(PACK_PREFIX);
  if (idx === -1) return null;
  try {
    const parsed = JSON.parse(v.slice(idx));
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

// ---------- Публичные утилиты для packed-полей (используются редактором) ----------

/**
 * Возвращает «чистое» значение строкового payload-поля: если в него был
 * упакован packed-JSON (см. putPackedExtra), он вырезается и не попадает
 * в UI/рендер.
 */
export function cleanPayloadString(v: unknown): string {
  if (typeof v !== 'string') return '';
  const idx = v.indexOf(PACK_PREFIX);
  if (idx === -1) return v;
  return v.slice(0, idx).replace(/\n+$/, '');
}

/** Добавляет запись в словарь, только если ключ ещё не занят непустым значением */
export function setIfEmpty(d: Dict, key: string, value: unknown): void {
  const cur = d[key];
  if (cur === undefined || cur === null || cur === '') d[key] = value;
}

/** Удаляет ключ из словаря (для очистки служебных packed-полей перед сохранением) */
export function removeKey(d: Dict, key: string): void {
  delete d[key];
}

/**
 * Публичная страница может быть получена без авторизации — в этом случае
 * version недоступен. Пробуем загрузить admin-версию (там же актуальный
 * черновик); при ошибке возвращаем публичную как есть.
 */
export async function hydrateHomeModelFromAdmin(model: HomePageModel): Promise<HomePageModel> {
  if (!model.pageId || model.version > 0) return model;
  try {
    const admin = await apiAdminGetPage(model.pageId);
    return homePageFromApi(admin);
  } catch {
    return model;
  }
}

/** Если заголовок хранится конкатенацией «первая часть + акцент», отделяем акцент */
function cleanHeadingPart(raw: string, first: string, accent: string): string {
  const clean = raw.trim();
  if (!first && !accent) return clean;
  const combined = [first, accent].filter(Boolean).join(' ');
  if (clean === combined) return first;
  if (accent && clean.endsWith(accent)) return clean.slice(0, clean.length - accent.length).trim();
  return clean || first;
}

// ---------- Разбор страницы API в модель редактора ----------

export function homePageFromApi(page: PublicPage | AdminPageRead): HomePageModel {
  const m = emptyHomePage();
  m.pageId = page.id;
  m.slug = page.slug;
  m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.status = ((page as AdminPageRead).status ?? 'published') as HomePageModel['status'];
  m.publishedAt = page.published_at ?? null;

  const sections: PublicPageSection[] = [...(page.sections ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  let heroCount = 0;
  let numbersCount = 0;
  let richTextCount = 0;
  let ctaCount = 0;

  for (const sec of sections) {
    const p = (sec.payload ?? {}) as Dict;
    switch (sec.type) {
      case 'hero': {
        // Каждая секция hero — один слайд слайдера.
        // extra читается из payload.extra либо из packed-JSON в text/eyebrow.
        const ex = extraOf(p, 'text', 'eyebrow');
        m.slides[heroCount] = {
          ...emptyHeroSlide(),
          badge: str(ex.badge) || cleanPayloadString(p.eyebrow),
          title: str(p.title),
          subtitle: str(ex.subtitle),
          description: cleanPayloadString(p.text),
          imageId: str(p.image_id),
          imageUrl: str(ex.image_url),
          primaryButtonText: str((p.primary_cta as Dict)?.label),
          primaryButtonLink: str((p.primary_cta as Dict)?.url),
          secondaryButtonText: str((p.secondary_cta as Dict)?.label),
          secondaryButtonLink: str((p.secondary_cta as Dict)?.url),
          stats: Array.isArray(p.stats)
            ? (p.stats as Dict[]).map((s) => ({ value: str(s.value), label: str(s.label) }))
            : emptyHeroSlide().stats,
        };
        heroCount += 1;
        break;
      }
      case 'products_grid': {
        const ex = extraOf(p);
        m.catalog = {
          badge: str(ex.badge),
          title: cleanPayloadString(p.heading) || str(ex.title),
          subtitle: str(ex.subtitle),
          buttonText: str(ex.button_text),
          buttonLink: str(ex.button_link) || str((p.filter as Dict | undefined)?.button_link) || '/products',
        };
        break;
      }
      case 'features': {
        const ex = extraOf(p);
        if (ex.variant === 'areas') {
          m.areasTitle = cleanPayloadString(p.heading);
          m.areasSubtitle = str(ex.subtitle);
          m.areasCaption = str(ex.caption);
          m.areas = ((p.items as Dict[]) ?? []).map((it) => {
            const iex = extraOf(it, 'icon');
            return {
              title: str(it.title),
              desc: cleanPayloadString(it.text),
              info: str(iex.info ?? it.info),
              icon: str(iex.icon ?? it.icon),
            };
          });
          if (!m.areas.length) m.areas = [emptyArea()];
        } else {
          m.advantages = {
            badge: str(ex.badge),
            title: cleanPayloadString(p.heading) || str(ex.title),
            subtitle: str(ex.subtitle),
            items: ((p.items as Dict[]) ?? []).map((it) => {
              const iex = extraOf(it, 'icon');
              return {
                title: str(it.title),
                desc: cleanPayloadString(it.text),
                stat: str(iex.stat ?? it.stat),
                statLabel: str(iex.stat_label ?? it.statLabel),
                icon: str(iex.icon ?? it.icon),
              };
            }),
          };
          if (!m.advantages.items.length) m.advantages.items = [emptyAdvItem()];
        }
        break;
      }
      case 'numbers': {
        const ex = extraOf(p);
        // Явный маркер варианта есть — используем его; иначе эвристически:
        // первая numbers-секция — «Цифры», вторая — плитка «Производства».
        const isProduction =
          ex.variant === 'production' ||
          (ex.variant !== 'stats' && numbersCount > 0 && !str(ex.title_first) && !str(ex.title_accent) && !cleanPayloadString(p.heading));
        numbersCount += 1;
        if (isProduction) {
          m.production.tiles = ((p.items as Dict[]) ?? []).map((it) => ({
            value: str(it.value),
            unit: str(it.suffix),
            label: str(it.label),
          }));
        } else {
          // title_first/title_accent: extra → packed list __list → штатный heading
          const packedList = Array.isArray(readList(p, '__unused')) ? null : readList(p, '__list');
          const firstFromList = packedList && typeof packedList[0] === 'string' ? packedList[0] : '';
          const accentFromList = packedList && typeof packedList[1] === 'string' ? packedList[1] : '';
          m.stats = {
            titleFirst: str(ex.title_first) || firstFromList || cleanPayloadString(p.heading),
            titleAccent: str(ex.title_accent) || accentFromList,
            subtitle: str(ex.subtitle),
            items: ((p.items as Dict[]) ?? []).map((it) => ({
              value: str(it.value),
              unit: str(it.suffix),
              label: str(it.label),
            })),
            ctaText: str(ex.cta_text),
            ctaButtonText: str(ex.cta_button_text),
            ctaButtonLink: str(ex.cta_button_link) || '/request',
          };
        }
        break;
      }
      case 'rich_text': {
        const ex = extraOf(p);
        // variant=about у первой rich_text-секции, production у последующих
        const variant =
          ex.variant === 'about' || ex.variant === 'production'
            ? ex.variant
            : richTextCount === 0
              ? 'about'
              : 'production';
        richTextCount += 1;
        if (variant === 'about') {
          m.about = {
            ...m.about,
            badge: str(ex.badge),
            title: cleanPayloadString(p.heading),
            text1: str(ex.text1) || cleanPayloadString(p.body),
            text2: str(ex.text2),
            primaryButtonText: str(ex.primary_button_text),
            primaryButtonLink: str(ex.primary_button_link) || '/about',
            secondaryButtonText: str(ex.secondary_button_text),
            secondaryButtonLink: str(ex.secondary_button_link) || '/contacts',
            videoUrl: str(ex.video_url),
            videoTitle: str(ex.video_title),
          };
        } else {
          m.production = {
            ...m.production,
            title: cleanPayloadString(p.heading),
            text: cleanPayloadString(p.body),
            list: (readList(p, 'list') ?? readList(ex, 'list') ?? []).length
              ? strList(readList(p, 'list') ?? readList(ex, 'list'))
              : strList(ex.list),
            linkText: str(ex.link_text),
            linkUrl: str(ex.link_url) || '/about',
          };
          if (!m.production.list.length) m.production.list = [''];
        }
        break;
      }
      case 'cta': {
        const ex = extraOf(p);
        // variant=apts у первого cta, заявка — у второго
        const variant = ex.variant === 'apts' || ex.variant === 'form' ? ex.variant : ctaCount === 0 ? 'apts' : 'form';
        ctaCount += 1;
        if (variant === 'apts') {
          m.apts = {
            badge: str(ex.badge),
            title: cleanPayloadString(p.heading),
            text: cleanPayloadString(p.text),
            linkText: str((p.button as Dict)?.label),
            linkUrl: str((p.button as Dict)?.url),
            logoId: str(ex.logo_id),
            logoUrl: str(ex.logo_url),
            logoCaption: str(ex.logo_caption),
          };
        } else {
          const packedList = readList(p, '__list');
          const firstFromList = packedList && typeof packedList[0] === 'string' ? packedList[0] : '';
          const accentFromList = packedList && typeof packedList[1] === 'string' ? packedList[1] : '';
          m.cta = {
            badge: str(ex.badge),
            titleFirst: str(ex.title_first) || firstFromList || cleanHeadingPart(str(p.heading), str(ex.title_first), str(ex.title_accent)),
            titleAccent: str(ex.title_accent) || accentFromList,
            text: str(p.text),
            benefits: Array.isArray(ex.benefits)
              ? (ex.benefits as Dict[]).map((b) => ({ title: str(b.title), desc: str(b.desc) }))
              : m.cta.benefits,
            miniStats: Array.isArray(ex.mini_stats)
              ? (ex.mini_stats as Dict[]).map((s) => ({ value: str(s.value), label: str(s.label) }))
              : m.cta.miniStats,
            formTitle: str(ex.form_title),
          };
        }
        break;
      }
      case 'dealers': {
        const ex = extraOf(p);
        m.dealers = { badge: str(ex.badge), title: cleanPayloadString(p.heading), subtitle: str(ex.subtitle) };
        break;
      }
      default:
        // news_feed, documents, gallery, contacts, faq и пр. — сохраняем как есть
        m.unknownSections.push({ type: sec.type, sort_order: sec.sort_order, payload: p, enabled: (sec as any).enabled ?? true });
    }
  }

  if (!m.slides.length) m.slides = [emptyHeroSlide()];
  return m;
}

// ---------- Сборка секций для PATCH/POST ----------

const nonEmptyExtra = (d: Dict): Dict => {
  const out: Dict = {};
  Object.entries(d).forEach(([k, v]) => {
    if (v === '' || v === null || v === undefined) return;
    if (Array.isArray(v) && v.length === 0) return;
    out[k] = v;
  });
  return out;
};

const link = (label: string, url: string): Dict | undefined =>
  label.trim() && url.trim() ? { label, url } : undefined;

/**
 * Собирает sections[] для UpdatePageRequest/CreatePageRequest.
 * Порядок соответствует визульному порядку блоков главной страницы.
 */
export function homePageToSections(m: HomePageModel): SectionWrite[] {
  const sections: SectionWrite[] = [];
  const push = (enabled: boolean, type: string, payload: Dict) =>
    sections.push({ enabled, content: { type, payload } });

  // 1. Hero — по секции на слайд.
  //     payload соответствует HeroPayload (additionalProperties:false):
  //     title, eyebrow, text, image_id, primary_cta, secondary_cta.
  //     Дизайн-поля (badge/subtitle/image_url/stats) упакованы packed-JSON в text.
  for (const s of m.slides) {
    if (!s.title.trim()) continue;
    const exHero = nonEmptyExtra({
      badge: s.badge,
      subtitle: s.subtitle,
      image_url: s.imageUrl,
      stats: s.stats.filter((st) => st.value || st.label),
    });
    const heroPayload: Dict = {
      title: s.title,
      eyebrow: s.badge || undefined,
      text: s.description || undefined,
      image_id: s.imageId || undefined,
      primary_cta: link(s.primaryButtonText, s.primaryButtonLink),
      secondary_cta: link(s.secondaryButtonText, s.secondaryButtonLink),
      // мини-статистика слайда — свободное поле (публичный endpoint сохраняет payload как есть)
      stats: s.stats.filter((st) => st.value || st.label),
    };
    putPackedExtra(heroPayload, 'text', ['eyebrow'], exHero);
    push(true, 'hero', heroPayload);
  }

  // 2. Каталог (products_grid) — карточки берутся из каталога API.
  //    Штатных свободных строковых полей у products_grid нет — дизайн-поля
  //    блока кладём в extra (публичный endpoint их сохраняет и отдаёт обратно).
  push(true, 'products_grid', {
    heading: m.catalog.title || undefined,
    limit: 8,
    extra: nonEmptyExtra({
      badge: m.catalog.badge,
      subtitle: m.catalog.subtitle,
      button_text: m.catalog.buttonText,
      button_link: m.catalog.buttonLink,
    }),
  });

  // 3. Области применения (features). variant/design-поля — в extra + подстраховка в heading.
  const areaItems = m.areas
    .filter((a) => a.title.trim())
    .map((a) => {
      const iex = nonEmptyExtra({ info: a.info, icon: a.icon });
      const it: Dict = { title: a.title, text: a.desc || undefined, icon: a.icon || undefined };
      putPackedExtra(it, 'icon', [], iex);
      return it;
    });
  if (areaItems.length) {
    const areasPayload: Dict = {
      heading: m.areasTitle || undefined,
      items: areaItems,
    };
    putPackedExtra(areasPayload, 'heading', [], nonEmptyExtra({ variant: 'areas', subtitle: m.areasSubtitle, caption: m.areasCaption }));
    push(true, 'features', areasPayload);
  }

  // 4. Преимущества (features)
  const advItems = m.advantages.items
    .filter((a) => a.title.trim())
    .map((a) => {
      const iex = nonEmptyExtra({ stat: a.stat, stat_label: a.statLabel, icon: a.icon });
      const it: Dict = { title: a.title, text: a.desc || undefined, icon: a.icon || undefined };
      putPackedExtra(it, 'icon', [], iex);
      return it;
    });
  if (advItems.length) {
    const advPayload: Dict = {
      heading: m.advantages.title || undefined,
      items: advItems,
    };
    putPackedExtra(advPayload, 'heading', [], nonEmptyExtra({ variant: 'advantages', badge: m.advantages.badge, subtitle: m.advantages.subtitle }));
    push(true, 'features', advPayload);
  }

  // 5. Цифры (numbers) — design-поля упаковываются в heading первой numbers-секции.
  const numItems = m.stats.items
    .filter((s) => s.value.trim() || s.label.trim())
    .map((s) => ({ value: s.value, label: s.label, suffix: s.unit || undefined }));
  if (numItems.length) {
    const numsPayload: Dict = {
      heading: m.stats.titleFirst || undefined,
      items: numItems,
    };
    putPackedExtra(numsPayload, 'heading', [], nonEmptyExtra({
      variant: 'stats',
      title_first: m.stats.titleFirst,
      title_accent: m.stats.titleAccent,
      subtitle: m.stats.subtitle,
      cta_text: m.stats.ctaText,
      cta_button_text: m.stats.ctaButtonText,
      cta_button_link: m.stats.ctaButtonLink,
    }));
    push(true, 'numbers', numsPayload);
  }

  // 6. О компании (rich_text, variant=about) — design-поля в body (packed-JSON).
  if (m.about.title.trim() || m.about.text1.trim()) {
    const aboutPayload: Dict = {
      heading: m.about.title || undefined,
      body: m.about.text1 || m.about.text2 || ' ',
    };
    putPackedExtra(aboutPayload, 'body', [], nonEmptyExtra({
      variant: 'about',
      badge: m.about.badge,
      text1: m.about.text1,
      text2: m.about.text2,
      primary_button_text: m.about.primaryButtonText,
      primary_button_link: m.about.primaryButtonLink,
      secondary_button_text: m.about.secondaryButtonText,
      secondary_button_link: m.about.secondaryButtonLink,
      video_url: m.about.videoUrl,
      video_title: m.about.videoTitle,
    }));
    push(true, 'rich_text', aboutPayload);
  }

  // 7. Производство (rich_text + numbers с маркером варианта)
  if (m.production.title.trim() || m.production.text.trim()) {
    const prodPayload: Dict = {
      heading: m.production.title || undefined,
      body: m.production.text || ' ',
    };
    putPackedExtra(prodPayload, 'body', ['heading'], nonEmptyExtra({
      variant: 'production',
      list: m.production.list.filter((x) => x.trim()),
      link_text: m.production.linkText,
      link_url: m.production.linkUrl,
    }));
    push(true, 'rich_text', prodPayload);
    const tiles = m.production.tiles
      .filter((t) => t.value.trim() || t.label.trim())
      .map((t) => ({ value: t.value, label: t.label, suffix: t.unit || undefined }));
    if (tiles.length) {
      const tilesPayload: Dict = { items: tiles };
      putPackedExtra(tilesPayload, 'heading', [], { variant: 'production' });
      push(true, 'numbers', tilesPayload);
    }
  }

  // 8. АПТС (cta, variant=apts). button обязателен по схеме CtaPayload.
  //    Design-поля пачкуем в text (если он пуст) либо дописываем к нему.
  if (m.apts.title.trim() || m.apts.text.trim()) {
    const aptsPayload: Dict = {
      heading: m.apts.title || 'АПТС',
      text: m.apts.text || undefined,
      button: link(m.apts.linkText, m.apts.linkUrl) ?? { label: m.apts.linkText || 'Подробнее', url: m.apts.linkUrl || '#' },
    };
    putPackedExtra(aptsPayload, 'text', ['heading'], nonEmptyExtra({
      variant: 'apts',
      badge: m.apts.badge,
      logo_id: m.apts.logoId,
      logo_url: m.apts.logoUrl,
      logo_caption: m.apts.logoCaption,
    }));
    push(true, 'cta', aptsPayload);
  }

  // 9. Представительства (dealers) — design-поля в country/region (не участвуют в рендере списка)
  const dealersPayload: Dict = {
    heading: m.dealers.title || undefined,
  };
  putPackedExtra(dealersPayload, 'country', ['region'], nonEmptyExtra({ badge: m.dealers.badge, subtitle: m.dealers.subtitle }));
  push(true, 'dealers', dealersPayload);

  // 10. Заявка (cta). Заголовок — конкатенация частей (в схему кладётся целиком).
  if (m.cta.titleFirst.trim() || m.cta.titleAccent.trim() || m.cta.text.trim()) {
    const ctaPayload: Dict = {
      heading: [m.cta.titleFirst, m.cta.titleAccent].filter(Boolean).join(' ') || 'Оставить заявку',
      text: m.cta.text || undefined,
      button: { label: 'Отправить заявку', url: '/request' },
    };
    putPackedExtra(ctaPayload, 'text', ['heading'], nonEmptyExtra({
      variant: 'form',
      badge: m.cta.badge,
      title_first: m.cta.titleFirst,
      title_accent: m.cta.titleAccent,
      benefits: m.cta.benefits.filter((b) => b.title || b.desc),
      mini_stats: m.cta.miniStats.filter((s) => s.value || s.label),
      form_title: m.cta.formTitle,
    }));
    push(true, 'cta', ctaPayload);
  }

  // Сохраняем неизрасходованные секции неизвестного происхождения
  for (const u of m.unknownSections) {
    push(u.enabled, u.type, u.payload);
  }

  return sections.map((s) => ({ ...s, content: { ...s.content, payload: stripNullish(s.content.payload) } }));
}

/** Убирает undefined/null ключи — payload должен содержать только валидные значения */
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

// ---------- Нормализация публичной модели для рендера ----------

export interface RenderableHome {
  slides: HeroSlide[];
  catalog: CatalogBlock;
  areas: { title: string; subtitle: string; caption: string; items: AreaItem[] };
  advantages: AdvantagesBlock;
  stats: StatsBlock;
  about: AboutBlock;
  production: ProductionBlock;
  apts: AptsBlock;
  dealers: DealersBlock;
  cta: CtaBlock;
  seo?: PublicPage['seo'];
}

export function toRenderable(page: PublicPage): RenderableHome {
  const m = homePageFromApi(page);
  return {
    slides: m.slides.filter((s) => s.title.trim()),
    catalog: m.catalog,
    areas: { title: m.areasTitle, subtitle: m.areasSubtitle, caption: m.areasCaption, items: m.areas.filter((a) => a.title.trim()) },
    advantages: m.advantages,
    stats: m.stats,
    about: m.about,
    production: m.production,
    apts: m.apts,
    dealers: m.dealers,
    cta: m.cta,
    seo: page.seo ?? null,
  };
}
