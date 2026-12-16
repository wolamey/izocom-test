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
  apiPublicPage,
  apiSite,
} from '../lib/api';
import type { PublicCategory, PublicDealer, PublicNewsItem, PublicProductListItem, SiteRead } from '../lib/api';

import { HOME_PAGE_SLUG, toRenderable } from '../lib/homePage';
import type { RenderableHome } from '../lib/homePage';
import { ABOUT_PAGE_SLUG, aboutPageFromApi } from '../lib/aboutPage';
import type { AboutPageModel } from '../lib/aboutPage';

interface SiteDataContextValue {
  loading: boolean;
  error: string | null;
  site: SiteRead | null;
  home: RenderableHome | null;
  /** Модель страницы «О компании» (null — не опубликована/не создана) */
  about: AboutPageModel | null;
  categories: PublicCategory[];
  dealers: PublicDealer[];
  news: PublicNewsItem[];
  /** Товары каталога (для карточек «Что производим» на главной) */
  products: PublicProductListItem[];
  reload: () => void;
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

  useEffect(() => {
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
        apiCategories(),
        apiDealers(),
        apiNews({ page: 1, limit: 10 }),
        apiProducts({ page: 1, limit: 8 }),
      ]);

      if (cancelled) return;

      const [rSite, rHome, rAbout, rCats, rDealers, rNews, rProducts] = results;
      if (rSite.status === 'fulfilled') setSite(rSite.value);
      if (rHome.status === 'fulfilled') setHome(toRenderable(rHome.value));
      if (rAbout.status === 'fulfilled') setAbout(aboutPageFromApi(rAbout.value));
      if (rCats.status === 'fulfilled') setCategories(rCats.value);
      if (rDealers.status === 'fulfilled') setDealers(rDealers.value);
      if (rNews.status === 'fulfilled') setNews(rNews.value.data);
      if (rProducts.status === 'fulfilled') setProducts(rProducts.value.data);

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
        about,
        categories,
        dealers,
        news,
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