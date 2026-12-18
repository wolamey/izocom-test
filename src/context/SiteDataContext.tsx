// Глобальный контекст публичных данных с API.
// Все данные берутся только из Изоком Пласт API — моковых данных нет.
// Если бэкенд недоступен или данных ещё нет — показываем пустые состояния.

import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  apiCategories,
  apiDealers,
  apiNews,
  apiProducts,
  apiPublicEnergyArticles,
  apiPublicPage,
  apiSite,
} from '../lib/api';
import type { AdminPageListItem, PublicCategory, PublicDealer, PublicNewsItem, PublicProductListItem, SiteRead } from '../lib/api';

import { HOME_PAGE_SLUG, toRenderable } from '../lib/homePage';
import type { RenderableHome } from '../lib/homePage';
import { ABOUT_PAGE_SLUG, aboutPageFromApi } from '../lib/aboutPage';
import type { AboutPageModel } from '../lib/aboutPage';
import { ENERGY_PAGE_SLUG, energyPageFromApi, EnergyPageModel } from '../lib/energyPage';
import { energyArticleFromApi } from '../lib/energyArticle';

interface SiteDataContextValue {
  loading: boolean;
  error: string | null;
  site: SiteRead | null;
  home: RenderableHome | null;
  energy: EnergyPageModel | null;

  /** Модель страницы «О компании» (null — не опубликована/не создана) */
  about: AboutPageModel | null;
  categories: PublicCategory[];
  dealers: PublicDealer[];
  news: PublicNewsItem[];
  energyArticles: AdminPageListItem[];
  /** Товары каталога (для карточек «Что производим» на главной) */
  products: PublicProductListItem[];
  reload: () => void;
}
export interface EnergyArticleCard {
  id: string;
  slug: string;
  title: string;
  imageUrl: string;
  excerpt: string;
  publishedAt: string | null;
}
const SiteDataContext = createContext<SiteDataContextValue | null>(null);

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [site, setSite] = useState<SiteRead | null>(null);
  const [home, setHome] = useState<RenderableHome | null>(null);
  const [about, setAbout] = useState<AboutPageModel | null>(null);
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [dealers, setDealers] = useState<PublicDealer[]>([]);
  const [news, setNews] = useState<PublicNewsItem[]>([]);
  const [products, setProducts] = useState<PublicProductListItem[]>([]);
  const [tick, setTick] = useState(0);
const [energy, setEnergy] = useState<EnergyPageModel | null>(null);
const [energyArticles, setEnergyArticles] = useState<EnergyArticleCard[]>([]);  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);

      // Каждый источник грузим независимо: падение одного не должно
      // обнулять остальные блоки страницы.
const results = await Promise.allSettled([
  apiSite(),
  apiPublicPage(HOME_PAGE_SLUG),
  apiPublicPage(ABOUT_PAGE_SLUG),
  apiPublicPage(ENERGY_PAGE_SLUG),
  apiCategories(),
  apiDealers(),
  apiNews({ page: 1, limit: 10 }),
  apiProducts({ page: 1, limit: 8 }),
  apiPublicEnergyArticles(),
]);

      if (cancelled) return;

const [rSite, rHome, rAbout, rEnergy, rCats, rDealers, rNews, rProducts, rEnergyArticles] = results;
if (rEnergy.status === 'fulfilled') setEnergy(energyPageFromApi(rEnergy.value));

      if (rSite.status === 'fulfilled') setSite(rSite.value);
      if (rHome.status === 'fulfilled') setHome(toRenderable(rHome.value));
      if (rAbout.status === 'fulfilled') setAbout(aboutPageFromApi(rAbout.value));
      if (rCats.status === 'fulfilled') setCategories(rCats.value);
      if (rDealers.status === 'fulfilled') setDealers(rDealers.value);
      if (rNews.status === 'fulfilled') setNews(rNews.value.data);
      if (rProducts.status === 'fulfilled') setProducts(rProducts.value.data);
if (rEnergyArticles.status === 'fulfilled') {
  const base = rEnergyArticles.value;
  const details = await Promise.allSettled(base.map((p) => apiPublicPage(p.slug)));
  const cards: EnergyArticleCard[] = base.map((p, idx) => {
    const d = details[idx];
    let imageUrl = '';
    let excerpt = '';
    if (d.status === 'fulfilled') {
      const model = energyArticleFromApi(d.value);
      imageUrl = model.imageUrl;
      excerpt = model.excerpt;
    }
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      imageUrl,
      excerpt,
      publishedAt: p.published_at ?? null,
    };
  });
  setEnergyArticles(cards);
}
      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length === results.length && failed.length > 0) {
        const e = (failed[0] as PromiseRejectedResult).reason;
        setError(e instanceof Error ? e.message : 'Не удалось загрузить данные с сервера');
      } else if (failed.length > 0) {
        const e = (failed[0] as PromiseRejectedResult).reason;
        setError(e instanceof Error ? e.message : 'Часть данных не удалось загрузить');
      }

      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [tick]);

  return (
    <SiteDataContext.Provider
      value={{
        loading,
        error,
        site,
        home,
        energy,
        about,
        categories,
        dealers,
        news,
          energyArticles,
        products,
        reload: () => setTick((t) => t + 1),
      }}
    >
      {children}
    </SiteDataContext.Provider>
  );
}

export function useSiteData(): SiteDataContextValue {
  const ctx = useContext(SiteDataContext);
  if (!ctx) throw new Error('useSiteData должен вызываться внутри <SiteDataProvider>');
  return ctx;
}