import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Calendar, Eye, User, ArrowLeft, Tag } from 'lucide-react';
import { apiPublicPage, resolveApiUrl, ApiError } from '../lib/api';
import { energyArticleFromApi } from '../lib/energyArticle';
import type { ArticleBlock, EnergyArticleModel } from '../lib/energyArticle';

function ArticleBlocks({ blocks }: { blocks: ArticleBlock[] }) {
  return (
    <div className="prose prose-invert max-w-none">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'paragraph':
            return b.text.trim() ? <p key={i} className="text-gray-300 leading-relaxed mb-4">{b.text}</p> : null;
          case 'heading': {
            const Tag = b.level === 3 ? 'h3' : 'h2';
            return b.text.trim() ? (
              <Tag key={i} className={`font-bold text-white mt-8 mb-4 ${b.level === 3 ? 'text-xl' : 'text-2xl'}`}>
                {b.text}
              </Tag>
            ) : null;
          }
          case 'image':
            return b.imageUrl ? (
              <figure key={i} className="my-6">
                <img src={resolveApiUrl(b.imageUrl)} alt={b.alt || ''} className="w-full rounded-2xl border border-white/10" loading="lazy" />
                {b.caption.trim() && <figcaption className="text-xs text-gray-500 mt-2 text-center">{b.caption}</figcaption>}
              </figure>
            ) : null;
          case 'quote':
            return b.text.trim() ? (
              <blockquote key={i} className="border-l-2 border-brand-500/50 pl-4 my-6 text-gray-300 italic">
                {b.text}
              </blockquote>
            ) : null;
          case 'link':
            return b.url.trim() ? (
              <p key={i} className="my-4">
                <a href={b.url} target="_blank" rel="noopener noreferrer" className="text-brand-400 hover:text-brand-300 underline">
                  {b.label || b.url}
                </a>
              </p>
            ) : null;
          case 'list':
            return b.items.filter((x) => x.trim()).length ? (
              <ul key={i} className="list-disc pl-6 my-4 space-y-1 text-gray-300">
                {b.items.filter((x) => x.trim()).map((item, j) => <li key={j}>{item}</li>)}
              </ul>
            ) : null;
          default:
            return null;
        }
      })}
    </div>
  );
}

export default function EnergyArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<EnergyArticleModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError(''); setNotFound(false); setArticle(null);
    (async () => {
      try {
        // В БД slug = energy-<slug>, публичный роут /energy/:slug
        const page = await apiPublicPage(`energy-${slug}`);
        if (alive) setArticle(energyArticleFromApi(page));
      } catch (e) {
        if (!alive) return;
        if (e instanceof ApiError && e.status === 404) setNotFound(true);
        else setError(e instanceof Error ? e.message : 'Не удалось загрузить статью');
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
      <div className="min-h-[60vh] bg-gray-900 flex flex-col items-center justify-center gap-4 text-center px-4">
        <p className="text-gray-400">Статья не найдена.</p>
        <Link to="/energy" className="text-brand-400 hover:text-brand-300 text-sm">← К разделу «Энергоэффективность»</Link>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex flex-col items-center justify-center gap-4 text-center px-4">
        <p className="text-red-400 text-sm">{error || 'Ошибка загрузки'}</p>
        <Link to="/energy" className="text-brand-400 hover:text-brand-300 text-sm">← К разделу</Link>
      </div>
    );
  }

  const a = article;

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="bg-gray-900 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-400 flex-wrap">
            <Link to="/" className="hover:text-brand-400 transition-colors">Главная</Link>
            <ChevronRight size={14} />
            <Link to="/energy" className="hover:text-brand-400 transition-colors">Энергоэффективность</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium truncate">{a.title || 'Статья'}</span>
          </nav>
        </div>
      </div>

      {/* Hero */}
      <section className="relative bg-gray-900 py-16 lg:py-24 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {a.category.trim() && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
              <Tag size={14} />
              {a.category}
            </div>
          )}
          {a.title.trim() && (
            <h1 className="text-3xl lg:text-5xl font-bold text-white mb-4 leading-tight">{a.title}</h1>
          )}
          {a.excerpt.trim() && (
            <p className="text-gray-300 text-lg leading-relaxed mb-6">{a.excerpt}</p>
          )}
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
            {a.date.trim() && <span className="flex items-center gap-1"><Calendar size={12} />{a.date}</span>}
            {a.author.trim() && <span className="flex items-center gap-1"><User size={12} />{a.author}</span>}
            {a.views.trim() && <span className="flex items-center gap-1"><Eye size={12} />{a.views}</span>}
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="relative bg-gray-900 pb-20 lg:pb-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {a.imageUrl.trim() && (
            <div className="mb-8 rounded-2xl overflow-hidden border border-white/10">
              <img src={resolveApiUrl(a.imageUrl)} alt={a.title} className="w-full" loading="lazy" />
            </div>
          )}
          <ArticleBlocks blocks={a.blocks} />
          {a.tags.filter((t) => t.trim()).length > 0 && (
            <div className="flex flex-wrap gap-2 mt-8 pt-6 border-t border-white/5">
              {a.tags.filter((t) => t.trim()).map((t, i) => (
                <span key={i} className="px-2 py-1 bg-brand-500/10 text-brand-400 text-xs rounded-full">{t}</span>
              ))}
            </div>
          )}
          <div className="mt-10">
            <Link to="/energy" className="inline-flex items-center gap-2 text-brand-400 hover:text-brand-300 text-sm">
              <ArrowLeft size={14} /> Ко всем статьям
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}