import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listEnergyArticles } from '../../lib/energyArticleService';
import type { AdminPageListItem } from '../../lib/api';
import { ApiError } from '../../lib/api';

export default function AdminEnergyArticlesListPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<AdminPageListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await listEnergyArticles());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Не удалось загрузить список');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <div className="pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Страницы</p>
          <h1 className="text-2xl font-bold text-white">Статьи «Энергоэффективность»</h1>
          <p className="text-sm text-gray-500 mt-1">Список статей раздела energy. Slug — energy/&lt;slug&gt;</p>
        </div>
        <button
          onClick={() => navigate('/admin/pages/energy/articles/create')}
          className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg px-5 py-2.5"
        >
          + Добавить статью
        </button>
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
                          to={`/admin/pages/energy/articles/${p.id}`}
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