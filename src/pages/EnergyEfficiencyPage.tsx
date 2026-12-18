import { Link } from 'react-router-dom';
import { ChevronRight, Award, Zap, TrendingUp, Eye, Calendar, ArrowRight, Tag, Shield } from 'lucide-react';
import { LinkButton } from '../components/ui/Button';
import { useSiteData } from '../context/SiteDataContext';
import { resolveApiUrl } from '../lib/api';

export default function EnergyEfficiencyPage() {
  const { energy: e, loading, energyArticles = [] } = useSiteData();

  if (loading && !e) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex items-center justify-center text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!e) {
    return null;
  }

  const heroStats = e.heroStats.filter((s) => s.value.trim() || s.label.trim());
  const hasHero =
    e.heroBadge.trim() ||
    e.heroTitleFirst.trim() ||
    e.heroTitleAccent.trim() ||
    e.heroText1.trim() ||
    e.heroText2.trim() ||
    heroStats.length > 0;

  // --- Блок 2 (Сертификация): данные из выбранной статьи + сайдбар из модели ---
  const cert = e.certCard;
  const certArticle = cert.articleSlug
    ? energyArticles.find((a) => a.slug === cert.articleSlug)
    : undefined;
  const popular = e.popularPosts.filter((p) => p.title.trim());
  const stags = e.sidebarTags.filter((t) => t.name.trim());
  const hasCert =
    !!certArticle ||
    cert.title.trim() ||
    cert.text.trim() ||
    popular.length > 0 ||
    stags.length > 0;

  // --- Блок 3 (Технология): данные из выбранной статьи ---
  const tech = e.techSection;
  const techArticle = tech.articleSlug
    ? energyArticles.find((a) => a.slug === tech.articleSlug)
    : undefined;
  const techParagraphs = tech.paragraphs.filter((p) => p.trim());
  const techTags = tech.tags.filter((t) => t.trim());
  const hasTech = !!techArticle || tech.title.trim() || techParagraphs.length > 0;

  // --- Блок 4 (Слайдер статей): все опубликованные статьи ---
  const sliderArticles = energyArticles;
  const hasSlider = sliderArticles.length > 0 || e.newsTitle.trim() || e.newsSubtitle.trim();

  const hasCta =
    e.ctaTitleFirst.trim() ||
    e.ctaTitleAccent.trim() ||
    e.ctaText.trim() ||
    e.ctaPrimaryButtonText.trim() ||
    e.ctaSecondaryButtonText.trim();

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="bg-gray-900 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-brand-400 transition-colors">Главная</Link>
            <ChevronRight size={14} />
            {e.title.trim() && <span className="text-white font-medium">{e.title}</span>}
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
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div>
                {e.heroBadge.trim() && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
                    <Zap size={14} />
                    {e.heroBadge}
                  </div>
                )}
                {(e.heroTitleFirst.trim() || e.heroTitleAccent.trim()) && (
                  <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
                    {e.heroTitleFirst}{' '}
                    {e.heroTitleAccent && <span className="text-brand-500">{e.heroTitleAccent}</span>}
                  </h1>
                )}
                {e.heroText1.trim() && <p className="text-gray-300 mb-4 leading-relaxed text-lg">{e.heroText1}</p>}
                {e.heroText2.trim() && <p className="text-gray-400 leading-relaxed">{e.heroText2}</p>}
              </div>
              {heroStats.length > 0 && (
                <div className="grid grid-cols-2 gap-4">
                  {heroStats.map((stat, i) => {
                    const color = i === 0 ? 'text-brand-500' : i === 1 ? 'text-green-400' : i === 2 ? 'text-blue-400' : 'text-amber-400';
                    return (
                      <div key={i} className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 text-center hover:border-brand-500/30 transition-all duration-300">
                        {stat.iconUrl.trim() && (
                          <img src={resolveApiUrl(stat.iconUrl)} alt="" className={`mx-auto mb-3 object-contain ${color}`} style={{ width: 32, height: 32 }} />
                        )}
                        <div className="text-4xl font-bold text-white mb-1">{stat.value}</div>
                        <div className="text-sm text-gray-400">{stat.label}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Certificates + sidebar */}
      {hasCert && (
        <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0"><div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" /></div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Карточка статьи: если выбрана статья — рендерим её, иначе fallback на поля модели */}
              {(certArticle || cert.title.trim() || cert.text.trim()) && (
                <article className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-brand-500/30 transition-all duration-300">
                  {(certArticle?.imageUrl || '') && (
                    <div className="bg-gray-800 overflow-hidden">
                      <img src={resolveApiUrl(certArticle!.imageUrl)} alt={certArticle?.title || ''} className="w-full" loading="lazy" />
                    </div>
                  )}
                  <div className="p-6">
                    {(certArticle?.excerpt || cert.text.trim()) && (
                      <p className="text-gray-400 text-sm mb-4 leading-relaxed">
                        {certArticle?.excerpt || cert.text}
                      </p>
                    )}
                    {certArticle && (
                      <>
                        <h3 className="text-xl font-bold text-white mb-3">{certArticle.title}</h3>
                        {certArticle.publishedAt && (
                          <div className="flex items-center gap-4 text-xs text-gray-500 mb-4">
                            <span className="flex items-center gap-1"><Calendar size={12} />{new Date(certArticle.publishedAt).toLocaleDateString('ru-RU')}</span>
                          </div>
                        )}
                        <Link
                          to={`/energy/${certArticle.slug.replace(/^energy-/, '')}`}
                          className="inline-flex items-center gap-1 text-brand-400 text-sm font-medium hover:gap-2 transition-all"
                        >
                          Читать статью <ArrowRight size={14} />
                        </Link>
                      </>
                    )}
                    {!certArticle && (
                      <>
                        {cert.categoryLabel.trim() && (
                          <div className="flex items-center gap-2 mb-3">
                            <Award size={16} className="text-brand-400" />
                            <span className="text-xs text-brand-400 font-medium">{cert.categoryLabel}</span>
                          </div>
                        )}
                        {cert.title.trim() && <h3 className="text-xl font-bold text-white mb-3">{cert.title}</h3>}
                        {cert.text.trim() && <p className="text-gray-400 text-sm mb-4 leading-relaxed">{cert.text}</p>}
                      </>
                    )}
                  </div>
                </article>
              )}

              <div className="space-y-6">
                {popular.length > 0 && (
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                    {e.popularTitle.trim() && (
                      <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                        <TrendingUp size={20} className="text-brand-400" />
                        {e.popularTitle}
                      </h3>
                    )}
                    <ul className="space-y-3">
                      {popular.map((p, i) => (
                        <li key={i}>
                          <a href={p.link || '#'} className="group block">
                            <div className="text-sm text-gray-300 group-hover:text-brand-400 transition-colors mb-1">{p.title}</div>
                            {(p.views.trim() || p.category.trim()) && (
                              <div className="flex items-center gap-3 text-xs text-gray-500">
                                {p.views.trim() && <span className="flex items-center gap-1"><Eye size={10} />{p.views}</span>}
                                {p.category.trim() && <span>{p.category}</span>}
                              </div>
                            )}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {stags.length > 0 && (
                  <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                    {e.tagsTitle.trim() && (
                      <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                        <Tag size={20} className="text-brand-400" />
                        {e.tagsTitle}
                      </h3>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {stags.map((tag, i) => (
                        <a key={i} href="#" className="px-3 py-1.5 bg-white/5 hover:bg-brand-500/10 border border-white/10 hover:border-brand-500/30 text-gray-300 hover:text-brand-400 text-sm rounded-full transition-all duration-300" style={{ fontSize: `${0.75 + (Number(tag.count) || 1) / 16 * 0.5}rem` }}>
                          {tag.name}{tag.count.trim() && <span className="ml-1 text-xs text-gray-500">({tag.count})</span>}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Technology */}
      {hasTech && (
        <section className="relative bg-gray-900 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0"><div className="absolute bottom-0 left-1/4 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" /></div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <article className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-brand-500/30 transition-all duration-300">
              {(techArticle?.imageUrl || '') && (
                <div className="bg-gray-800 overflow-hidden">
                  <img src={resolveApiUrl(techArticle!.imageUrl)} alt={techArticle?.title || ''} className="w-full" loading="lazy" />
                </div>
              )}
              <div className="p-8 lg:p-12">
                {techArticle ? (
                  <>
                    <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">{techArticle.title}</h2>
                    {techArticle.excerpt && (
                      <p className="text-gray-300 leading-relaxed mb-4">{techArticle.excerpt}</p>
                    )}
                    <Link
                      to={`/energy/${techArticle.slug.replace(/^energy-/, '')}`}
                      className="inline-flex items-center gap-1 text-brand-400 text-sm font-medium hover:gap-2 transition-all"
                    >
                      Читать статью <ArrowRight size={14} />
                    </Link>
                  </>
                ) : (
                  <>
                    {tech.categoryLabel.trim() && (
                      <div className="flex items-center gap-2 mb-4">
                        <Shield size={20} className="text-brand-400" />
                        <span className="text-sm text-brand-400 font-medium">{tech.categoryLabel}</span>
                      </div>
                    )}
                    {tech.title.trim() && <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">{tech.title}</h2>}
                    {techParagraphs.length > 0 && (
                      <div className="prose prose-invert max-w-none">
                        {techParagraphs.map((p, i) => (
                          <p key={i} className="text-gray-300 leading-relaxed mb-4">{p}</p>
                        ))}
                      </div>
                    )}
                    {techTags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-6">
                        {techTags.map((t, i) => (
                          <span key={i} className="px-3 py-1.5 bg-brand-500/10 text-brand-400 text-sm rounded-full">{t}</span>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </article>
          </div>
        </section>
      )}

      {/* Статьи — слайдер */}
      {hasSlider && (
        <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0"><div className="absolute top-1/3 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" /></div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {(e.newsTitle.trim() || e.newsSubtitle.trim()) && (
              <div className="text-center mb-12">
                {e.newsTitle.trim() && <h2 className="text-3xl lg:text-4xl font-bold text-white mb-3">{e.newsTitle}</h2>}
                {e.newsSubtitle.trim() && <p className="text-gray-400 max-w-2xl mx-auto">{e.newsSubtitle}</p>}
              </div>
            )}
            <div className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-4 -mx-4 px-4">
              {sliderArticles.map((article) => {
                const publicSlug = article.slug.replace(/^energy-/, '');
                return (
                  <Link
                    key={article.id}
                    to={`/energy/${publicSlug}`}
                    className="group snap-start shrink-0 w-80 sm:w-96 bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-brand-500/30 transition-all duration-300 flex flex-col"
                  >
                    {article.imageUrl && (
                      <div className="aspect-video bg-gray-800 overflow-hidden">
                        <img
                          src={resolveApiUrl(article.imageUrl)}
                          alt={article.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="p-5 flex flex-col flex-1">
                      {article.publishedAt && (
                        <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                          <Calendar size={12} />
                          {new Date(article.publishedAt).toLocaleDateString('ru-RU')}
                        </div>
                      )}
                      <h3 className="text-lg font-bold text-white group-hover:text-brand-400 transition-colors line-clamp-3 mb-2">
                        {article.title}
                      </h3>
                      {article.excerpt && (
                        <p className="text-sm text-gray-400 leading-relaxed line-clamp-3 mb-4">
                          {article.excerpt}
                        </p>
                      )}
                      <span className="mt-auto inline-flex items-center gap-1 text-brand-400 text-sm font-medium group-hover:gap-2 transition-all">
                        Читать
                        <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      {hasCta && (
        <section className="relative bg-gray-900 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0"><div className="absolute top-0 right-1/4 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl" /></div>
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            {(e.ctaTitleFirst.trim() || e.ctaTitleAccent.trim()) && (
              <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
                {e.ctaTitleFirst}{' '}
                {e.ctaTitleAccent && <span className="text-brand-500">{e.ctaTitleAccent}</span>}
              </h2>
            )}
            {e.ctaText.trim() && <p className="text-gray-400 text-lg mb-8 max-w-2xl mx-auto">{e.ctaText}</p>}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {e.ctaPrimaryButtonText.trim() && (
                <LinkButton to={e.ctaPrimaryButtonLink.trim() || '/request'} variant="primary" size="lg" iconRight={<ArrowRight size={18} />}>
                  {e.ctaPrimaryButtonText}
                </LinkButton>
              )}
              {e.ctaSecondaryButtonText.trim() && (
                <LinkButton to={e.ctaSecondaryButtonLink.trim() || '/contacts'} variant="outline" size="lg" className="border-white/20 bg-transparent! text-white hover:bg-white/5 hover:border-brand-500/50">
                  {e.ctaSecondaryButtonText}
                </LinkButton>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}