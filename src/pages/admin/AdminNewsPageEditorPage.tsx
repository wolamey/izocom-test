import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminSectionCard, TextField, TextareaField } from '../../components/admin/fields';
import { emptyNewsPage } from '../../lib/newsPage';
import type { NewsPageModel } from '../../lib/newsPage';
import { loadNewsPageModel, saveNewsPageModel } from '../../lib/newsPageService';
import { ApiError } from '../../lib/api';

export default function AdminNewsPageEditorPage() {
  const [model, setModel] = useState<NewsPageModel>(emptyNewsPage());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true); setLoadError('');
    try {
      const m = await loadNewsPageModel();
      setModel(m); setDirty(false); setSaveState('idle');
    } catch (e) {
      setLoadError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Ошибка загрузки');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const patch = <K extends keyof NewsPageModel>(key: K, value: NewsPageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true); setSaveState('idle');
  };

  const doSave = async () => {
    setSaveState('saving'); setSaveError('');
    try {
      const saved = await saveNewsPageModel(model, { publish: true });
      setModel(saved); setDirty(false); setSaveState('saved');
    } catch (e) {
      setSaveError(e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Ошибка сохранения');
      setSaveState('error');
    }
  };

  if (loading) return <div className="py-20 flex flex-col items-center gap-3 text-gray-400"><div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" /><p className="text-sm">Загрузка страницы «Новости»…</p></div>;
  if (loadError) return <div className="py-20 flex flex-col items-center gap-4 max-w-md mx-auto text-center"><p className="text-red-400 text-sm">{loadError}</p><button onClick={() => void reload()} className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg px-5 py-2.5">Повторить загрузку</button></div>;

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Новости</p>
          <h1 className="text-2xl font-bold text-white">Редактор страницы «Новости»</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <Link to="/admin/news/list" className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors">К новостям →</Link>
          <Link to="/news" className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors">Перейти на страницу →</Link>
          <button onClick={() => void doSave()} disabled={saveState === 'saving'} className="bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-5 py-2.5">{saveState === 'saving' ? 'Сохранение…' : 'Сохранить и опубликовать'}</button>
        </div>
      </div>
      {saveState === 'saved' && !dirty && <p className="mb-4 text-xs text-green-400">✓ Сохранено и опубликовано</p>}
      {saveState === 'error' && <p className="mb-4 text-xs text-red-400">{saveError}</p>}

      <div className="space-y-6">
        <AdminSectionCard title="Hero-блок" subtitle="Верхняя секция страницы новостей" badge="Hero">
          <TextField label="Плашка (бейдж)" value={model.heroBadge} onChange={(v) => patch('heroBadge', v)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок (обычная часть)" value={model.heroTitleFirst} onChange={(v) => patch('heroTitleFirst', v)} />
            <TextField label="Заголовок (акцентная часть)" value={model.heroTitleAccent} onChange={(v) => patch('heroTitleAccent', v)} />
          </div>
          <TextareaField label="Описание страницы" value={model.heroText} onChange={(v) => patch('heroText', v)} rows={4} />
        </AdminSectionCard>

        <AdminSectionCard title="Сетка новостей" subtitle="Сколько новостей показывать до кнопки «Показать ещё»" badge="Лента">
          <TextField
            label="Новостей на странице (до кнопки «Показать ещё»)"
            value={model.articlesPerPage}
            onChange={(v) => patch('articlesPerPage', v)}
            hint="например: 9"
          />
        </AdminSectionCard>
      </div>
    </div>
  );
}