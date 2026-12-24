import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { TextField, TextareaField, ImageField } from '../../components/admin/fields';
import { emptyAdminDocument, DOCUMENT_TYPES } from '../../lib/documentsAdmin';
import type { AdminDocumentItem } from '../../lib/documentsAdmin';
import {
  createAdminDocument,
  deleteAdminDocument,
  listDocumentCategories,
  loadAdminDocument,
  updateAdminDocument,
} from '../../lib/documentsAdminService';
import { ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function describeError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'Сессия истекла — войдите в админку заново.';
    if (e.status === 403) return 'Недостаточно прав.';
    return e.message;
  }
  return e instanceof Error ? e.message : 'Неизвестная ошибка запроса';
}

export default function AdminDocumentEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'create';
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperadmin = !!user?.roles?.includes('superadmin');

  const [model, setModel] = useState<AdminDocumentItem>(emptyAdminDocument());
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);

  const reload = useCallback(async () => {
    if (isNew) {
      setModel(emptyAdminDocument());
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadAdminDocument(id!);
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

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const cats = await listDocumentCategories();
        if (alive) setCategories(cats);
      } catch { /* не критично */ }
    })();
    return () => { alive = false; };
  }, []);

  const patch = <K extends keyof AdminDocumentItem>(key: K, value: AdminDocumentItem[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  };

  const doSave = async () => {
    setSaveState('saving');
    setSaveError('');
    try {
      // createAdminDocument / updateAdminDocument уже включают авто-публикацию
      const saved = isNew ? await createAdminDocument(model) : await updateAdminDocument(model);
      setModel(saved);
      setDirty(false);
      setSaveState('saved');
      if (isNew) navigate(`/admin/documents/${saved.id}`, { replace: true });
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  const doDelete = async () => {
    if (!model.id) return;
    if (!window.confirm('Удалить документ навсегда? Восстановление невозможно.')) return;
    setSaveState('saving');
    setSaveError('');
    try {
      await deleteAdminDocument(model);
      navigate('/admin/documents/list', { replace: true });
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-sm">Загрузка документа…</p>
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
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Документы</p>
          <h1 className="text-2xl font-bold text-white">{isNew ? 'Новый документ' : 'Редактирование документа'}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {model.id && <span className="text-[11px] text-gray-500">v{model.version}</span>}
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <Link
            to="/admin/documents/list"
            className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
          >
            ← К списку
          </Link>
          <button
            onClick={() => void doSave()}
            disabled={saveState === 'saving'}
            className="bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2.5"
          >
            {saveState === 'saving' ? 'Сохранение…' : 'Сохранить и опубликовать'}
          </button>
          {!isNew && isSuperadmin && (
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
      {saveState === 'saved' && !dirty && (
        <p className="mb-4 text-xs text-green-400">✓ Сохранено и опубликовано</p>
      )}
      {saveState === 'error' && (
        <p className="mb-4 text-xs text-red-400">{saveError}</p>
      )}

      <div className="bg-gray-900/60 border border-white/10 rounded-xl p-4 space-y-3">
        <TextField label="Название" value={model.title} onChange={(v) => patch('title', v)} />
        <TextareaField label="Описание" value={model.description} onChange={(v) => patch('description', v)} rows={3} />
        <div className="grid sm:grid-cols-2 gap-3">
          <TextField label="Номер документа" value={model.number} onChange={(v) => patch('number', v)} hint="ГОСТ 12345-2020" />
          <div>
            <p className="text-xs text-gray-400 mb-1">Тип документа</p>
            <select
              value={model.type}
              onChange={(e) => patch('type', e.target.value)}
              className="w-full bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white"
            >
              {DOCUMENT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-gray-400 mb-1">Категория (выберите или введите новую)</p>
            <input
              value={model.category}
              onChange={(e) => patch('category', e.target.value)}
              list="document-categories-list"
              placeholder="Например: Трубы"
              className="w-full bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white"
            />
            <datalist id="document-categories-list">
              {categories.map((c) => <option key={c} value={c} />)}
            </datalist>
            <p className="text-[11px] text-gray-500 mt-1">Новая категория создастся автоматически при сохранении.</p>
          </div>
          <TextField
            label="Порядок сортировки"
            value={String(model.sortOrder)}
            onChange={(v) => patch('sortOrder', Number(v) || 0)}
            hint="0"
          />
        </div>
        <ImageField
          label="Файл документа"
          value={model.fileId}
          previewUrl=""
          onUpload={(fid) => patch('fileId', fid)}
        />
      </div>
    </div>
  );
}