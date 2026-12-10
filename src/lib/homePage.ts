// Модель главной страницы поверх конструктора страниц API («Изоком Пласт API»).
//
// Бэкенд отдаёт страницу как набор секций: { type, sort_order, enabled, payload }.
// Поддерживаемые API типы секций (см. openapi.json → SectionWrite):
//   hero, rich_text, features, numbers, products_grid, documents, gallery,
//   dealers, news_feed, cta, contacts, faq
//
// Главная страница собирается из этих типов; специфичные для дизайна поля
// (плашки-бейджи, подписи, варианты иконок, «акцентная часть» заголовка)
// складываются в payload.extra — бэкенд принимает произвольный payload,
// поэтому такие поля survive round-trip без потери.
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

// ---------- Утилиты чтения payload ----------

type Dict = Record<string, unknown>;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const extraOf = (payload: Dict): Dict => (payload.extra && typeof payload.extra === 'object' ? (payload.extra as Dict) : {});
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => String(x ?? '')) : []);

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

  for (const sec of sections) {
    const p = (sec.payload ?? {}) as Dict;
    const ex = extraOf(p);
    switch (sec.type) {
      case 'hero': {
        // Каждая секция hero — один слайд слайдера
        m.slides[heroCount] = {
          ...emptyHeroSlide(),
          badge: str(ex.badge),
          title: str(p.title),
          subtitle: str(ex.subtitle),
          description: str(p.text),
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
        m.catalog = {
          badge: str(ex.badge),
          title: str(p.heading ?? ex.title),
          subtitle: str(ex.subtitle),
          buttonText: str(ex.button_text),
          buttonLink: str(ex.button_link) || '/products',
        };
        break;
      }
      case 'features': {
        if (ex.variant === 'areas') {
          m.areasTitle = str(p.heading);
          m.areasSubtitle = str(ex.subtitle);
          m.areasCaption = str(ex.caption);
          m.areas = ((p.items as Dict[]) ?? []).map((it) => ({
            title: str(it.title),
            desc: str(it.text),
            info: str(extraOf(it).info ?? it.info),
            icon: str(it.icon),
          }));
          if (!m.areas.length) m.areas = [emptyArea()];
        } else {
          m.advantages = {
            badge: str(ex.badge),
            title: str(p.heading ?? ex.title),
            subtitle: str(ex.subtitle),
            items: ((p.items as Dict[]) ?? []).map((it) => ({
              title: str(it.title),
              desc: str(it.text),
              stat: str(extraOf(it).stat ?? it.stat),
              statLabel: str(extraOf(it).stat_label ?? it.statLabel),
              icon: str(it.icon),
            })),
          };
          if (!m.advantages.items.length) m.advantages.items = [emptyAdvItem()];
        }
        break;
      }
      case 'numbers': {
        if (ex.variant === 'production') {
          m.production.tiles = ((p.items as Dict[]) ?? []).map((it) => ({
            value: str(it.value),
            unit: str(it.suffix),
            label: str(it.label),
          }));
        } else {
          m.stats = {
            titleFirst: str(ex.title_first ?? p.heading),
            titleAccent: str(ex.title_accent),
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
        if (ex.variant === 'about') {
          m.about = {
            ...m.about,
            badge: str(ex.badge),
            title: str(p.heading),
            text1: str(ex.text1 ?? p.body),
            text2: str(ex.text2),
            primaryButtonText: str(ex.primary_button_text),
            primaryButtonLink: str(ex.primary_button_link) || '/about',
            secondaryButtonText: str(ex.secondary_button_text),
            secondaryButtonLink: str(ex.secondary_button_link) || '/contacts',
            videoUrl: str(ex.video_url),
            videoTitle: str(ex.video_title),
          };
        } else if (ex.variant === 'production') {
          m.production = {
            ...m.production,
            title: str(p.heading),
            text: str(p.body),
            list: strList(ex.list),
            linkText: str(ex.link_text),
            linkUrl: str(ex.link_url) || '/about',
          };
          if (!m.production.list.length) m.production.list = [''];
        } else {
          m.unknownSections.push({ type: sec.type, sort_order: sec.sort_order, payload: p, enabled: true });
        }
        break;
      }
      case 'cta': {
        if (ex.variant === 'apts') {
          m.apts = {
            badge: str(ex.badge),
            title: str(p.heading),
            text: str(p.text),
            linkText: str((p.button as Dict)?.label),
            linkUrl: str((p.button as Dict)?.url),
            logoId: str(ex.logo_id),
            logoUrl: str(ex.logo_url),
            logoCaption: str(ex.logo_caption),
          };
        } else {
          m.cta = {
            badge: str(ex.badge),
            titleFirst: str(ex.title_first ?? p.heading),
            titleAccent: str(ex.title_accent),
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
        m.dealers = { badge: str(ex.badge), title: str(p.heading), subtitle: str(ex.subtitle) };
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

  // 1. Hero — по секции на слайд
  for (const s of m.slides) {
    if (!s.title.trim()) continue;
    push(true, 'hero', {
      title: s.title,
      eyebrow: s.badge || s.subtitle || undefined,
      text: s.text_placeholder_unused !== undefined ? undefined : s.description || undefined,
      image_id: s.imageId || undefined,
      primary_cta: link(s.primaryButtonText, s.primaryButtonLink),
      secondary_cta: link(s.secondaryButtonText, s.secondaryButtonLink),
      extra: nonEmptyExtra({
        badge: s.badge,
        subtitle: s.subtitle,
        image_url: s.imageUrl,
        stats: s.stats.filter((st) => st.value || st.label),
      }),
    } as Dict);
  }

  // 2. Каталог (products_grid) — карточки берутся из каталога API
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

  // 3. Области применения (features, variant=areas)
  const areaItems = m.areas
    .filter((a) => a.title.trim())
    .map((a) => ({ title: a.title, text: a.desc || undefined, icon: a.icon || undefined, extra: nonEmptyExtra({ info: a.info }) }));
  if (areaItems.length) {
    push(true, 'features', {
      heading: m.areasTitle || undefined,
      items: areaItems,
      extra: nonEmptyExtra({ variant: 'areas', subtitle: m.areasSubtitle, caption: m.areasCaption }),
    });
  }

  // 4. Преимущества (features)
  const advItems = m.advantages.items
    .filter((a) => a.title.trim())
    .map((a) => ({
      title: a.title,
      text: a.desc || undefined,
      icon: a.icon || undefined,
      extra: nonEmptyExtra({ stat: a.stat, stat_label: a.statLabel }),
    }));
  if (advItems.length) {
    push(true, 'features', {
      heading: m.advantages.title || undefined,
      items: advItems,
      extra: nonEmptyExtra({ badge: m.advantages.badge, subtitle: m.advantages.subtitle }),
    });
  }

  // 5. Цифры (numbers)
  const numItems = m.stats.items
    .filter((s) => s.value.trim() || s.label.trim())
    .map((s) => ({ value: s.value, label: s.label, suffix: s.unit || undefined }));
  if (numItems.length) {
    push(true, 'numbers', {
      items: numItems,
      extra: nonEmptyExtra({
        title_first: m.stats.titleFirst,
        title_accent: m.stats.titleAccent,
        subtitle: m.stats.subtitle,
        cta_text: m.stats.ctaText,
        cta_button_text: m.stats.ctaButtonText,
        cta_button_link: m.stats.ctaButtonLink,
      }),
    });
  }

  // 6. О компании (rich_text, variant=about)
  if (m.about.title.trim() || m.about.text1.trim()) {
    push(true, 'rich_text', {
      heading: m.about.title || undefined,
      body: m.about.text1 || m.about.text2 || ' ',
      extra: nonEmptyExtra({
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
      }),
    });
  }

  // 7. Производство (rich_text variant=production + numbers variant=production)
  if (m.production.title.trim() || m.production.text.trim()) {
    push(true, 'rich_text', {
      heading: m.production.title || undefined,
      body: m.production.text || ' ',
      extra: nonEmptyExtra({
        variant: 'production',
        list: m.production.list.filter((x) => x.trim()),
        link_text: m.production.linkText,
        link_url: m.production.linkUrl,
      }),
    });
    const tiles = m.production.tiles
      .filter((t) => t.value.trim() || t.label.trim())
      .map((t) => ({ value: t.value, label: t.label, suffix: t.unit || undefined }));
    if (tiles.length) {
      push(true, 'numbers', { items: tiles, extra: { variant: 'production' } });
    }
  }

  // 8. АПТС (cta, variant=apts)
  if (m.apts.title.trim() || m.apts.text.trim()) {
    push(true, 'cta', {
      heading: m.apts.title || ' ',
      text: m.apts.text || undefined,
      button: link(m.apts.linkText, m.apts.linkUrl) ?? { label: m.apts.linkText || 'Подробнее', url: m.apts.linkUrl || '#' },
      extra: nonEmptyExtra({
        variant: 'apts',
        badge: m.apts.badge,
        logo_id: m.apts.logoId,
        logo_url: m.apts.logoUrl,
        logo_caption: m.apts.logoCaption,
      }),
    });
  }

  // 9. Представительства (dealers)
  push(true, 'dealers', {
    heading: m.dealers.title || undefined,
    extra: nonEmptyExtra({ badge: m.dealers.badge, subtitle: m.dealers.subtitle }),
  });

  // 10. Заявка (cta)
  if (m.cta.titleFirst.trim() || m.cta.titleAccent.trim() || m.cta.text.trim()) {
    push(true, 'cta', {
      heading: [m.cta.titleFirst, m.cta.titleAccent].filter(Boolean).join(' ') || ' ',
      text: m.cta.text || undefined,
      button: { label: 'Отправить заявку', url: '/request' },
      extra: nonEmptyExtra({
        badge: m.cta.badge,
        title_first: m.cta.titleFirst,
        title_accent: m.cta.titleAccent,
        benefits: m.cta.benefits.filter((b) => b.title || b.desc),
        mini_stats: m.cta.miniStats.filter((s) => s.value || s.label),
        form_title: m.cta.formTitle,
      }),
    });
  }

  // Сохраняем неизрасходованные секции неизвестного происхождения
  for (const u of m.unknownSections) {
    push(u.enabled, u.type, u.payload);
  }

  return sections.map((s, i) => ({ ...s, content: { ...s.content, payload: s.content.payload } }));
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
