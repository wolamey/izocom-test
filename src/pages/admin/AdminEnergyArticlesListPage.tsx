import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { listArticles } from '../../lib/energyArticleService';
import type { AdminPageListItem } from '../../lib/api';
import { ApiError } from '../../lib/api';
import type { ArticleSection } from '../../lib/article';

type Tab = 'all' | ArticleSection;

const TAB_LABEL: Record<Tab, string> = {
  all: 'Все',
  energy: 'Энергоэффективность',
  'about-pipes': 'Всё о трубах',
};

function tabFromPath(pathname: string): Tab {
  if (pathname.startsWith('/admin/pages/energy/articles')) return 'energy';
  if (pathname.startsWith('/admin/pages/about-pipes/articles')) return 'about-pipes';
  return 'all';
}

function createPathForTab(tab: Tab): string {
  if (tab === 'energy') return '/admin/pages/energy/articles/create';
  if (tab === 'about-pipes') return '/admin/pages/about-pipes/articles/create';
  return '/admin/pages/articles/create';
}

export default function AdminEnergyArticlesListPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const activeTab = useMemo(() => tabFromPath(location.pathname), [location.pathname]);

  const [items, setItems] = useState<AdminPageListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await listArticles(activeTab === 'all' ? undefined : activeTab));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Не удалось загрузить список');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const goToTab = (tab: Tab) => {
    if (tab === 'energy') navigate('/admin/pages/energy/articles');
    else if (tab === 'about-pipes') navigate('/admin/pages/about-pipes/articles');
    else navigate('/admin/pages/articles');
  };

  const editPath = (id: string) => {
    if (activeTab === 'energy') return `/admin/pages/energy/articles/${id}`;
    if (activeTab === 'about-pipes') return `/admin/pages/about-pipes/articles/${id}`;
    return `/admin/pages/articles/${id}`;
  };

  return (
    <div className="pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Статейные страницы</p>
          <h1 className="text-2xl font-bold text-white">Статьи</h1>
          <p className="text-sm text-gray-500 mt-1">Управление статьями разделов «Энергоэффективность» и «Всё о трубах»</p>
        </div>
        <button
          onClick={() => navigate(createPathForTab(activeTab))}
          className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg px-5 py-2.5"
        >
          + Добавить статью
        </button>
      </div>

      {/* Вкладки */}
      <div className="flex gap-1 mb-5 border-b border-white/10">
        {(Object.keys(TAB_LABEL) as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => goToTab(tab)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab
                ? 'text-brand-400 border-brand-500'
                : 'text-gray-400 border-transparent hover:text-white'
            }`}
          >
            {TAB_LABEL[tab]}
          </button>
        ))}
      </div>

      {loading && (
        <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
          <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
          <p className="text-sm">Загрузка списка статей…</p>
        </div>
      )}

      {error && !loading && (
        <div className="py-10 flex flex-col items-center gap-3 text-center">
          <p className="text-red-400 text-sm">{error}</p>
          <button onClick={() => void reload()} className="bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg px-4 py-2">
            Повторить
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          {items.length === 0 ? (
            <div className="py-16 text-center text-gray-500 text-sm">Статей пока нет.</div>
          ) : (
            <div className="bg-gray-900/40 border border-white/10 rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-white/5 text-gray-400">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Заголовок</th>
                    <th className="text-left px-4 py-3 font-medium">Slug</th>
                    <th className="text-left px-4 py-3 font-medium">Раздел</th>
                    <th className="text-left px-4 py-3 font-medium">Статус</th>
                    <th className="text-left px-4 py-3 font-medium">Версия</th>
                    <th className="text-right px-4 py-3 font-medium">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => (
                    <tr key={p.id} className="border-t border-white/5 hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3 text-white">{p.title || '—'}</td>
                      <td className="px-4 py-3 text-gray-400 font-mono text-xs">{p.slug}</td>
                      <td className="px-4 py-3 text-gray-400 text-xs">
                        {p.template === 'about-pipes-article' ? 'Всё о трубах' : 'Энергоэффективность'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            p.status === 'published'
                              ? 'bg-green-500/10 border border-green-500/30 text-green-400'
                              : p.status === 'draft'
                                ? 'bg-yellow-500/10 border border-yellow-500/30 text-yellow-400'
                                : 'bg-gray-500/10 border border-gray-500/30 text-gray-400'
                          }`}
                        >
                          {p.status === 'published' ? 'Опубликована' : p.status === 'draft' ? 'Черновик' : 'В архиве'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-400">v{p.version ?? 0}</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={editPath(p.id)}
                          className="text-brand-400 hover:text-brand-300 text-xs font-medium"
                        >
                          Редактировать
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}