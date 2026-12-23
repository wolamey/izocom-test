// Модель страницы «Новости» (news).
// Секции:
//   hero        — title/eyebrow/text + packed-JSON accent
//   features    — «Сетка новостей» (variant=news-grid): articles_per_page (сколько показывать до кнопки «Показать ещё»)
//
// Дизайн-поля упаковываются в packed-JSON в конец штатных строковых полей
// (heading/text/body/icon/eyebrow) с маркером "\n\n@@".

import type { AdminPageRead, PublicPage, PublicPageSection, SectionWrite } from './api';

export const NEWS_PAGE_SLUG = 'news';

export interface NewsPageModel {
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

  /** Сколько новостей показывать до кнопки «Показать ещё» */
  articlesPerPage: string;

  unknownSections: { type: string; sort_order: number; payload: Record<string, unknown>; enabled: boolean }[];
}

export function emptyNewsPage(): NewsPageModel {
  return {
    pageId: null,
    slug: NEWS_PAGE_SLUG,
    title: 'Новости',
    status: 'missing',
    version: 0,
    publishedAt: null,
    heroBadge: '',
    heroTitleFirst: '',
    heroTitleAccent: '',
    heroText: '',
    articlesPerPage: '',
    unknownSections: [],
  };
}

// ---------- packed-JSON (упрощённо) ----------
type Dict = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const PACK_SEP = '\n\n@@';
const PACK_PREFIX = '{"__p":1,';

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
const clean = (v: unknown): string => {
  if (typeof v !== 'string') return '';
  const idx = v.indexOf(PACK_SEP + PACK_PREFIX);
  return idx === -1 ? v : v.slice(0, idx).replace(/\n+$/, '');
};
const stripAccent = (full: string, accent: string) => {
  if (!accent) return full;
  const f = full.trim(); const a = accent.trim();
  return a && f.endsWith(a) ? f.slice(0, f.length - a.length).trim() : f;
};
function putPackedExtra(payload: Dict, fields: string[], ex: Dict): void {
  if (!Object.keys(ex).length || !fields.length) return;
  const packed = PACK_SEP + PACK_PREFIX + JSON.stringify(ex).slice(1, -1) + '}';
  const field = fields.find((f) => typeof payload[f] === 'string' && (payload[f] as string).trim()) ?? fields[0];
  const base = typeof payload[field] === 'string' ? (payload[field] as string) : '';
  payload[field] = base + packed;
}

export function newsPageFromApi(page: PublicPage | AdminPageRead): NewsPageModel {
  const m = emptyNewsPage();
  m.pageId = page.id; m.slug = page.slug; m.title = page.title;
  m.version = (page as AdminPageRead).version ?? 0;
  m.status = ((page as AdminPageRead).status ?? 'published') as NewsPageModel['status'];
  m.publishedAt = page.published_at ?? null;

  const sections: PublicPageSection[] = [...(page.sections ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  for (const sec of sections) {
    const p = (sec.payload ?? {}) as Dict;
    if (sec.type === 'hero') {
      const ex = parsePackedInString(p.text) ?? parsePackedInString(p.eyebrow) ?? {};
      const fullTitle = clean(p.title);
      const accent = str((ex as Dict).accent);
      m.heroBadge = clean(p.eyebrow);
      m.heroTitleFirst = stripAccent(fullTitle, accent);
      m.heroTitleAccent = accent;
      m.heroText = clean(p.text);
    } else if (sec.type === 'features') {
      const ex = parsePackedInString(p.heading) ?? {};
      if ((ex as Dict).variant === 'news-grid') {
        m.articlesPerPage = str((ex as Dict).articles_per_page);
      } else {
        m.unknownSections.push({ type: sec.type, sort_order: sec.sort_order, payload: p, enabled: (sec as { enabled?: boolean }).enabled ?? true });
      }
    } else {
      m.unknownSections.push({ type: sec.type, sort_order: sec.sort_order, payload: p, enabled: (sec as { enabled?: boolean }).enabled ?? true });
    }
  }
  return m;
}

export function newsPageToSections(m: NewsPageModel): SectionWrite[] {
  const sections: SectionWrite[] = [];

  // 1. HERO
  {
    const heroPayload: Dict = {
      title: m.heroTitleFirst.trim() || m.title,
      eyebrow: m.heroBadge || undefined,
      text: m.heroText || undefined,
    };
    putPackedExtra(heroPayload, ['text', 'eyebrow'], { accent: m.heroTitleAccent });
    sections.push({ enabled: true, content: { type: 'hero', payload: heroPayload } });
  }

  // 2. СЕТКА НОВОСТЕЙ (features, variant=news-grid)
  if (m.articlesPerPage.trim()) {
    const payload: Dict = {
      heading: '-',
      items: [{ title: '-', text: '-' }],
    };
    putPackedExtra(payload, ['heading'], { variant: 'news-grid', articles_per_page: m.articlesPerPage });
    sections.push({ enabled: true, content: { type: 'features', payload } });
  }

  for (const u of m.unknownSections) {
    sections.push({ enabled: u.enabled, content: { type: u.type, payload: u.payload } });
  }

  return sections;
}