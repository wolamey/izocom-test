import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, MapPin, Eye, ArrowRight } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { resolveApiUrl } from '../lib/api';
import { stripProjectPrefix } from '../lib/project';

export default function ProjectsPage() {
  const { projectsPage: p, projects, loading } = useSiteData();
  const [visibleCount, setVisibleCount] = useState<number | null>(null);

  const limit = useMemo(() => {
    const n = Number(p?.articlesPerPage ?? '');
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [p?.articlesPerPage]);

  const effectiveLimit = visibleCount ?? (limit || projects.length);
  const visible = projects.slice(0, effectiveLimit);
  const hasMore = effectiveLimit < projects.length;

  if (loading && !p) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex items-center justify-center text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }
  if (!p) return null;

  const hasHero =
    p.heroBadge.trim() || p.heroTitleFirst.trim() || p.heroTitleAccent.trim() ||
    p.heroText1.trim() || p.heroText2.trim();

  const stats = p.stats.filter((s) => s.value.trim() || s.label.trim());

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="bg-gray-900 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-brand-400 transition-colors">Главная</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Наши объекты</span>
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
              {p.heroBadge.trim() && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
                  <MapPin size={14} />
                  {p.heroBadge}
                </div>
              )}
              {(p.heroTitleFirst.trim() || p.heroTitleAccent.trim()) && (
                <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
                  {p.heroTitleFirst}{' '}
                  {p.heroTitleAccent && <span className="text-brand-500">{p.heroTitleAccent}</span>}
                </h1>
              )}
              {p.heroText1.trim() && <p className="text-gray-300 mb-4 leading-relaxed text-lg whitespace-pre-line">{p.heroText1}</p>}
              {p.heroText2.trim() && <p className="text-gray-400 leading-relaxed whitespace-pre-line">{p.heroText2}</p>}
            </div>
          </div>
        </section>
      )}

      {/* Projects Grid */}
      <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((project) => {
              const publicSlug = stripProjectPrefix(project.slug);
              return (
                <Link
                  key={project.id}
                  to={`/projects/${publicSlug}`}
                  className="group relative bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-brand-500/30 transition-all duration-300"
                >
                  <div className="aspect-video bg-gray-900 overflow-hidden">
                    {project.imageUrl ? (
                      <img
                        src={resolveApiUrl(project.imageUrl)}
                        alt={project.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-600 text-sm">Нет изображения</div>
                    )}
                  </div>

                  {/* Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <div className="w-16 h-16 bg-brand-500/20 backdrop-blur-sm border border-brand-500/30 rounded-full flex items-center justify-center mb-4 mx-auto">
                          <Eye size={24} className="text-brand-400" />
                        </div>
                        <div className="flex items-center gap-2 text-white font-medium">
                          Подробнее
                          <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-5">
                    <h3 className="text-lg font-bold text-white group-hover:text-brand-400 transition-colors mb-2 line-clamp-2">
                      {project.title}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      {project.category.trim() && (
                        <span className="px-2 py-0.5 bg-brand-500/10 text-brand-400 rounded-full">
                          {project.category}
                        </span>
                      )}
                      {project.date.trim() && <span>{project.date}</span>}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="mt-8 text-center">
              <button
                onClick={() => setVisibleCount(effectiveLimit + (limit || projects.length))}
                className="px-8 py-3 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-lg transition-colors"
              >
                Показать ещё
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Stats */}
      {stats.length > 0 && (
        <section className="relative bg-gray-900 py-20 lg:py-28 overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((s, i) => (
                <div key={i} className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 text-center hover:border-brand-500/30 transition-all duration-300">
                  <div className="text-4xl font-bold text-white mb-2">{s.value}</div>
                  <div className="text-sm text-gray-400">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}