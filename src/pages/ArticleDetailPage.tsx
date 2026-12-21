import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Eye, Calendar, Tag, ArrowLeft, ArrowRight, User } from 'lucide-react';
import { LinkButton } from '../components/ui/Button';
import { apiPublicPage, resolveApiUrl, ApiError } from '../lib/api';
import { articleFromApi, ARTICLE_SECTION_PREFIX } from '../lib/article';
import type { ArticleBlock, ArticleModel } from '../lib/article';
import { useSiteData } from '../context/SiteDataContext';

function BlockRenderer({ block }: { block: ArticleBlock }) {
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

export default function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { energyArticles, aboutPipesArticles } = useSiteData();
  const [article, setArticle] = useState<ArticleModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError(''); setNotFound(false); setArticle(null);
    (async () => {
      try {
        const page = await apiPublicPage(`${ARTICLE_SECTION_PREFIX['about-pipes']}${slug}`);
        if (alive) setArticle(articleFromApi(page));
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
        <Link to="/about-pipes" className="text-brand-400 hover:text-brand-300 text-sm">← К разделу «Всё о трубах»</Link>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex flex-col items-center justify-center gap-4 text-center px-4">
        <p className="text-red-400 text-sm">{error || 'Ошибка загрузки'}</p>
        <Link to="/about-pipes" className="text-brand-400 hover:text-brand-300 text-sm">← К разделу</Link>
      </div>
    );
  }

  const a = article;

  // «Похожие статьи» — по relatedSlugs, ищем в обоих списках (energy + about-pipes)
  const allCards = [...energyArticles, ...aboutPipesArticles];
  const related = a.relatedSlugs
    .map((s) => allCards.find((c) => c.slug === s))
    .filter((c): c is NonNullable<typeof c> => !!c);

  return (
    <div>
      {/* Hero статьи */}
      <section className="relative bg-gray-900 py-12 lg:py-16 overflow-hidden border-b border-white/5">
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link to="/about-pipes" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-brand-400 transition-colors mb-6">
            <ArrowLeft size={16} />
            Все статьи блога
          </Link>
          {a.tags.filter((t) => t.trim()).length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {a.tags.filter((t) => t.trim()).map((tag) => (
                <span key={tag} className="px-2 py-1 bg-brand-500/10 text-brand-400 text-xs rounded-full flex items-center gap-1">
                  <Tag size={10} />{tag}
                </span>
              ))}
            </div>
          )}
          <h1 className="text-3xl lg:text-4xl font-bold text-white mb-4 leading-tight">{a.title}</h1>
          <div className="flex items-center gap-4 text-sm text-gray-500 flex-wrap">
            {a.views.trim() && <span className="flex items-center gap-1"><Eye size={14} /> {a.views}</span>}
            {a.date.trim() && <span className="flex items-center gap-1"><Calendar size={14} /> {a.date}</span>}
            {a.author.trim() && <span className="flex items-center gap-1"><User size={14} /> {a.author}</span>}
          </div>
        </div>
      </section>

      {/* Контент статьи */}
      <section className="bg-gray-800 py-12 lg:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {a.excerpt.trim() && (
            <p className="text-gray-300 text-lg leading-relaxed mb-6 whitespace-pre-line">{a.excerpt}</p>
          )}
          {a.imageUrl && (
            <img src={resolveApiUrl(a.imageUrl)} alt={a.title} className="w-full rounded-2xl mb-8 border border-white/10" />
          )}
          <article>
            {a.blocks.map((block, i) => (
              <BlockRenderer key={i} block={block} />
            ))}
          </article>
        </div>
      </section>

      {/* Похожие статьи */}
      {related.length > 0 && (
        <section className="bg-gray-900 py-12 lg:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-white mb-6">Похожие статьи</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((r) => {
                const isEnergy = r.slug.startsWith('energy-');
                const to = isEnergy
                  ? `/energy/${r.slug.replace(/^energy-/, '')}`
                  : `/about-pipes/${r.slug.replace(/^about-pipes-/, '')}`;
                return (
                  <Link
                    key={r.id}
                    to={to}
                    className="group bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-brand-500/30 transition-all"
                  >
                    <div className="aspect-video bg-gray-800 overflow-hidden">
                      {r.imageUrl ? (
                        <img src={resolveApiUrl(r.imageUrl)} alt={r.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600 text-sm">Нет изображения</div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="text-white font-semibold group-hover:text-brand-400 transition-colors line-clamp-3">{r.title}</h3>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="bg-gray-800 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-2xl lg:text-3xl font-bold text-white mb-4">
            Нужна <span className="text-brand-500">консультация?</span>
          </h2>
          <p className="text-gray-400 mb-6 max-w-2xl mx-auto">
            Наши эксперты готовы ответить на ваши вопросы о трубопроводных системах
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <LinkButton to="/request" variant="primary" size="lg" iconRight={<ArrowRight size={18} />}>
              Запросить расчёт
            </LinkButton>
            <LinkButton to="/contacts" variant="outline" size="lg">
              Связаться с нами
            </LinkButton>
          </div>
        </div>
      </section>
    </div>
  );
}