import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, MapPin, Calendar, ArrowLeft } from 'lucide-react';
import { apiPublicPage, resolveApiUrl, ApiError } from '../lib/api';
import { projectFromApi, PROJECT_SLUG_PREFIX } from '../lib/project';
import type { ProjectBlock, ProjectModel } from '../lib/project';
import { useSiteData } from '../context/SiteDataContext';
import { stripProjectPrefix } from '../lib/project';

function BlockRenderer({ block }: { block: ProjectBlock }) {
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

export default function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { projects } = useSiteData();
  const [project, setProject] = useState<ProjectModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    setLoading(true); setError(''); setNotFound(false); setProject(null);
    (async () => {
      try {
        const page = await apiPublicPage(`${PROJECT_SLUG_PREFIX}${projectId}`);
        if (alive) setProject(projectFromApi(page));
      } catch (e) {
        if (!alive) return;
        if (e instanceof ApiError && e.status === 404) setNotFound(true);
        else setError(e instanceof Error ? e.message : 'Не удалось загрузить объект');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [projectId]);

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
          <h1 className="text-4xl font-bold text-white mb-4">Объект не найден</h1>
          <p className="text-gray-400 mb-8">Запрашиваемый объект не существует</p>
          <Link
            to="/projects"
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-medium rounded-lg transition-colors"
          >
            <ArrowLeft size={18} />
            Вернуться к объектам
          </Link>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-[60vh] bg-gray-900 flex flex-col items-center justify-center gap-4 text-center px-4">
        <p className="text-red-400 text-sm">{error || 'Ошибка загрузки'}</p>
        <Link to="/projects" className="text-brand-400 hover:text-brand-300 text-sm">← К объектам</Link>
      </div>
    );
  }

  const p = project;
  const otherProjects = projects.filter((x) => x.slug !== p.slug).slice(0, 3);

  return (
    <div>
      {/* Breadcrumbs */}
      <div className="bg-gray-900 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-400">
            <Link to="/" className="hover:text-brand-400 transition-colors">Главная</Link>
            <ChevronRight size={14} />
            <Link to="/projects" className="hover:text-brand-400 transition-colors">Наши объекты</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">{p.title}</span>
          </nav>
        </div>
      </div>

      {/* Project Image */}
      {p.imageUrl && (
        <section className="relative bg-gray-900 overflow-hidden">
          <div className="max-w-7xl mx-auto">
            <div className="aspect-[21/9] bg-gray-800 overflow-hidden">
              <img
                src={resolveApiUrl(p.imageUrl)}
                alt={p.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>
      )}

      {/* Project Details */}
      <section className="relative bg-gray-800 py-20 lg:py-28 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-600/5 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2">
              {p.category.trim() && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium rounded-full mb-4">
                  <MapPin size={14} />
                  {p.category}
                </div>
              )}

              <h1 className="text-4xl lg:text-5xl font-bold text-white mb-6 leading-tight">
                {p.title}
              </h1>

              <div className="prose prose-invert max-w-none">
                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 lg:p-8 mb-6">
                  {p.intro.trim() && (
                    <p className="text-gray-300 leading-relaxed text-lg mb-4 whitespace-pre-line">
                      {p.intro}
                    </p>
                  )}
                  {p.blocks.map((block, i) => (
                    <BlockRenderer key={i} block={block} />
                  ))}
                </div>
              </div>

              <button
                onClick={() => navigate(-1)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white/5 border border-white/10 hover:bg-white/10 hover:border-brand-500/30 text-white font-medium rounded-lg transition-all duration-300"
              >
                <ArrowLeft size={18} />
                Назад к объектам
              </button>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6 sticky top-8">
                <h3 className="text-xl font-bold text-white mb-6">Информация об объекте</h3>

                <div className="space-y-4">
                  {p.date.trim() && (
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-brand-500/10 rounded-xl flex items-center justify-center shrink-0">
                        <Calendar size={18} className="text-brand-400" />
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-1">Дата</div>
                        <div className="text-white font-medium">{p.date}</div>
                      </div>
                    </div>
                  )}
                  {p.category.trim() && (
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center shrink-0">
                        <MapPin size={18} className="text-blue-400" />
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 mb-1">Категория</div>
                        <div className="text-white font-medium">{p.category}</div>
                      </div>
                    </div>
                  )}
                </div>

                {otherProjects.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-white/10">
                    <h4 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
                      Другие объекты
                    </h4>
                    <div className="space-y-3">
                      {otherProjects.map((o) => (
                        <Link
                          key={o.id}
                          to={`/projects/${stripProjectPrefix(o.slug)}`}
                          className="group flex items-center gap-3 p-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500/30 rounded-xl transition-all duration-300"
                        >
                          {o.imageUrl && (
                            <div className="w-16 h-16 bg-gray-800 rounded-lg overflow-hidden shrink-0">
                              <img
                                src={resolveApiUrl(o.imageUrl)}
                                alt={o.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                loading="lazy"
                              />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="text-sm text-gray-300 group-hover:text-brand-400 transition-colors line-clamp-2">
                              {o.title}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}