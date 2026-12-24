import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { TextField, TextareaField, ImageField } from '../../components/admin/fields';
import { emptyDealer } from '../../lib/dealer';
import type { DealerModel } from '../../lib/dealer';
import { createDealer, deleteDealer, loadDealer, updateDealer } from '../../lib/dealerService';
import { ApiError } from '../../lib/api';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function describeError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'Сессия истекла — войдите в админку заново.';
    if (e.status === 403) return 'Недостаточно прав.';
    return e.message;
  }
  return e instanceof Error ? e.message : 'Неизвестная ошибка запроса';
}

export default function AdminDealerEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'create';
  const navigate = useNavigate();

  const [model, setModel] = useState<DealerModel>(emptyDealer());
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);

  const reload = useCallback(async () => {
    if (isNew) {
      setModel(emptyDealer());
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadDealer(id!);
      setModel(m);
      setDirty(false);
      setSaveState('idle');
    } catch (e) {
      setLoadError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => { void reload(); }, [reload]);

  const patch = <K extends keyof DealerModel>(key: K, value: DealerModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  };

  const doSave = async () => {
    if (!model.name.trim()) {
      setSaveError('Укажите название дилера.');
      setSaveState('error');
      return;
    }
    if (!model.city.trim()) {
      setSaveError('Укажите город.');
      setSaveState('error');
      return;
    }
    setSaveState('saving');
    setSaveError('');
    try {
      const saved = isNew ? await createDealer(model) : await updateDealer(model);
      setModel(saved);
      setDirty(false);
      setSaveState('saved');
      if (isNew) navigate(`/admin/pages/contacts/dealers/${saved.id}`, { replace: true });
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  const doDelete = async () => {
    if (!model.id) return;
    if (!window.confirm('Удалить дилера навсегда? Восстановление невозможно.')) return;
    setSaveState('saving');
    setSaveError('');
    try {
      await deleteDealer(model);
      navigate('/admin/pages/contacts/dealers', { replace: true });
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-sm">Загрузка дилера…</p>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="py-20 flex flex-col items-center gap-4 max-w-md mx-auto text-center">
        <p className="text-red-400 text-sm">{loadError}</p>
        <button onClick={() => void reload()} className="bg-brand-600 hover:bg-brand-700 text-white text-sm rounded-lg px-5 py-2.5">
          Повторить загрузку
        </button>
      </div>
    );
  }

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Контакты · Дилеры</p>
          <h1 className="text-2xl font-bold text-white">{isNew ? 'Новый дилер' : 'Редактирование дилера'}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {model.id && <span className="text-[11px] text-gray-500">v{model.version}</span>}
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <Link
            to="/admin/pages/contacts/dealers"
            className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
          >
            ← К списку
          </Link>
          <button
            onClick={() => void doSave()}
            disabled={saveState === 'saving'}
            className="bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2.5"
          >
            {saveState === 'saving' ? 'Сохранение…' : 'Сохранить'}
          </button>
          {!isNew && (
            <button
              onClick={() => void doDelete()}
              disabled={saveState === 'saving'}
              className="bg-red-600/80 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2.5"
            >
              Удалить
            </button>
          )}
        </div>
      </div>
      {saveState === 'saved' && !dirty && <p className="mb-4 text-xs text-green-400">✓ Сохранено</p>}
      {saveState === 'error' && <p className="mb-4 text-xs text-red-400">{saveError}</p>}

      <div className="space-y-6">
        <div className="bg-gray-900/60 border border-white/10 rounded-xl p-4 space-y-3">
          <TextField label="Название" value={model.name} onChange={(v) => patch('name', v)} />
          <TextareaField label="Описание" value={model.description} onChange={(v) => patch('description', v)} rows={3} />
          <ImageField
            label="Логотип"
            value={model.logoId}
            previewUrl={model.logoUrl}
            onUpload={(id, url) => setModel((prev) => ({ ...prev, logoId: id, logoUrl: url }))}
          />
        </div>

        <div className="bg-gray-900/60 border border-white/10 rounded-xl p-4 space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <TextField label="Страна" value={model.country} onChange={(v) => patch('country', v)} />
            <TextField label="Регион" value={model.region} onChange={(v) => patch('region', v)} />
            <TextField label="Город" value={model.city} onChange={(v) => patch('city', v)} />
          </div>
          <TextareaField label="Адрес" value={model.address} onChange={(v) => patch('address', v)} rows={2} />
          <TextField label="Сайт" value={model.website} onChange={(v) => patch('website', v)} hint="https://..." />
          <div className="grid sm:grid-cols-3 gap-3">
            <TextField label="Широта" value={model.latitude} onChange={(v) => patch('latitude', v)} hint="55.7558" />
            <TextField label="Долгота" value={model.longitude} onChange={(v) => patch('longitude', v)} hint="37.6173" />
            <TextField label="Порядок" value={model.sortOrder} onChange={(v) => patch('sortOrder', v)} hint="0" />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input type="checkbox" checked={model.active} onChange={(e) => patch('active', e.target.checked)} className="accent-brand-600" />
            Активен
          </label>
        </div>

        <div className="bg-gray-900/60 border border-white/10 rounded-xl p-4 space-y-3">
          <p className="text-sm font-semibold text-gray-200">Контакты</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Телефон" value={model.phone} onChange={(v) => patch('phone', v)} />
            <TextField label="Телефон 2" value={model.phone2} onChange={(v) => patch('phone2', v)} />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Мобильный" value={model.mobile} onChange={(v) => patch('mobile', v)} />
            <TextField label="Email" value={model.email} onChange={(v) => patch('email', v)} />
          </div>
        </div>
      </div>
    </div>
  );
}