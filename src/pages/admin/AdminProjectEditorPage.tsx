import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { TextField, TextareaField, ImageField, RepeatableList } from '../../components/admin/fields';
import { emptyProject, normalizeProjectSlug, projectSlugFromTitle, stripProjectPrefix } from '../../lib/project';
import type { ProjectBlock, ProjectModel } from '../../lib/project';
import { deleteProject, loadProject, saveProject } from '../../lib/projectService';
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

function SubBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-gray-900/60 border border-white/10 rounded-xl p-4">
      <p className="text-sm font-semibold text-gray-200 mb-3">{title}</p>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

const emptyParagraph = (): ProjectBlock => ({ type: 'paragraph', text: '' });
const emptyHeading = (): ProjectBlock => ({ type: 'heading', level: 2, text: '' });
const emptyImage = (): ProjectBlock => ({ type: 'image', imageId: '', imageUrl: '', alt: '', caption: '' });
const emptyQuote = (): ProjectBlock => ({ type: 'quote', text: '' });
const emptyLink = (): ProjectBlock => ({ type: 'link', label: '', url: '' });
const emptyList = (): ProjectBlock => ({ type: 'list', items: [''] });

export default function AdminProjectEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'create';
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperadmin = !!user?.roles?.includes('superadmin');

  const [model, setModel] = useState<ProjectModel>(emptyProject());
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [slugPart, setSlugPart] = useState('');

  const reload = useCallback(async () => {
    if (isNew) {
      setModel(emptyProject());
      setSlugPart('');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadProject(id!);
      setModel(m);
      setSlugPart(stripProjectPrefix(m.slug));
      setDirty(false);
      setSaveState('idle');
    } catch (e) {
      setLoadError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => { void reload(); }, [reload]);

  const patch = <K extends keyof ProjectModel>(key: K, value: ProjectModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  };

  const addBlock = (b: ProjectBlock) => patch('blocks', [...model.blocks, b]);
  const updateBlock = <T extends ProjectBlock>(i: number, p: Partial<T>) =>
    patch('blocks', model.blocks.map((b, idx) => (idx === i ? ({ ...b, ...p } as ProjectBlock) : b)));
  const removeBlock = (i: number) => patch('blocks', model.blocks.filter((_, idx) => idx !== i));
  const moveBlock = (i: number, dir: -1 | 1) => {
    const next = [...model.blocks];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    patch('blocks', next);
  };

  const doSave = async () => {
    setSaveState('saving');
    setSaveError('');
    try {
      const payload: ProjectModel = {
        ...model,
        slug: normalizeProjectSlug(model.slug || slugPart || projectSlugFromTitle(model.title)),
      };
      const saved = await saveProject(payload);
      setModel(saved);
      setSlugPart(stripProjectPrefix(saved.slug));
      setDirty(false);
      setSaveState('saved');
      if (isNew) navigate(`/admin/pages/projects/items/${saved.pageId}`, { replace: true });
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  const doDelete = async () => {
    if (!model.pageId) return;
    if (!window.confirm('Удалить объект навсегда? Восстановление невозможно.')) return;
    setSaveState('saving');
    setSaveError('');
    try {
      await deleteProject(model);
      navigate('/admin/pages/projects/items', { replace: true });
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-sm">Загрузка объекта…</p>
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

  const publicSlug = stripProjectPrefix(model.slug);
  const publicUrl = publicSlug ? `/projects/${publicSlug}` : '/projects';

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Наши объекты</p>
          <h1 className="text-2xl font-bold text-white">{isNew ? 'Новый объект' : 'Редактирование объекта'}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {model.pageId && <span className="text-[11px] text-gray-500">v{model.version}</span>}
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <Link
              to="/admin/pages/projects/items"
              className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
            >
              ← К списку
            </Link>
            <Link
              to={publicUrl}
              className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
            >
              Перейти на страницу →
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
          {saveState === 'saved' && !dirty && (
            <p className="text-xs text-green-400">✓ Сохранено и опубликовано</p>
          )}
          {saveState === 'error' && <p className="text-xs text-red-400 max-w-xs text-right">{saveError}</p>}
        </div>
      </div>

      <div className="space-y-6">
        {/* 1. Основное */}
        <SubBlock title="1. Основное">
          <TextField
            label="Slug (URL)"
            value={slugPart}
            onChange={(v) => { setSlugPart(v); patch('slug', normalizeProjectSlug(v)); }}
            hint="Только a-z, 0-9, дефис. Полный slug: projects-<slug>"
          />
          <TextField label="Заголовок" value={model.title} onChange={(v) => patch('title', v)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Категория" value={model.category} onChange={(v) => patch('category', v)} />
            <TextField label="Дата" value={model.date} onChange={(v) => patch('date', v)} hint="" />
          </div>
          <TextareaField label="Краткое описание (intro)" value={model.intro} onChange={(v) => patch('intro', v)} rows={3} />
        </SubBlock>

        {/* 2. Обложка */}
        <SubBlock title="2. Обложка">
          <ImageField
            label="Изображение объекта"
            value={model.imageId}
            previewUrl={model.imageUrl}
            onUpload={(id, url) => setModel((prev) => ({ ...prev, imageId: id, imageUrl: url }))}
          />
        </SubBlock>

        {/* 3. Блочный контент */}
        <SubBlock title="3. Содержимое (блочный редактор)">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => addBlock(emptyParagraph())} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs rounded-lg">+ Абзац</button>
            <button type="button" onClick={() => addBlock(emptyHeading())} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs rounded-lg">+ Заголовок</button>
            <button type="button" onClick={() => addBlock(emptyImage())} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs rounded-lg">+ Изображение</button>
            <button type="button" onClick={() => addBlock(emptyQuote())} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs rounded-lg">+ Цитата</button>
            <button type="button" onClick={() => addBlock(emptyLink())} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs rounded-lg">+ Ссылка</button>
            <button type="button" onClick={() => addBlock(emptyList())} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs rounded-lg">+ Список</button>
          </div>

          <div className="space-y-3">
            {model.blocks.map((block, i) => (
              <SubBlock key={i} title={`Блок ${i + 1} — ${block.type}`}>
                <div className="flex gap-2">
                  <button type="button" onClick={() => moveBlock(i, -1)} disabled={i === 0} className="text-xs text-gray-400 hover:text-brand-400 disabled:opacity-30">↑</button>
                  <button type="button" onClick={() => moveBlock(i, 1)} disabled={i === model.blocks.length - 1} className="text-xs text-gray-400 hover:text-brand-400 disabled:opacity-30">↓</button>
                  <button type="button" onClick={() => removeBlock(i)} className="text-xs text-gray-500 hover:text-red-400 ml-auto">✕ Удалить блок</button>
                </div>

                {block.type === 'paragraph' && (
                  <TextareaField
                    label="Текст абзаца"
                    value={block.text}
                    onChange={(v) => updateBlock<Extract<ProjectBlock, { type: 'paragraph' }>>(i, { text: v })}
                    rows={3}
                  />
                )}

                {block.type === 'heading' && (
                  <>
                    <TextareaField
                      label="Текст заголовка"
                      value={block.text}
                      onChange={(v) => updateBlock<Extract<ProjectBlock, { type: 'heading' }>>(i, { text: v })}
                      rows={2}
                    />
                    <div>
                      <p className="text-xs text-gray-400 mb-1">Уровень</p>
                      <select
                        value={block.level}
                        onChange={(e) => updateBlock<Extract<ProjectBlock, { type: 'heading' }>>(i, { level: Number(e.target.value) as 2 | 3 })}
                        className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white"
                      >
                        <option value={2}>H2</option>
                        <option value={3}>H3</option>
                      </select>
                    </div>
                  </>
                )}

                {block.type === 'image' && (
                  <>
                    <ImageField
                      label="Изображение"
                      value={block.imageId}
                      previewUrl={block.imageUrl}
                      onUpload={(id, url) => updateBlock<Extract<ProjectBlock, { type: 'image' }>>(i, { imageId: id, imageUrl: url })}
                    />
                    <div className="grid sm:grid-cols-2 gap-3">
                      <TextField label="Alt-текст" value={block.alt} onChange={(v) => updateBlock<Extract<ProjectBlock, { type: 'image' }>>(i, { alt: v })} />
                      <TextField label="Подпись" value={block.caption} onChange={(v) => updateBlock<Extract<ProjectBlock, { type: 'image' }>>(i, { caption: v })} />
                    </div>
                  </>
                )}

                {block.type === 'quote' && (
                  <TextareaField
                    label="Текст цитаты"
                    value={block.text}
                    onChange={(v) => updateBlock<Extract<ProjectBlock, { type: 'quote' }>>(i, { text: v })}
                    rows={2}
                  />
                )}

                {block.type === 'link' && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    <TextField label="Текст ссылки" value={block.label} onChange={(v) => updateBlock<Extract<ProjectBlock, { type: 'link' }>>(i, { label: v })} />
                    <TextField label="URL" value={block.url} onChange={(v) => updateBlock<Extract<ProjectBlock, { type: 'link' }>>(i, { url: v })} hint="https://..." />
                  </div>
                )}

                {block.type === 'list' && (
                  <RepeatableList
                    title="Пункты списка"
                    addLabel="Добавить пункт"
                    onAdd={() => updateBlock<Extract<ProjectBlock, { type: 'list' }>>(i, { items: [...block.items, ''] })}
                  >
                    {block.items.map((item, j) => (
                      <div key={j} className="grid grid-cols-[1fr_auto] gap-2 items-center">
                        <input
                          value={item}
                          onChange={(e) => updateBlock<Extract<ProjectBlock, { type: 'list' }>>(i, { items: block.items.map((x, idx) => (idx === j ? e.target.value : x)) })}
                          placeholder="Пункт списка"
                          className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => updateBlock<Extract<ProjectBlock, { type: 'list' }>>(i, { items: block.items.filter((_, idx) => idx !== j) })}
                          className="text-gray-500 hover:text-brand-400 text-sm px-1"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </RepeatableList>
                )}
              </SubBlock>
            ))}
          </div>
        </SubBlock>
      </div>
    </div>
  );
}