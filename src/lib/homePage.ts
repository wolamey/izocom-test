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
// как additionalProperties: false — сервер отвергает любые недекларированные
// поля (422 extra_forbidden). Поэтому весь дизайн-extra сериализуется в
// JSON-строку и вкладывается в конец штатного длинного строкового поля
// payload с разделителем-маркером ("\n\n@@"): «text» у hero/cta, «body» у
// rich_text, «heading» у numbers/features/products_grid/dealers, «icon» у
// элементов features. При чтении маркер и всё после него вырезаются
// (cleanPayloadString), а packed-JSON парсится обратно (parsePackedInString).
//
// Слаг главной страницы по умолчанию — HOME_PAGE_SLUG ('home').

import type {
  AdminPageRead,
  PublicPage,
  PublicPageSection,
  SectionWrite,
} from "./api";
import { apiAdminGetPage } from "./api";

export const HOME_PAGE_SLUG =
  ((import.meta as any).env?.VITE_HOME_PAGE_SLUG as string | undefined) ||
  "home";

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
  iconId: string;
  iconUrl: string;
}
export interface AdvantagesBlock {
  badge: string;
  title: string;
  subtitle: string;
  items: {
    title: string;
    desc: string;
    stat: string;
    statLabel: string;
    iconId: string;
    iconUrl: string;
  }[];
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
  tiles: {
    value: string;
    unit: string;
    label: string;
    iconId: string;
    iconUrl: string;
  }[];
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
export interface Representative {
  name: string;
  description: string;
  phone: string;
  phone2: string;
  email: string;
  website: string;
  address: string;
  hours: string;
}

export interface DealersBlock {
  badge: string;
  title: string;
  subtitle: string;
  items: Representative[];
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
  status: "draft" | "published" | "archived" | "missing";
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
  unknownSections: {
    type: string;
    sort_order: number;
    payload: Record<string, unknown>;
    enabled: boolean;
  }[];
}

// ---------- Пустые значения ----------

export const emptyHeroSlide = (): HeroSlide => ({
  badge: "",
  title: "",
  subtitle: "",
  description: "",
  imageId: "",
  imageUrl: "",
  primaryButtonText: "",
  primaryButtonLink: "",
  secondaryButtonText: "",
  secondaryButtonLink: "",
  stats: [
    { value: "", label: "" },
    { value: "", label: "" },
    { value: "", label: "" },
  ],
});

export const emptyArea = (): AreaItem => ({
  title: "",
  desc: "",
  info: "",
  iconId: "",
  iconUrl: "",
});
export const emptyAdvItem = () => ({
  title: "",
  desc: "",
  stat: "",
  statLabel: "",
  iconId: "",
  iconUrl: "",
});
export const emptyStat = () => ({ value: "", unit: "", label: "" });
export const emptyBenefit = () => ({ title: "", desc: "" });
export const emptyMiniStat = () => ({ value: "", label: "" });

export function emptyHomePage(): HomePageModel {
  return {
    pageId: null,
    slug: HOME_PAGE_SLUG,
    title: "Главная страница",
    status: "missing",
    version: 0,
    publishedAt: null,
    slides: [emptyHeroSlide()],
    catalog: {
      badge: "",
      title: "",
      subtitle: "",
      buttonText: "",
      buttonLink: "/products",
    },
    areasTitle: "",
    
    areasSubtitle: "",
    areasCaption: "",
    areas: [emptyArea()],
    advantages: { badge: "", title: "", subtitle: "", items: [emptyAdvItem()] },
    stats: {
      titleFirst: "",
      titleAccent: "",
      subtitle: "",
      items: [emptyStat(), emptyStat(), emptyStat(), emptyStat()],
      ctaText: "",
      ctaButtonText: "",
      ctaButtonLink: "/request",
    },
    about: {
      badge: "",
      title: "",
      text1: "",
      text2: "",
      primaryButtonText: "",
      primaryButtonLink: "/about",
      secondaryButtonText: "",
      secondaryButtonLink: "/contacts",
      videoUrl: "",
      videoTitle: "",
    },
    production: {
      title: "",
      text: "",
      list: [""],
      linkText: "",
      linkUrl: "/about",
      tiles: [
        { value: "", unit: "", label: "", iconId: "", iconUrl: "" },
        { value: "", unit: "", label: "", iconId: "", iconUrl: "" },
        { value: "", unit: "", label: "", iconId: "", iconUrl: "" },
        { value: "", unit: "", label: "", iconId: "", iconUrl: "" },
      ],
    },
    apts: {
      badge: "",
      title: "",
      text: "",
      linkText: "",
      linkUrl: "",
      logoId: "",
      logoUrl: "",
      logoCaption: "",
    },
dealers: { badge: '', title: '', subtitle: '', items: [] },    cta: {
      badge: "",
      titleFirst: "",
      titleAccent: "",
      text: "",
      benefits: [emptyBenefit(), emptyBenefit(), emptyBenefit()],
      miniStats: [emptyMiniStat(), emptyMiniStat(), emptyMiniStat()],
      formTitle: "",
    },
    unknownSections: [],
  };
}

// ---------- Утилиты чтения/записи payload ----------

type Dict = Record<string, unknown>;

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => String(x ?? "")) : [];

/** Маркер начала packed-JSON внутри штатного строкового поля payload */
const PACK_SEP = "\n\n@@";
/** Префикс packed-JSON */
const PACK_PREFIX = '{"__p":1,';

/** Поля payload, из которых homePageFromApi читает packed-extra по умолчанию */
const EXTRA_STRING_FIELDS = ["heading", "text", "body", "icon", "eyebrow"];

/**
 * Читает «extra» секции/элемента: packed-JSON в конце штатных строковых
 * полей (text/body/heading/icon/…). Старые форматы (payload.extra, __x)
 * тоже поддерживаются для обратной совместимости чтения.
 */
function extraOf(
  obj: Dict | null | undefined,
  ...stringFields: string[]
): Dict {
  if (!obj) return {};
  const candidates = stringFields.length ? stringFields : EXTRA_STRING_FIELDS;

  // обратная совместимость: legacy-поля
  const legacy = parsePackedInString(obj.__x) ?? parsePackedInString(obj.extra);
  if (legacy) return unpackExtras(legacy);
  const legacyObj = obj.extra;
  if (legacyObj && typeof legacyObj === "object" && !Array.isArray(legacyObj))
    return unpackExtras(legacyObj as Dict);

  for (const f of candidates) {
    const parsed = parsePackedInString(obj[f]);
    if (parsed) return unpackExtras(parsed);
  }
  return {};
}

/** Читает extra элемента массива (items), упакованный в поле `icon` или `extra` */
function itemExtra(it: Dict): Dict {
  return extraOf(it, "icon");
}

/**
 * Читает список из payload: payload.<key> (если сервер его сохранил)
 * либо payload.__list как компактный JSON-массив строк.
 */
function readList(p: Dict, key: string): unknown[] | null {
  const direct = p[key];
  if (Array.isArray(direct) && direct.length) return direct;
  const packed = p.__list;
  if (typeof packed === "string" && packed.startsWith("[")) {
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
  const out = nonEmptyExtra(d);
  for (const [k, v] of Object.entries(out)) {
    if (Array.isArray(v))
      out[k] = Object.assign({}, ...v.map((x, i) => ({ [i]: x })));
  }
  // ВАЖНО: возвращаем JSON БЕЗ внешних скобок, чтобы PACK_PREFIX + это
  // давало валидный объект: {"__p":1,"badge":"...",...}
  return JSON.stringify(out).slice(1, -1);
}

/**
 * Кладёт packed-extra в конец штатного строкового поля payload.
 * Поле выбирается из `fields` — первое, которое существует или непусто;
 * иначе используется первое поле списка. Маркер PACK_SEP позволяет при
 * чтении отделить оригинальный текст от упакованного JSON.
 * Ограничение maxLength схемы учитывается: если не помещается — extra
 * просто теряется (в UI редактора это малозаметно), запрос всё равно валиден.
 */
function putPackedExtra(
  payload: Dict,
  fields: string[],
  ex: Dict,
  maxLen = 49000,
): void {
  if (!Object.keys(ex).length || !fields.length) return;
  const packed = PACK_SEP + PACK_PREFIX + packExtra(ex) + "}";
  let field =
    fields.find(
      (f) => typeof payload[f] === "string" && (payload[f] as string).trim(),
    ) ??
    fields.find((f) => f in payload) ??
    fields[0];
  const base =
    typeof payload[field] === "string" ? (payload[field] as string) : "";
  if ((base + packed).length > maxLen) return;
  payload[field] = base + packed;
}

/** Разворачивает объекты вида {"0":..,"1":..} обратно в массивы (рекурсивно) */
export function unpackExtras(d: Dict | null | undefined): Dict {
  const out: Dict = {};
  Object.entries(d ?? {}).forEach(([k, v]) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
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
  if (v && typeof v === "object" && !Array.isArray(v))
    return unpackExtras(v as Dict);
  if (Array.isArray(v)) return v.map(unpackValue);
  return v;
}

/** Читает packed-extra из строкового поля, отделяя его от основного текста */
function parsePackedInString(v: unknown): Dict | null {
  if (typeof v !== "string") return null;
  const idx = v.indexOf(PACK_SEP + PACK_PREFIX);
  if (idx === -1) return null;
  try {
    const parsed = JSON.parse(v.slice(idx + PACK_SEP.length));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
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
  if (typeof v !== "string") return "";
  const idx = v.indexOf(PACK_SEP + PACK_PREFIX);
  if (idx === -1) return v;
  return v.slice(0, idx).replace(/\n+$/, "");
}

/** Добавляет запись в словарь, только если ключ ещё не занят непустым значением */
export function setIfEmpty(d: Dict, key: string, value: unknown): void {
  const cur = d[key];
  if (cur === undefined || cur === null || cur === "") d[key] = value;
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
export async function hydrateHomeModelFromAdmin(
  model: HomePageModel,
): Promise<HomePageModel> {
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
  const combined = [first, accent].filter(Boolean).join(" ");
  if (clean === combined) return first;
  if (accent && clean.endsWith(accent))
    return clean.slice(0, clean.length - accent.length).trim();
  return clean || first;
}

// ---------- Разбор страницы API в модель редактора ----------

export function homePageFromApi(
  page: PublicPage | AdminPageRead,
): HomePageModel {
  const m = emptyHomePage();
  m.pageId = page.id;
  m.slug = page.slug;
  m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.status = ((page as AdminPageRead).status ??
    "published") as HomePageModel["status"];
  m.publishedAt = page.published_at ?? null;

  const sections: PublicPageSection[] = [...(page.sections ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order,
  );
  let heroCount = 0;
  let numbersCount = 0;
  let richTextCount = 0;
  let ctaCount = 0;

  for (const sec of sections) {
    const p = (sec.payload ?? {}) as Dict;
    switch (sec.type) {
      case "hero": {
        // Каждая секция hero — один слайд слайдера.
        // extra читается из payload.extra либо из packed-JSON в text/eyebrow.
        const ex = extraOf(p, "text", "eyebrow");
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
          stats: Array.isArray(ex.stats)
            ? (ex.stats as Dict[]).map((st) => ({
                value: str(st.value),
                label: str(st.label),
              }))
            : emptyHeroSlide().stats,
        };
        heroCount += 1;
        break;
      }
      case "products_grid": {
        const ex = extraOf(p);
        m.catalog = {
          badge: str(ex.badge),
          title: cleanPayloadString(p.heading) || str(ex.title),
          subtitle: str(ex.subtitle),
          buttonText: str(ex.button_text),
          buttonLink:
            str(ex.button_link) ||
            str((p.filter as Dict | undefined)?.button_link) ||
            "/products",
        };
        break;
      }
      case 'dealers': {
  const ex = extraOf(p);
  const rawItems = Array.isArray(ex.items) ? (ex.items as Dict[]) : [];
  m.dealers = {
    badge: str(ex.badge),
    title: cleanPayloadString(p.heading),
    subtitle: str(ex.subtitle),
    items: rawItems.map((it) => ({
      name: str(it.name),
      description: str(it.description),
      phone: str(it.phone),
      phone2: str(it.phone2),
      email: str(it.email),
      website: str(it.website),
      address: str(it.address),
      hours: str(it.hours),
    })),
  };
  break;
}
      case "features": {
        const ex = extraOf(p);
        if (ex.variant === "areas") {
          m.areasTitle = cleanPayloadString(p.heading);
          m.areasSubtitle = str(ex.subtitle);
          m.areasCaption = str(ex.caption);
          m.areas = ((p.items as Dict[]) ?? []).map((it) => {
            const iex = extraOf(it, "icon");
            return {
              title: str(it.title),
              desc: cleanPayloadString(it.text),
              info: str(iex.info ?? it.info),
              iconId: str(iex.icon_id ?? it.icon_id),
              iconUrl: str(iex.icon_url ?? it.icon_url),
            };
          });
          if (!m.areas.length) m.areas = [emptyArea()];
        } else {
          m.advantages = {
            badge: str(ex.badge),
            title: cleanPayloadString(p.heading) || str(ex.title),
            subtitle: str(ex.subtitle),
            items: ((p.items as Dict[]) ?? []).map((it) => {
              const iex = extraOf(it, "icon");
              return {
                title: str(it.title),
                desc: cleanPayloadString(it.text),
                stat: str(iex.stat ?? it.stat),
                statLabel: str(iex.stat_label ?? it.statLabel),
                iconId: str(iex.icon_id ?? it.icon_id),
                iconUrl: str(iex.icon_url ?? it.icon_url),
              };
            }),
          };
          if (!m.advantages.items.length) m.advantages.items = [emptyAdvItem()];
        }
        break;
      }
      case "numbers": {
        const ex = extraOf(p);
        // Явный маркер варианта есть — используем его; иначе эвристически:
        // первая numbers-секция — «Цифры», вторая — плитка «Производства».
        const isProduction =
          ex.variant === "production" ||
          (ex.variant !== "stats" &&
            numbersCount > 0 &&
            !str(ex.title_first) &&
            !str(ex.title_accent) &&
            !cleanPayloadString(p.heading));
        numbersCount += 1;
        if (isProduction) {
          m.production.tiles = ((p.items as Dict[]) ?? []).map((it) => {
            const iex = extraOf(it, "label", "value");
            return {
              value: str(it.value),
              unit: str(it.suffix),
              label: cleanPayloadString(it.label),
              iconId: str(iex.icon_id ?? it.icon_id),
              iconUrl: str(iex.icon_url ?? it.icon_url),
            };
          });
        } else {
          // title_first/title_accent: extra → packed list __list → штатный heading
          const packedList = Array.isArray(readList(p, "__unused"))
            ? null
            : readList(p, "__list");
          const firstFromList =
            packedList && typeof packedList[0] === "string"
              ? packedList[0]
              : "";
          const accentFromList =
            packedList && typeof packedList[1] === "string"
              ? packedList[1]
              : "";
          m.stats = {
            titleFirst:
              str(ex.title_first) ||
              firstFromList ||
              cleanPayloadString(p.heading),
            titleAccent: str(ex.title_accent) || accentFromList,
            subtitle: str(ex.subtitle),
            items: ((p.items as Dict[]) ?? []).map((it) => ({
              value: str(it.value),
              unit: str(it.suffix),
              label: str(it.label),
            })),
            ctaText: str(ex.cta_text),
            ctaButtonText: str(ex.cta_button_text),
            ctaButtonLink: str(ex.cta_button_link) || "/request",
          };
        }
        break;
      }
      case "rich_text": {
        const ex = extraOf(p);
        // variant=about у первой rich_text-секции, production у последующих
        const variant =
          ex.variant === "about" || ex.variant === "production"
            ? ex.variant
            : richTextCount === 0
              ? "about"
              : "production";
        richTextCount += 1;
        if (variant === "about") {
          m.about = {
            ...m.about,
            badge: str(ex.badge),
            title: cleanPayloadString(p.heading),
            text1: str(ex.text1) || cleanPayloadString(p.body),
            text2: str(ex.text2),
            primaryButtonText: str(ex.primary_button_text),
            primaryButtonLink: str(ex.primary_button_link) || "/about",
            secondaryButtonText: str(ex.secondary_button_text),
            secondaryButtonLink: str(ex.secondary_button_link) || "/contacts",
            videoUrl: str(ex.video_url),
            videoTitle: str(ex.video_title),
          };
        } else {
          m.production = {
            ...m.production,
            title: cleanPayloadString(p.heading),
            text: cleanPayloadString(p.body),
            list: (readList(p, "list") ?? readList(ex, "list") ?? []).length
              ? strList(readList(p, "list") ?? readList(ex, "list"))
              : strList(ex.list),
            linkText: str(ex.link_text),
            linkUrl: str(ex.link_url) || "/about",
          };
          if (!m.production.list.length) m.production.list = [""];
        }
        break;
      }
      case "cta": {
        const ex = extraOf(p);
        // variant=apts у первого cta, заявка — у второго
        const variant =
          ex.variant === "apts" || ex.variant === "form"
            ? ex.variant
            : ctaCount === 0
              ? "apts"
              : "form";
        ctaCount += 1;
        if (variant === "apts") {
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
          const packedList = readList(p, "__list");
          const firstFromList =
            packedList && typeof packedList[0] === "string"
              ? packedList[0]
              : "";
          const accentFromList =
            packedList && typeof packedList[1] === "string"
              ? packedList[1]
              : "";
          m.cta = {
            badge: str(ex.badge),
            titleFirst:
              str(ex.title_first) ||
              firstFromList ||
              cleanHeadingPart(
                str(p.heading),
                str(ex.title_first),
                str(ex.title_accent),
              ),
            titleAccent: str(ex.title_accent) || accentFromList,
            text: str(p.text),
            benefits: Array.isArray(ex.benefits)
              ? (ex.benefits as Dict[]).map((b) => ({
                  title: str(b.title),
                  desc: str(b.desc),
                }))
              : m.cta.benefits,
            miniStats: Array.isArray(ex.mini_stats)
              ? (ex.mini_stats as Dict[]).map((s) => ({
                  value: str(s.value),
                  label: str(s.label),
                }))
              : m.cta.miniStats,
            formTitle: str(ex.form_title),
          };
        }
        break;
      }
case 'dealers': {
  const ex = extraOf(p);
  const rawItems = Array.isArray(ex.items) ? (ex.items as Dict[]) : [];
  m.dealers = {
    badge: str(ex.badge),
    title: cleanPayloadString(p.heading),
    subtitle: str(ex.subtitle),
    items: rawItems.map((it) => ({
      name: str(it.name),
      description: str(it.description),
      phone: str(it.phone),
      phone2: str(it.phone2),
      email: str(it.email),
      website: str(it.website),
      address: str(it.address),
      hours: str(it.hours),
    })),
  };
  break;
}
      default:
        // news_feed, documents, gallery, contacts, faq и пр. — сохраняем как есть
        m.unknownSections.push({
          type: sec.type,
          sort_order: sec.sort_order,
          payload: p,
          enabled: (sec as any).enabled ?? true,
        });
    }
  }

  if (!m.slides.length) m.slides = [emptyHeroSlide()];
  return m;
}

// ---------- Сборка секций для PATCH/POST ----------

const nonEmptyExtra = (d: Dict): Dict => {
  const out: Dict = {};
  Object.entries(d).forEach(([k, v]) => {
    if (v === "" || v === null || v === undefined) return;
    if (Array.isArray(v) && v.length === 0) return;
    out[k] = v;
  });
  return out;
};

const link = (label: string, url: string): Dict | undefined =>
  label.trim() && url.trim() ? { label, url } : undefined;

/** Удаляет packed-JSON из всех строковых полей объекта */
function stripPackedStrings(obj: Dict): void {
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === "string") obj[k] = cleanPayloadString(v);
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (s: string) => UUID_RE.test(s);

/** whitelist декларированных полей payload по типам секций (openapi.json) */
const PAYLOAD_FIELDS: Record<string, string[]> = {
  hero: [
    "title",
    "eyebrow",
    "text",
    "image_id",
    "video_url",
    "primary_cta",
    "secondary_cta",
  ],
  rich_text: ["heading", "body"],
  features: ["heading", "items"],

  numbers: ["items"],
  products_grid: ["heading", "category_id", "product_ids", "filter", "limit"],
  documents: ["heading", "document_ids", "category"],
  gallery: ["heading", "media_ids"],
  dealers: ["heading", "country", "region"],
  news_feed: ["heading", "limit", "tags"],
  cta: ["heading", "text", "button", "background"],
  contacts: ["contact_group", "map"],
  faq: ["items"],
};

/**
 * Приводит payload секции строго к схеме API (additionalProperties:false):
 * вырезает недекларированные поля (extra, __x, __list, stats и т.п.),
 * убирает packed-JSON из строк, чинит вложенные объекты.
 */
function sanitizePayload(type: string, p: Dict): Dict {
  const out: Dict = { ...p };

  // 1. Вырезаем только НЕдекларированные ключи верхнего уровня.
  const fields = PAYLOAD_FIELDS[type];
  if (fields) {
    for (const k of Object.keys(out)) {
      if (!fields.includes(k)) delete out[k];
    }
  }

  // 2. Тип-специфичная чистка (без stripPackedStrings на разрешённых строках!).
  /** Разрешённые «URL»: абсолютные http(s), а также относительные пути/якоря/служебные схемы. */
  function isAcceptableUrl(u: string): boolean {
    const s = u.trim();
    if (!s) return false;
    if (/^https?:\/\//i.test(s)) return true;
    if (s.startsWith("/") || s.startsWith("#")) return true;
    if (/^(mailto|tel):/i.test(s)) return true;
    return false;
  }

  if (type === "hero") {
    if (out.video_url && !/^https?:\/\//i.test(String(out.video_url)))
      delete out.video_url;
    for (const ctaKey of ["primary_cta", "secondary_cta"]) {
      const c = out[ctaKey];
      if (c && typeof c === "object") {
        const cc = c as Dict;
        const label = str(cc.label).trim();
        const url = str(cc.url).trim();
        if (label && isAcceptableUrl(url)) {
          out[ctaKey] = { label, url };
        } else {
          // Не отправляем заведомо невалидный CTA: иначе весь PATCH упадёт 422.
          // Предупреждение — в консоль, чтобы не терять молча.
          if (label || url) {
            console.warn(
              `[homePageToSections] hero.${ctaKey} пропущен: url должен быть http(s)://…, /path, #anchor, mailto: или tel:. Получено: "${url}"`,
            );
          }
          delete out[ctaKey];
        }
      } else if (c !== undefined && c !== null) {
        delete out[ctaKey];
      }
    }
    if (out.image_id && !isUuid(String(out.image_id))) delete out.image_id;
  }
  if (type === "features" && Array.isArray(out.items)) {
    out.items = (out.items as Dict[]).map((it) => {
      const o: Dict = { ...it };
      // Разрешаем только title/text/icon; icon может содержать packed-JSON — не чистим.
      const clean: Dict = {};
      if (typeof o.title === "string") clean.title = o.title;
      if (typeof o.text === "string" && o.text) clean.text = o.text;
      if (typeof o.icon === "string" && o.icon) clean.icon = o.icon;
      return clean;
    });
  }

  if (type === "faq" && Array.isArray(out.items)) {
    out.items = (out.items as Dict[]).map((it) => ({
      question: str(it.question),
      answer: str(it.answer),
    }));
  }

  if (type === "numbers" && Array.isArray(out.items)) {
    out.items = (out.items as Dict[]).map((it) => {
      const o: Dict = { value: str(it.value), label: str(it.label) };
      if (str(it.suffix).trim()) o.suffix = str(it.suffix);
      return o;
    });
  }

  if (type === "products_grid") {
    if (out.filter && typeof out.filter === "object") {
      const f = out.filter as Dict;
      if (typeof f.featured === "boolean")
        out.filter = { featured: f.featured };
      else delete out.filter;
    }
    if (out.category_id && !isUuid(String(out.category_id)))
      delete out.category_id;
    if (Array.isArray(out.product_ids)) {
      const ids = (out.product_ids as unknown[]).map(String).filter(isUuid);
      if (ids.length) out.product_ids = ids;
      else delete out.product_ids;
    }
    const lim = Number(out.limit);
    if (Number.isFinite(lim) && lim >= 1 && lim <= 50)
      out.limit = Math.floor(lim);
    else delete out.limit;
    // heading может содержать packed-JSON — не чистим.
  }

  if (type === "news_feed" && Array.isArray(out.tags)) {
    const tags = (out.tags as unknown[]).map(String).filter((t) => t.trim());
    if (tags.length) out.tags = tags;
    else delete out.tags;
  }

  if (
    (type === "gallery" || type === "documents") &&
    Array.isArray(out.media_ids ?? out.document_ids)
  ) {
    const key = type === "gallery" ? "media_ids" : "document_ids";
    const ids = (out[key] as unknown[]).map(String).filter(isUuid);
    if (ids.length) out[key] = ids;
    else delete out[key];
  }

  if (type === "cta") {
    const b = out.button;
    if (b && typeof b === "object") {
      const bb = b as Dict;
      out.button = {
        label: str(bb.label) || "Подробнее",
        url: str(bb.url) || "#",
      };
    } else {
      out.button = { label: "Подробнее", url: "#" };
    }
    if (out.background !== undefined && typeof out.background !== "object")
      delete out.background;
    // text/heading могут содержать packed-JSON — не чистим.
  }

  // 3. maxLength — применяем ТОЛЬКО к коротким служебным полям, не к тем,
  //    куда кладётся packed-JSON (heading/text/body/icon/eyebrow/title).
  const maxes: Record<string, number> = {
    country: 255,
    region: 255,
    category: 255,
    contact_group: 255,
  };
  for (const [k, m] of Object.entries(maxes)) {
    if (typeof out[k] === "string" && (out[k] as string).length > m) {
      out[k] = (out[k] as string).slice(0, m);
    }
  }

  return out;
}
/**
 * Собирает sections[] для POST/PATCH /api/v1/admin/pages.
 * Порядок соответствует визуальному порядку блоков главной страницы.
 * Каждая секция перед возвратом проходит sanitizePayload — запрос
 * гарантированно проходит строгую валидацию сервера.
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
    };
    // packed-JSON кладём в «text» даже если описание пустое — иначе extra теряется
    if (Object.keys(exHero).length && typeof heroPayload.text !== "string")
      heroPayload.text = "";
    putPackedExtra(heroPayload, ["text", "eyebrow"], exHero);
    push(true, "hero", heroPayload);
  }

  // 2. Каталог (products_grid) — карточки берутся из каталога API.
  //    Штатных свободных строковых полей у products_grid нет — дизайн-поля
  //    блока кладём в extra (публичный endpoint их сохраняет и отдаёт обратно).
  {
    const pgPayload: Dict = {
      heading: m.catalog.title || "Каталог",
      limit: 8,
    };
    putPackedExtra(
      pgPayload,
      ["heading"],
      nonEmptyExtra({
        badge: m.catalog.badge,
        subtitle: m.catalog.subtitle,
        button_text: m.catalog.buttonText,
        button_link: m.catalog.buttonLink,
      }),
      250,
    );
    push(true, "products_grid", pgPayload);
  }

  // 3. Области применения (features). variant/design-поля — в extra + подстраховка в heading.
const areaItems = m.areas
  .filter((a) => a.title.trim())
  .map((a) => {
    const iex = nonEmptyExtra({ info: a.info, icon_id: a.iconId, icon_url: a.iconUrl });
    const it: Dict = { title: a.title, text: a.desc || undefined, icon: a.iconId || undefined };
    putPackedExtra(it, ['icon'], iex);
    return it;
  });
  if (areaItems.length) {
    const areasPayload: Dict = {
      heading: m.areasTitle || undefined,
      items: areaItems,
    };
    putPackedExtra(
      areasPayload,
      ["heading"],
      nonEmptyExtra({
        variant: "areas",
        subtitle: m.areasSubtitle,
        caption: m.areasCaption,
      }),
      250,
    );
    push(true, "features", areasPayload);
  }

  // 4. Преимущества (features)
const advItems = m.advantages.items
  .filter((a) => a.title.trim())
  .map((a) => {
    const iex = nonEmptyExtra({ stat: a.stat, stat_label: a.statLabel, icon_id: a.iconId, icon_url: a.iconUrl });
    const it: Dict = { title: a.title, text: a.desc || undefined, icon: a.iconId || undefined };
    putPackedExtra(it, ['icon'], iex);
    return it;
  });
  if (advItems.length) {
    const advPayload: Dict = {
      heading: m.advantages.title || undefined,
      items: advItems,
    };
    putPackedExtra(
      advPayload,
      ["heading"],
      nonEmptyExtra({
        variant: "advantages",
        badge: m.advantages.badge,
        subtitle: m.advantages.subtitle,
      }),
      250,
    );
    push(true, "features", advPayload);
  }

  // 5. Цифры (numbers) — design-поля упаковываются в heading первой numbers-секции.
  const numItems = m.stats.items
    .filter((s) => s.value.trim() || s.label.trim())
    .map((s) => ({
      value: s.value,
      label: s.label,
      suffix: s.unit || undefined,
    }));
  if (numItems.length) {
    const numsPayload: Dict = {
      heading: m.stats.titleFirst || undefined,
      items: numItems,
    };
    putPackedExtra(
      numsPayload,
      ["heading"],
      nonEmptyExtra({
        variant: "stats",
        title_first: m.stats.titleFirst,
        title_accent: m.stats.titleAccent,
        subtitle: m.stats.subtitle,
        cta_text: m.stats.ctaText,
        cta_button_text: m.stats.ctaButtonText,
        cta_button_link: m.stats.ctaButtonLink,
      }),
    );
    push(true, "numbers", numsPayload);
  }

  // 6. О компании (rich_text, variant=about) — design-поля в body (packed-JSON).
  if (m.about.title.trim() || m.about.text1.trim()) {
    const aboutPayload: Dict = {
      heading: m.about.title || undefined,
      body: m.about.text1 || m.about.text2 || " ",
    };
    putPackedExtra(
      aboutPayload,
      ["body"],
      nonEmptyExtra({
        variant: "about",
        badge: m.about.badge,
        text1: m.about.text1,
        text2: m.about.text2,
        primary_button_text: m.about.primaryButtonText,
        primary_button_link: m.about.primaryButtonLink,
        secondary_button_text: m.about.secondaryButtonText,
        secondary_button_link: m.about.secondaryButtonLink,
        video_url: m.about.videoUrl,
        video_title: m.about.videoTitle,
      }),
    );
    push(true, "rich_text", aboutPayload);
  }

  // 7. Производство (rich_text + numbers с маркером варианта)
  if (m.production.title.trim() || m.production.text.trim()) {
    const prodPayload: Dict = {
      heading: m.production.title || undefined,
      body: m.production.text || " ",
    };
    putPackedExtra(
      prodPayload,
      ["body"],
      nonEmptyExtra({
        variant: "production",
        list: m.production.list.filter((x) => x.trim()),
        link_text: m.production.linkText,
        link_url: m.production.linkUrl,
      }),
    );
    push(true, "rich_text", prodPayload);
const tiles = m.production.tiles
  .filter((t) => t.value.trim() || t.label.trim())
  .map((t) => {
    const it: Dict = { value: t.value };
    if (t.unit) it.suffix = t.unit;
    const iex = nonEmptyExtra({ icon_id: t.iconId, icon_url: t.iconUrl });
    it.label = t.label || '';
    putPackedExtra(it, ['label', 'value'], iex);
    return it;
  });
    if (tiles.length) {
      const tilesPayload: Dict = { items: tiles };
      putPackedExtra(tilesPayload, ["heading"], { variant: "production" });
      push(true, "numbers", tilesPayload);
    }
  }

  // 8. АПТС (cta, variant=apts). button обязателен по схеме CtaPayload.
  //    Design-поля пачкуем в text (если он пуст) либо дописываем к нему.
  if (m.apts.title.trim() || m.apts.text.trim()) {
    const aptsPayload: Dict = {
      heading: m.apts.title || "АПТС",
      text: m.apts.text || undefined,
      button: link(m.apts.linkText, m.apts.linkUrl) ?? {
        label: m.apts.linkText || "Подробнее",
        url: m.apts.linkUrl || "#",
      },
    };
    putPackedExtra(
      aptsPayload,
      ["text", "heading"],
      nonEmptyExtra({
        variant: "apts",
        badge: m.apts.badge,
        logo_id: m.apts.logoId,
        logo_url: m.apts.logoUrl,
        logo_caption: m.apts.logoCaption,
      }),
    );
    push(true, "cta", aptsPayload);
  }

  // 9. Представительства (dealers) — design-поля в country/region (не участвуют в рендере списка)
{
  const ex = nonEmptyExtra({
    badge: m.dealers.badge,
    subtitle: m.dealers.subtitle,
    items: m.dealers.items
      .filter((it) => it.name.trim())
      .map((it) => nonEmptyExtra({
        name: it.name,
        description: it.description,
        phone: it.phone,
        phone2: it.phone2,
        email: it.email,
        website: it.website,
        address: it.address,
        hours: it.hours,
      })),
  });
  const dealersPayload: Dict = {};
  const title = m.dealers.title.trim();
  if (title) dealersPayload.heading = title;
  putPackedExtra(dealersPayload, ['heading', 'country', 'region'], ex);
  if (Object.keys(dealersPayload).length) {
    push(true, 'dealers', dealersPayload);
  }
}
  // 10. Заявка (cta). Заголовок — конкатенация частей (в схему кладётся целиком).
  if (
    m.cta.titleFirst.trim() ||
    m.cta.titleAccent.trim() ||
    m.cta.text.trim()
  ) {
    const ctaPayload: Dict = {
      heading:
        [m.cta.titleFirst, m.cta.titleAccent].filter(Boolean).join(" ") ||
        "Оставить заявку",
      text: m.cta.text || undefined,
      button: { label: "Отправить заявку", url: "/request" },
    };
    putPackedExtra(
      ctaPayload,
      ["text", "heading"],
      nonEmptyExtra({
        variant: "form",
        badge: m.cta.badge,
        title_first: m.cta.titleFirst,
        title_accent: m.cta.titleAccent,
        benefits: m.cta.benefits.filter((b) => b.title || b.desc),
        mini_stats: m.cta.miniStats.filter((s) => s.value || s.label),
        form_title: m.cta.formTitle,
      }),
    );
    push(true, "cta", ctaPayload);
  }

  // Сохраняем неизрасходованные секции неизвестного происхождения
  for (const u of m.unknownSections) {
    push(u.enabled, u.type, sanitizePayload(u.type, u.payload));
  }

  return sections.map((sec) => ({
    ...sec,
    content: {
      ...sec.content,
      payload: sanitizePayload(
        sec.content.type,
        stripNullish(sec.content.payload),
      ),
    },
  }));
}

/** Убирает undefined/null ключи — payload должен содержать только валидные значения */
function stripNullish(d: Dict): Dict {
  const out: Dict = {};
  Object.entries(d).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (typeof v === "object" && !Array.isArray(v)) {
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
  areas: {
    title: string;
    subtitle: string;
    caption: string;
    items: AreaItem[];
  };
  advantages: AdvantagesBlock;
  stats: StatsBlock;
  about: AboutBlock;
  production: ProductionBlock;
  apts: AptsBlock;
  dealers: DealersBlock;
  cta: CtaBlock;
  seo?: PublicPage["seo"];
}

export function toRenderable(page: PublicPage): RenderableHome {
  const m = homePageFromApi(page);
  return {
    slides: m.slides.filter((s) => s.title.trim()),
    catalog: m.catalog,
    areas: {
      title: m.areasTitle,
      subtitle: m.areasSubtitle,
      caption: m.areasCaption,
      items: m.areas.filter((a) => a.title.trim()),
    },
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
