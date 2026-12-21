import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AdminSectionCard, TextField, TextareaField, ImageField } from '../../components/admin/fields';
import { emptyStandardsPage, formatFileSize, formatFromMedia, titleFromOriginalName } from '../../lib/standardsPage';
import type { StandardsPageModel, StandardsDocument, StandardsGroup } from '../../lib/standardsPage';
import { loadStandardsModel, saveStandardsModel } from '../../lib/standardsPageService';
import { ApiError, apiUploadMedia, resolveApiUrl } from '../../lib/api';
import type { MediaRead } from '../../lib/api';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

function describeError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'Сессия истекла — войдите в админку заново.';
    if (e.status === 403) return 'Недостаточно прав для редактирования страниц.';
    return e.message;
  }
  return e instanceof Error ? e.message : 'Неизвестная ошибка запроса к серверу';
}

function SubBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-gray-900/60 border border-white/10 rounded-xl p-4">
      <p className="text-sm font-semibold text-gray-200 mb-3">{title}</p>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

/** Поле загрузки файла (не картинки): PDF, DWG, RFA и т.д. */
function FileField({
  label, value, previewName, previewSize, onUpload, required,
}: {
  label: string;
  value: string;
  previewName?: string;
  previewSize?: string;
  onUpload: (media: MediaRead) => void;
  required?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setBusy(true);
    setError('');
    try {
      const media = await apiUploadMedia(file, { alt: file.name });
      onUpload(media);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось загрузить файл');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }, [onUpload]);

  return (
    <div>
      <span className="block text-sm font-medium text-gray-300 mb-1.5">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </span>
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0 bg-gray-950 border border-white/10 rounded-lg px-3 py-2 text-xs text-white truncate">
          {previewName || <span className="text-gray-600">Файл не выбран</span>}
          {previewSize && <span className="text-gray-500 ml-2">{previewSize}</span>}
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="shrink-0 px-3 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-colors"
        >
          {busy ? 'Загрузка…' : value ? 'Заменить файл' : 'Загрузить файл'}
        </button>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
          }}
        />
      </div>
      {value && (
        <p className="mt-1 text-[11px] text-gray-500 truncate">file_id: {value}</p>
      )}
      {error && <p className="mt-1 text-[11px] text-red-400">{error}</p>}
    </div>
  );
}

export default function AdminStandardsEditorPage() {
  const [model, setModel] = useState<StandardsPageModel>(emptyStandardsPage());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadStandardsModel();
      setModel(m);
      setDirty(false);
      setSaveState('idle');
    } catch (e) {
      setLoadError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const patch = useCallback(<K extends keyof StandardsPageModel>(key: K, value: StandardsPageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  }, []);

  const doSave = async () => {
    // Валидация: у каждого документа должен быть title
    for (const d of model.documents) {
      if (d.url.trim() || d.fileId) {
        if (!d.title.trim()) {
          setSaveError('У каждого документа должно быть название.');
          setSaveState('error');
          return;
        }
      }
    }
    setSaveState('saving');
    setSaveError('');
    try {
      const saved = await saveStandardsModel(model, { publish: true });
      setModel(saved);
      setDirty(false);
      setSaveState('saved');
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-sm">Загрузка страницы «Нормативные документы»…</p>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="py-20 flex flex-col items-center gap-4 max-w-md mx-auto text-center">
        <p className="text-red-400 text-sm">{loadError}</p>
        <button onClick={() => void reload()} className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg px-5 py-2.5">
          Повторить загрузку
        </button>
      </div>
    );
  }

  const statusBadge = model.status === 'published'
    ? { text: 'Опубликована', cls: 'bg-green-500/10 border-green-500/30 text-green-400' }
    : model.status === 'draft'
      ? { text: 'Черновик', cls: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' }
      : model.status === 'archived'
        ? { text: 'В архиве', cls: 'bg-gray-500/10 border-gray-500/30 text-gray-400' }
        : { text: 'Ещё не создана', cls: 'bg-gray-500/10 border-gray-500/30 text-gray-400' };

  const updateDocument = (i: number, p: Partial<StandardsDocument>) =>
    patch('documents', model.documents.map((d, idx) => (idx === i ? { ...d, ...p } : d)));
  const removeDocument = (i: number) =>
    patch('documents', model.documents.filter((_, idx) => idx !== i));
  const addDocument = () =>
    patch('documents', [...model.documents, { fileId: '', title: '', format: '', size: '', url: '', iconId: '', iconUrl: '' }]);

  const onUploadDocFile = (i: number, media: MediaRead) => {
    updateDocument(i, {
      fileId: media.id,
      url: media.url,
      size: formatFileSize(media.size),
      format: formatFromMedia(media.original_name, media.mime),
      title: model.documents[i].title.trim() || titleFromOriginalName(media.original_name),
    });
  };

  const updateGroup = (i: number, p: Partial<StandardsGroup>) =>
    patch('groups', model.groups.map((g, idx) => (idx === i ? { ...g, ...p } : g)));
  const removeGroup = (i: number) =>
    patch('groups', model.groups.filter((_, idx) => idx !== i));
  const addGroup = () =>
    patch('groups', [...model.groups, { category: '', iconId: '', iconUrl: '', items: [''] }]);

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Страницы</p>
          <h1 className="text-2xl font-bold text-white">Редактор страницы «Нормативные документы»</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`px-2 py-0.5 border rounded-full text-[11px] font-medium ${statusBadge.cls}`}>{statusBadge.text}</span>
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <button
            onClick={() => void doSave()}
            disabled={saveState === 'saving'}
            className="bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-5 py-2.5"
          >
            {saveState === 'saving' ? 'Сохранение…' : 'Сохранить и опубликовать'}
          </button>
        </div>
      </div>
      {saveState === 'saved' && !dirty && (
        <p className="mb-4 text-xs text-green-400">✓ Сохранено{model.status === 'published' ? ' и опубликовано' : ''}</p>
      )}
      {saveState === 'error' && (
        <p className="mb-4 text-xs text-red-400">{saveError}</p>
      )}

      <div className="space-y-6">
        {/* 1. HERO */}
        <AdminSectionCard title="1. Hero-блок" subtitle="Верхняя секция страницы" badge="Hero">
          <TextField label="Плашка (бейдж)" value={model.heroBadge} onChange={(v) => patch('heroBadge', v)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок (обычная часть)" value={model.heroTitleFirst} onChange={(v) => patch('heroTitleFirst', v)} />
            <TextField label="Заголовок (акцентная часть)" value={model.heroTitleAccent} onChange={(v) => patch('heroTitleAccent', v)} />
          </div>
          <TextareaField label="Абзац 1" value={model.heroText1} onChange={(v) => patch('heroText1', v)} rows={3} />
          <TextareaField label="Абзац 2" value={model.heroText2} onChange={(v) => patch('heroText2', v)} rows={3} />
        </AdminSectionCard>

        {/* 2. ДОКУМЕНТЫ */}
        <AdminSectionCard title="2. Документы для скачивания" subtitle="Карточки документов" badge="Документы">
          <TextField label="Заголовок блока" value={model.docsTitle} onChange={(v) => patch('docsTitle', v)} />
          <TextField label="Подзаголовок" value={model.docsSubtitle} onChange={(v) => patch('docsSubtitle', v)} />
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <div className="space-y-4">
              {model.documents.map((d, i) => (
                <SubBlock key={i} title={`Документ ${i + 1}`}>
                  <FileField
                    label="Файл документа"
                    value={d.fileId}
                    previewName={d.url ? (d.url.split('/').pop() || '') : ''}
                    previewSize={d.size}
                    onUpload={(media) => onUploadDocFile(i, media)}
                  />
                  <TextField
                    label="Название документа"
                    value={d.title}
                    onChange={(v) => updateDocument(i, { title: v })}
                    hint="Обязательное поле — введите название"
                  />
                  <div className="grid sm:grid-cols-2 gap-3">
                    <TextField
                      label="Формат"
                      value={d.format}
                      onChange={(v) => updateDocument(i, { format: v })}
                      hint="Заполняется автоматически при загрузке файла"
                    />
                    <TextField
                      label="Размер"
                      value={d.size}
                      onChange={(v) => updateDocument(i, { size: v })}
                      hint="Заполняется автоматически при загрузке файла"
                    />
                  </div>
                  {d.url && (
                    <a
                      href={resolveApiUrl(d.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-brand-400 hover:text-brand-300"
                    >
                      Открыть файл ↗
                    </a>
                  )}
                  <ImageField
                    label="Иконка"
                    value={d.iconId}
                    previewUrl={d.iconUrl}
                    onUpload={(id, url) => updateDocument(i, { iconId: id, iconUrl: url })}
                  />
                  <button
                    type="button"
                    onClick={() => removeDocument(i)}
                    className="text-xs text-gray-500 hover:text-red-400"
                  >
                    Удалить документ
                  </button>
                </SubBlock>
              ))}
            </div>
            <button
              type="button"
              onClick={addDocument}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
            >
              <span className="text-base leading-none">+</span> Добавить документ
            </button>
          </div>
        </AdminSectionCard>

        {/* 3. ГРУППЫ СТАНДАРТОВ */}
        <AdminSectionCard title="3. Нормативно-техническая база" subtitle="Группы стандартов" badge="Стандарты">
          <TextField label="Заголовок блока" value={model.groupsTitle} onChange={(v) => patch('groupsTitle', v)} />
          <TextField label="Подзаголовок" value={model.groupsSubtitle} onChange={(v) => patch('groupsSubtitle', v)} />
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <div className="space-y-4">
              {model.groups.map((g, i) => (
                <SubBlock key={i} title={`Группа ${i + 1}`}>
                  <TextField label="Категория" value={g.category} onChange={(v) => updateGroup(i, { category: v })} />
                  <ImageField
                    label="Иконка"
                    value={g.iconId}
                    previewUrl={g.iconUrl}
                    onUpload={(id, url) => updateGroup(i, { iconId: id, iconUrl: url })}
                  />
                  <div>
                    <p className="text-xs text-gray-400 mb-1">Пункты</p>
                    <div className="space-y-2">
                      {g.items.map((item, j) => (
                        <div key={j} className="grid grid-cols-[1fr_auto] gap-2 items-center">
                          <input
                            value={item}
                            onChange={(e) => updateGroup(i, { items: g.items.map((x, idx) => (idx === j ? e.target.value : x)) })}
                            placeholder="Текст пункта"
                            className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => updateGroup(i, { items: g.items.filter((_, idx) => idx !== j) })}
                            className="text-gray-500 hover:text-brand-400 text-sm px-1"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => updateGroup(i, { items: [...g.items, ''] })}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
                    >
                      <span className="text-base leading-none">+</span> Добавить пункт
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeGroup(i)}
                    className="text-xs text-gray-500 hover:text-red-400"
                  >
                    Удалить группу
                  </button>
                </SubBlock>
              ))}
            </div>
            <button
              type="button"
              onClick={addGroup}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
            >
              <span className="text-base leading-none">+</span> Добавить группу
            </button>
          </div>
        </AdminSectionCard>
      </div>
    </div>
  );
}