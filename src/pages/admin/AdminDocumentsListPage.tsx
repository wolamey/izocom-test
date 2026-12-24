import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { listAdminDocuments, listDocumentCategories } from '../../lib/documentsAdminService';
import { DOCUMENT_TYPES, documentTypeName } from '../../lib/documentsAdmin';
import type { AdminDocumentItem } from '../../lib/documentsAdmin';
import { ApiError } from '../../lib/api';

export default function AdminDocumentsListPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<AdminDocumentItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, cats] = await Promise.all([
        listAdminDocuments({ q: q || undefined, type: type || undefined, category: category || undefined }),
        listDocumentCategories(),
      ]);
      setItems(list);
      setCategories(cats);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Не удалось загрузить список');
    } finally {
      setLoading(false);
    }
  }, [q, type, category]);

  useEffect(() => { void reload(); }, [reload]);

  return (
    <div className="pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Документы</p>
          <h1 className="text-2xl font-bold text-white">Документы</h1>
          <p className="text-sm text-gray-500 mt-1">Управление технической документацией</p>
        </div>
        <button
          onClick={() => navigate('/admin/documents/create')}
          className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg px-5 py-2.5"
        >
          + Добавить документ
        </button>
      </div>

      <div className="bg-gray-900/40 border border-white/10 rounded-2xl p-4 mb-6 grid sm:grid-cols-3 gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Поиск по названию..."
          className="bg-gray-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="bg-gray-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white"
        >
          <option value="">Все типы</option>
          {DOCUMENT_TYPES.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-gray-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white"
        >
          <option value="">Все категории</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
          <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
          <p className="text-sm">Загрузка списка документов…</p>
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
        items.length === 0 ? (
          <div className="py-16 text-center text-gray-500 text-sm">Документов пока нет.</div>
        ) : (
          <div className="bg-gray-900/40 border border-white/10 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-white/5 text-gray-400">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Название</th>
                  <th className="text-left px-4 py-3 font-medium">Тип</th>
                  <th className="text-left px-4 py-3 font-medium">Категория</th>
                  <th className="text-left px-4 py-3 font-medium">Номер</th>
                  <th className="text-left px-4 py-3 font-medium">Статус</th>
                  <th className="text-right px-4 py-3 font-medium">Действия</th>
                </tr>
              </thead>
              <tbody>
                {items.map((d) => (
                  <tr key={d.id} className="border-t border-white/5 hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 text-white">{d.title || '—'}</td>
                    <td className="px-4 py-3 text-gray-400">{documentTypeName(d.type)}</td>
                    <td className="px-4 py-3 text-gray-400">{d.category || '—'}</td>
                    <td className="px-4 py-3 text-gray-400 font-mono text-xs">{d.number || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        d.status === 'published'
                          ? 'bg-green-500/10 border border-green-500/30 text-green-400'
                          : 'bg-yellow-500/10 border border-yellow-500/30 text-yellow-400'
                      }`}>
                        {d.status === 'published' ? 'Опубликован' : d.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/admin/documents/${d.id}`}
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
        )
      )}
    </div>
  );
}