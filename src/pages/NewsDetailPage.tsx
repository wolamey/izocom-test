import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, Calendar, Eye, ArrowLeft, ArrowRight, Tag } from 'lucide-react';
import { apiRequest, resolveApiUrl, ApiError } from '../lib/api';
import { parseNewsBody } from '../lib/newsAdmin';
import type { NewsBlock } from '../lib/newsAdmin';

interface PublicNewsDetail {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string;
  category: string;
  tags: string[];
  views: string;
  author: string;
  date: string;
  blocks: NewsBlock[];
  relatedIds: string[];
}

interface PublicNewsListItem {
  id: string;
  slug: string;
  title: string;
  coverUrl: string;
  publishedAt: string | null;
}

function mapDetail(raw: any): PublicNewsDetail {
  const env = parseNewsBody(raw?.body ?? '');
  return {
    id: raw.id,
    slug: raw.slug,
    title: raw.title,
    excerpt: raw.excerpt ?? '',
    coverUrl: raw.cover?.url ?? '',
    category: env.category,
    tags: env.tags.filter((t) => t.trim()),
    views: env.views,
    author: env.author,
    date: env.date,
    blocks: env.blocks,
    relatedIds: env.relatedIds,
  };
}

function BlockRenderer({ block }: { block: NewsBlock }) {
  switch (block.type) {
    case 'heading':
      return block.level === 3
        ? <h3 className="text-xl font-bold text-white mt-8 mb-3">{block.text}</h3>
        : <h2 className="text-2xl lg:text-3xl font-bold text-white mt-10 mb-4">{block.text}</h2>;
    case 'image':
      return block.imageUrl ? (
        <figure className="my-8">
          <img src={resolveApiUrl(block.imageUrl)} alt={block.alt || ''} className="w-full rounded-2xl border border-white/10" loading="lazy" />
          {block.caption.trim() && <figcaption className="text-sm text-gray-500 text-center mt-2">{block.caption}</figcaption>}
        </figure>
      ) : null;
    case 'quote':
      return block.text.trim() ? (
        <blockquote className="border-l-4 border-brand-500 pl-4 my-6 italic text-gray-300">
          {block.text}
        </blockquote>
      ) : null;
    case 'link':
      return block.url.trim() ? (
        <p className="my-4">
          <a href={block.url} target="_blank" rel="noopener noreferrer" className="text-brand-400 hover:text-brand-300 underline">
            {block.label || block.url}
          </a>
        </p>
      ) : null;
    case 'list':
      return block.items.filter((x) => x.trim()).length ? (
        <ul className="list-disc pl-6 my-4 space-y-1 text-gray-300">
          {block.items.filter((x) => x.trim()).map((item, j) => <li key={j}>{item}</li>)}
        </ul>
      ) : null;
    case 'paragraph':
    default:
      return block.text.trim() ? <p className="text-gray-300 leading-relaxed mb-4">{block.text}</p> : null;
  }
}

export default function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [article, setArticle] = useState<PublicNewsDetail | null>(null);
  const [related, setRelated] = useState<PublicNewsListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError(''); setNotFound(false); setArticle(null); setRelated([]);
    (async () => {
      try {
        const res = await apiRequest<{ data: any }>(`/api/v1/public/news/${encodeURIComponent(slug ?? '')}`);
        if (!alive) return;
        const detail = mapDetail(res.data);
        setArticle(detail);
        // «Читайте также» — по relatedIds: грузим публичный список новостей и фильтруем
        if (detail.relatedIds.length) {
          try {
            const listRes = await apiRequest<{ data: any[] }>('/api/v1/public/news?page=1&limit=100');
            const all: PublicNewsListItem[] = (listRes.data ?? []).map((n: any) => ({
              id: n.id,
              slug: n.slug,
              title: n.title,
              coverUrl: n.cover?.url ?? '',
              publishedAt: n.published_at ?? null,
            }));
            if (alive) setRelated(all.filter((n) => detail.relatedIds.includes(n.id)).slice(0, 3));
          } catch { /* не критично */ }
        }
      } catch (e) {
        if (!alive) return;
        if (e instanceof ApiError && e.status === 404) setNotFound(true);
        else setError(e instanceof Error ? e.message : 'Не удалось загрузить новость');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex items-center justify-center text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }
  if (notFound) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-4">Новость не найдена</h1>
          <p className="text-gray-400 mb-8">Запрашиваемая новость не существует</p>
          <Link to="/news" className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-lg transition-colors">
            <ArrowLeft size={18} /> Вернуться к новостям
          </Link>
        </div>
      </div>
    );
  }
  if (error || !article) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex flex-col items-center justify-center gap-4 text-center px-4">
        <p className="text-red-400 text-sm">{error || 'Ошибка загрузки'}</p>
        <Link to="/news" className="text-brand-400 hover:text-brand-300 text-sm">← К новостям</Link>
      </div>
    );
  }

  const a = article;

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="bg-gray-900 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-brand-400 transition-colors">Главная</Link>
            <ChevronRight size={14} />
            <Link to="/news" className="hover:text-brand-400 transition-colors">Новости</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium line-clamp-1">{a.title}</span>
          </nav>
        </div>
      </div>

      {/* Hero Image */}
      {a.coverUrl && (
        <section className="relative bg-gray-900 overflow-hidden">
          <div className="max-w-7xl mx-auto">
            <div className="aspect-[21/9] bg-gray-800 overflow-hidden">
              <img src={resolveApiUrl(a.coverUrl)} alt={a.title} className="w-full h-full object-cover" />
            </div>
          </div>
        </section>
      )}

      {/* Article Content */}
      <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main */}
            <div className="lg:col-span-2">
              {a.category.trim() && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
                  <Tag size={14} /> {a.category}
                </div>
              )}
              <h1 className="text-3xl lg:text-4xl font-bold text-white mb-6 leading-tight">{a.title}</h1>
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400 mb-8 pb-8 border-b border-white/10">
                {a.date.trim() && <span className="flex items-center gap-2"><Calendar size={16} className="text-brand-400" />{a.date}</span>}
                {a.views.trim() && <span className="flex items-center gap-2"><Eye size={16} className="text-brand-400" />{a.views} просмотров</span>}
                {a.author.trim() && <span className="flex items-center gap-2">Автор: {a.author}</span>}
              </div>
              {a.excerpt.trim() && <p className="text-gray-300 text-lg leading-relaxed mb-6 whitespace-pre-line">{a.excerpt}</p>}
              <div className="prose prose-invert max-w-none">
                {a.blocks.map((block, i) => <BlockRenderer key={i} block={block} />)}
              </div>
              {a.tags.length > 0 && (
                <div className="mt-8 pt-8 border-t border-white/10">
                  <div className="flex flex-wrap gap-2">
                    {a.tags.map((tag, i) => (
                      <span key={i} className="px-3 py-1.5 bg-white/5 border border-white/10 text-gray-300 text-sm rounded-full">{tag}</span>
                    ))}
                  </div>
                </div>
              )}
              <div className="mt-8 pt-8 border-t border-white/10 flex items-center justify-between gap-4">
                <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 hover:bg-white/10 hover:border-brand-500/30 text-white font-medium rounded-lg transition-all duration-300">
                  <ArrowLeft size={18} /> Назад к новостям
                </button>
              </div>
            </div>

            {/* Sidebar */}
            {related.length > 0 && (
              <div className="lg:col-span-1">
                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 sticky top-8">
                  <h3 className="text-xl font-bold text-white mb-6">Читайте также</h3>
                  <div className="space-y-4">
                    {related.map((r) => (
                      <Link key={r.id} to={`/news/${r.slug}`} className="group flex items-start gap-3 p-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500/30 rounded-xl transition-all duration-300">
                        {r.coverUrl && (
                          <div className="w-20 h-20 bg-gray-800 rounded-lg overflow-hidden shrink-0">
                            <img src={resolveApiUrl(r.coverUrl)} alt={r.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" loading="lazy" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-gray-300 group-hover:text-brand-400 transition-colors line-clamp-2 mb-2">{r.title}</div>
                          {r.publishedAt && <div className="text-xs text-gray-500">{new Date(r.publishedAt).toLocaleDateString('ru-RU')}</div>}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}