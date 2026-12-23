import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Calendar, Eye, Newspaper } from 'lucide-react';
import { apiPublicPage, apiRequest, resolveApiUrl, ApiError } from '../lib/api';
import { NEWS_PAGE_SLUG, newsPageFromApi } from '../lib/newsPage';
import type { NewsPageModel } from '../lib/newsPage';
import { parseNewsBody } from '../lib/newsAdmin';

interface NewsCard {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string;
  date: string;
  views: string;
  category: string;
}

function mapCard(raw: any): NewsCard {
  const env = parseNewsBody(raw?.body ?? '');
  return {
    id: raw.id,
    slug: raw.slug,
    title: raw.title,
    excerpt: raw.excerpt ?? '',
    coverUrl: raw.cover?.url ?? '',
    date: env.date || (raw.published_at ? new Date(raw.published_at).toLocaleDateString('ru-RU') : ''),
    views: env.views,
    category: env.category,
  };
}

export default function NewsPage() {
  const [page, setPage] = useState<NewsPageModel | null>(null);
  const [cards, setCards] = useState<NewsCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [visibleCount, setVisibleCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true); setError('');
    (async () => {
      try {
        // 1. Страница news (hero + articlesPerPage)
        const pageRes = await apiPublicPage(NEWS_PAGE_SLUG);
        if (!alive) return;
        const model = newsPageFromApi(pageRes);
        setPage(model);

        // 2. Список новостей (публичный)
        const listRes = await apiRequest<{ data: any[] }>('/api/v1/public/news?page=1&limit=100');
        if (!alive) return;
        const base = listRes.data ?? [];
        // 3. Для каждой новости — body (views/category/date) — параллельно
        const details = await Promise.allSettled(base.map((n) => apiRequest<{ data: any }>(`/api/v1/public/news/${encodeURIComponent(n.slug)}`)));
        if (!alive) return;
        const mapped: NewsCard[] = base.map((n, idx) => {
          const d = details[idx];
          if (d.status === 'fulfilled') return mapCard(d.value.data);
          return {
            id: n.id,
            slug: n.slug,
            title: n.title,
            excerpt: n.excerpt ?? '',
            coverUrl: n.cover?.url ?? '',
            date: n.published_at ? new Date(n.published_at).toLocaleDateString('ru-RU') : '',
            views: '',
            category: '',
          };
        });
        setCards(mapped);
      } catch (e) {
        if (!alive) return;
        setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Не удалось загрузить новости');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const limit = useMemo(() => {
    const n = Number(page?.articlesPerPage ?? '');
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [page?.articlesPerPage]);

  const effectiveLimit = visibleCount ?? (limit || cards.length);
  const visible = cards.slice(0, effectiveLimit);
  const hasMore = effectiveLimit < cards.length;

  if (loading) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex items-center justify-center text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex flex-col items-center justify-center gap-4 text-center px-4">
        <p className="text-red-400 text-sm">{error}</p>
      </div>
    );
  }
  if (!page) return null;

  const hasHero =
    page.heroBadge.trim() || page.heroTitleFirst.trim() || page.heroTitleAccent.trim() || page.heroText.trim();

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="bg-gray-900 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-brand-400 transition-colors">Главная</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Новости</span>
          </nav>
        </div>
      </div>

      {/* Hero */}
      {hasHero && (
        <section className="relative bg-gray-900 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              {page.heroBadge.trim() && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
                  <Newspaper size={14} />
                  {page.heroBadge}
                </div>
              )}
              {(page.heroTitleFirst.trim() || page.heroTitleAccent.trim()) && (
                <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
                  {page.heroTitleFirst}{' '}
                  {page.heroTitleAccent && <span className="text-brand-500">{page.heroTitleAccent}</span>}
                </h1>
              )}
              {page.heroText.trim() && (
                <p className="text-gray-300 mb-4 leading-relaxed text-lg whitespace-pre-line">{page.heroText}</p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* News Grid */}
      <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((article) => (
              <Link
                key={article.id}
                to={`/news/${article.slug}`}
                className="group bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-brand-500/30 transition-all duration-300"
              >
                <div className="aspect-video bg-gray-900 overflow-hidden">
                  {article.coverUrl ? (
                    <img
                      src={resolveApiUrl(article.coverUrl)}
                      alt={article.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-600 text-sm">Нет изображения</div>
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                    {article.date && (
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        {article.date}
                      </span>
                    )}
                    {article.views && (
                      <span className="flex items-center gap-1">
                        <Eye size={12} />
                        {article.views}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-white group-hover:text-brand-400 transition-colors mb-3 line-clamp-2">
                    {article.title}
                  </h3>
                  {article.excerpt && (
                    <p className="text-sm text-gray-400 line-clamp-3 mb-4">{article.excerpt}</p>
                  )}
                  <div className="flex items-center gap-2 text-sm text-brand-400 font-medium group-hover:gap-3 transition-all">
                    Читать далее
                    <ChevronRight size={16} />
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {hasMore && (
            <div className="mt-8 text-center">
              <button
                onClick={() => setVisibleCount(effectiveLimit + (limit || cards.length))}
                className="px-8 py-3 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-lg transition-colors"
              >
                Показать ещё
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}