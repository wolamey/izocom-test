// Глобальный контекст публичных данных с API.
// Все данные берутся только из Изоком Пласт API — моковых данных нет.

import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  apiCategories,
  apiDealers,
  apiNews,
  apiProducts,
  apiPublicAboutPipesArticles,
  apiPublicEnergyArticles,
  apiPublicPage,
  apiPublicProjects,
  apiSite,
} from '../lib/api';
import type { AdminPageListItem, PublicCategory, PublicDealer, PublicNewsItem, PublicProductListItem, SiteRead } from '../lib/api';

import { HOME_PAGE_SLUG, toRenderable } from '../lib/homePage';
import type { RenderableHome } from '../lib/homePage';
import { ABOUT_PAGE_SLUG, aboutPageFromApi } from '../lib/aboutPage';
import type { AboutPageModel } from '../lib/aboutPage';
import { ENERGY_PAGE_SLUG, energyPageFromApi } from '../lib/energyPage';
import type { EnergyPageModel } from '../lib/energyPage';
import { ABOUT_PIPES_PAGE_SLUG, aboutPipesPageFromApi } from '../lib/aboutPipesPage';
import type { AboutPipesPageModel } from '../lib/aboutPipesPage';
import { STANDARDS_PAGE_SLUG, standardsPageFromApi } from '../lib/standardsPage';
import type { StandardsPageModel } from '../lib/standardsPage';
import { PROJECTS_PAGE_SLUG, projectsPageFromApi } from '../lib/projectsPage';
import type { ProjectsPageModel } from '../lib/projectsPage';
import { SALES_PAGE_SLUG, salesPageFromApi } from '../lib/salesPage';
import type { SalesPageModel } from '../lib/salesPage';
import { SUPPLY_PAGE_SLUG, supplyPageFromApi } from '../lib/supplyPage';
import type { SupplyPageModel } from '../lib/supplyPage';
import { ACCOUNTING_PAGE_SLUG, accountingPageFromApi } from '../lib/accountingPage';
import type { AccountingPageModel } from '../lib/accountingPage';
import { REQUEST_PAGE_SLUG, requestPageFromApi } from '../lib/requestPage';
import type { RequestPageModel } from '../lib/requestPage';
import { DEALERS_PAGE_SLUG, dealersPageFromApi } from '../lib/dealersPage';
import type { DealersPageModel } from '../lib/dealersPage';
import { articleFromApi } from '../lib/article';
import { projectFromApi } from '../lib/project';

export interface EnergyArticleCard {
  id: string;
  slug: string;
  title: string;
  imageUrl: string;
  excerpt: string;
  publishedAt: string | null;
  relatedSlugs: string[];
}

export interface AboutPipesArticleCard {
  id: string;
  slug: string;
  title: string;
  imageUrl: string;
  excerpt: string;
  publishedAt: string | null;
  relatedSlugs: string[];
}

export interface ProjectCard {
  id: string;
  slug: string;
  title: string;
  imageUrl: string;
  category: string;
  date: string;
  publishedAt: string | null;
}

interface SiteDataContextValue {
  loading: boolean;
  error: string | null;
  site: SiteRead | null;
  home: RenderableHome | null;
  energy: EnergyPageModel | null;
  about: AboutPageModel | null;
  aboutPipes: AboutPipesPageModel | null;
  standards: StandardsPageModel | null;
  projectsPage: ProjectsPageModel | null;
  sales: SalesPageModel | null;
  supply: SupplyPageModel | null;
  accounting: AccountingPageModel | null;
  request: RequestPageModel | null;
  dealersPage: DealersPageModel | null;
  categories: PublicCategory[];
  dealers: PublicDealer[];
  news: PublicNewsItem[];
  energyArticles: EnergyArticleCard[];
  aboutPipesArticles: AboutPipesArticleCard[];
  projects: ProjectCard[];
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
  const [aboutPipes, setAboutPipes] = useState<AboutPipesPageModel | null>(null);
  const [standards, setStandards] = useState<StandardsPageModel | null>(null);
  const [projectsPage, setProjectsPage] = useState<ProjectsPageModel | null>(null);
  const [sales, setSales] = useState<SalesPageModel | null>(null);
  const [supply, setSupply] = useState<SupplyPageModel | null>(null);
  const [accounting, setAccounting] = useState<AccountingPageModel | null>(null);
  const [request, setRequest] = useState<RequestPageModel | null>(null);
  const [dealersPage, setDealersPage] = useState<DealersPageModel | null>(null);
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [dealers, setDealers] = useState<PublicDealer[]>([]);
  const [news, setNews] = useState<PublicNewsItem[]>([]);
  const [products, setProducts] = useState<PublicProductListItem[]>([]);
  const [tick, setTick] = useState(0);
  const [energy, setEnergy] = useState<EnergyPageModel | null>(null);
  const [energyArticles, setEnergyArticles] = useState<EnergyArticleCard[]>([]);
  const [aboutPipesArticles, setAboutPipesArticles] = useState<AboutPipesArticleCard[]>([]);
  const [projects, setProjects] = useState<ProjectCard[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);

      const results = await Promise.allSettled([
        apiSite(),
        apiPublicPage(HOME_PAGE_SLUG),
        apiPublicPage(ABOUT_PAGE_SLUG),
        apiPublicPage(ENERGY_PAGE_SLUG),
        apiPublicPage(ABOUT_PIPES_PAGE_SLUG),
        apiPublicPage(STANDARDS_PAGE_SLUG),
        apiPublicPage(PROJECTS_PAGE_SLUG),
        apiPublicPage(SALES_PAGE_SLUG),
        apiPublicPage(SUPPLY_PAGE_SLUG),
        apiPublicPage(ACCOUNTING_PAGE_SLUG),
        apiPublicPage(REQUEST_PAGE_SLUG),
        apiPublicPage(DEALERS_PAGE_SLUG),
        apiCategories(),
        apiDealers(),
        apiNews({ page: 1, limit: 10 }),
        apiProducts({ page: 1, limit: 8 }),
        apiPublicEnergyArticles(),
        apiPublicAboutPipesArticles(),
        apiPublicProjects(),
      ]);

      if (cancelled) return;

      const [
        rSite, rHome, rAbout, rEnergy, rAboutPipes, rStandards, rProjectsPage, rSales, rSupply, rAccounting, rRequest, rDealersPage,
        rCats, rDealers, rNews, rProducts,
        rEnergyArticles, rAboutPipesArticles, rProjects,
      ] = results;

      if (rSite.status === 'fulfilled') setSite(rSite.value);
      if (rHome.status === 'fulfilled') setHome(toRenderable(rHome.value));
      if (rAbout.status === 'fulfilled') setAbout(aboutPageFromApi(rAbout.value));
      if (rEnergy.status === 'fulfilled') setEnergy(energyPageFromApi(rEnergy.value));
      if (rAboutPipes.status === 'fulfilled') setAboutPipes(aboutPipesPageFromApi(rAboutPipes.value));
      if (rStandards.status === 'fulfilled') setStandards(standardsPageFromApi(rStandards.value));
      if (rProjectsPage.status === 'fulfilled') setProjectsPage(projectsPageFromApi(rProjectsPage.value));
      if (rSales.status === 'fulfilled') setSales(salesPageFromApi(rSales.value));
      if (rSupply.status === 'fulfilled') setSupply(supplyPageFromApi(rSupply.value));
      if (rAccounting.status === 'fulfilled') setAccounting(accountingPageFromApi(rAccounting.value));
      if (rRequest.status === 'fulfilled') setRequest(requestPageFromApi(rRequest.value));
      if (rDealersPage.status === 'fulfilled') setDealersPage(dealersPageFromApi(rDealersPage.value));
      if (rCats.status === 'fulfilled') setCategories(rCats.value);
      if (rDealers.status === 'fulfilled') setDealers(rDealers.value);
      if (rNews.status === 'fulfilled') setNews(rNews.value.data);
      if (rProducts.status === 'fulfilled') setProducts(rProducts.value.data);

      // Догрузка деталей статей энергоэффективности
      if (rEnergyArticles.status === 'fulfilled') {
        const base = rEnergyArticles.value;
        const details = await Promise.allSettled(base.map((p) => apiPublicPage(p.slug)));
        const cards: EnergyArticleCard[] = base.map((p, idx) => {
          const d = details[idx];
          let imageUrl = '';
          let excerpt = '';
          let relatedSlugs: string[] = [];
          if (d.status === 'fulfilled') {
            const model = articleFromApi(d.value);
            imageUrl = model.imageUrl;
            excerpt = model.excerpt;
            relatedSlugs = model.relatedSlugs;
          }
          return {
            id: p.id,
            slug: p.slug,
            title: p.title,
            imageUrl,
            excerpt,
            publishedAt: p.published_at ?? null,
            relatedSlugs,
          };
        });
        setEnergyArticles(cards);
      }

      // Догрузка деталей статей «Всё о трубах»
      if (rAboutPipesArticles.status === 'fulfilled') {
        const base = rAboutPipesArticles.value;
        const details = await Promise.allSettled(base.map((p) => apiPublicPage(p.slug)));
        const cards: AboutPipesArticleCard[] = base.map((p, idx) => {
          const d = details[idx];
          let imageUrl = '';
          let excerpt = '';
          let relatedSlugs: string[] = [];
          if (d.status === 'fulfilled') {
            const model = articleFromApi(d.value);
            imageUrl = model.imageUrl;
            excerpt = model.excerpt;
            relatedSlugs = model.relatedSlugs;
          }
          return {
            id: p.id,
            slug: p.slug,
            title: p.title,
            imageUrl,
            excerpt,
            publishedAt: p.published_at ?? null,
            relatedSlugs,
          };
        });
        setAboutPipesArticles(cards);
      }

      // Догрузка деталей объектов
      if (rProjects.status === 'fulfilled') {
        const base = rProjects.value;
        const details = await Promise.allSettled(base.map((p) => apiPublicPage(p.slug)));
        const cards: ProjectCard[] = base.map((p, idx) => {
          const d = details[idx];
          let imageUrl = '';
          let category = '';
          let date = '';
          if (d.status === 'fulfilled') {
            const model = projectFromApi(d.value);
            imageUrl = model.imageUrl;
            category = model.category;
            date = model.date;
          }
          return {
            id: p.id,
            slug: p.slug,
            title: p.title,
            imageUrl,
            category,
            date,
            publishedAt: p.published_at ?? null,
          };
        });
        setProjects(cards);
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
    return () => { cancelled = true; };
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
        aboutPipes,
        standards,
        projectsPage,
        sales,
        supply,
        accounting,
        request,
        dealersPage,
        categories,
        dealers,
        news,
        energyArticles, 
        aboutPipesArticles,
        projects,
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