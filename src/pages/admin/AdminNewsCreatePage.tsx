import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { TextField, TextareaField, ImageField, RepeatableList } from '../../components/admin/fields';
import { emptyAdminNews, newsSlugFromTitle, normalizeNewsSlug } from '../../lib/newsAdmin';
import type { AdminNewsItem, NewsBlock } from '../../lib/newsAdmin';
import { createAdminNews, deleteAdminNews, listAdminNews, loadAdminNews, updateAdminNews } from '../../lib/newsAdminService';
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

const emptyParagraph = (): NewsBlock => ({ type: 'paragraph', text: '' });
const emptyHeading = (): NewsBlock => ({ type: 'heading', level: 2, text: '' });
const emptyImage = (): NewsBlock => ({ type: 'image', imageId: '', imageUrl: '', alt: '', caption: '' });
const emptyQuote = (): NewsBlock => ({ type: 'quote', text: '' });
const emptyLink = (): NewsBlock => ({ type: 'link', label: '', url: '' });
const emptyList = (): NewsBlock => ({ type: 'list', items: [''] });

export default function AdminNewsCreatePage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'create';
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuperadmin = !!user?.roles?.includes('superadmin');

  const [model, setModel] = useState<AdminNewsItem>(emptyAdminNews());
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [slugPart, setSlugPart] = useState('');
  const [allNews, setAllNews] = useState<AdminNewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(true);

  const reload = useCallback(async () => {
    if (isNew) {
      setModel(emptyAdminNews());
      setSlugPart('');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadAdminNews(id!);
      setModel(m);
      setSlugPart(m.slug);
      setDirty(false);
      setSaveState('idle');
    } catch (e) {
      setLoadError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useEffect(() => { void reload(); }, [reload]);

  // Список всех новостей для «Читайте также»
  useEffect(() => {
    let alive = true;
    (async () => {
      setNewsLoading(true);
      try {
        const list = await listAdminNews();
        if (alive) setAllNews(list);
      } catch { /* не критично */ }
      finally { if (alive) setNewsLoading(false); }
    })();
    return () => { alive = false; };
  }, []);

  const patch = <K extends keyof AdminNewsItem>(key: K, value: AdminNewsItem[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  };

  const addBlock = (b: NewsBlock) => patch('blocks', [...model.blocks, b]);
  const updateBlock = <T extends NewsBlock>(i: number, p: Partial<T>) =>
    patch('blocks', model.blocks.map((b, idx) => (idx === i ? ({ ...b, ...p } as NewsBlock) : b)));
  const removeBlock = (i: number) => patch('blocks', model.blocks.filter((_, idx) => idx !== i));
  const moveBlock = (i: number, dir: -1 | 1) => {
    const next = [...model.blocks];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    patch('blocks', next);
  };

  const toggleRelated = (newsId: string, checked: boolean) => {
    setModel((prev) => {
      const exists = prev.relatedIds.includes(newsId);
      let next;
      if (checked && !exists) next = [...prev.relatedIds, newsId];
      else if (!checked && exists) next = prev.relatedIds.filter((x) => x !== newsId);
      else next = prev.relatedIds;
      return { ...prev, relatedIds: next };
    });
    setDirty(true);
    setSaveState('idle');
  };

  const doSave = async () => {
    setSaveState('saving');
    setSaveError('');
    try {
      const payload: AdminNewsItem = {
        ...model,
        slug: normalizeNewsSlug(model.slug || slugPart || newsSlugFromTitle(model.title)),
      };
      const saved = isNew ? await createAdminNews(payload) : await updateAdminNews(payload);
      setModel(saved);
      setSlugPart(saved.slug);
      setDirty(false);
      setSaveState('saved');
      if (isNew) navigate(`/admin/news/${saved.id}`, { replace: true });
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  const doDelete = async () => {
    if (!model.id) return;
    if (!window.confirm('Удалить новость навсегда? Восстановление невозможно.')) return;
    setSaveState('saving');
    setSaveError('');
    try {
      await deleteAdminNews(model);
      navigate('/admin/news/list', { replace: true });
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-sm">Загрузка новости…</p>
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

  const selectedRelated = new Set(model.relatedIds);

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Новости</p>
          <h1 className="text-2xl font-bold text-white">{isNew ? 'Новая новость' : 'Редактирование новости'}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {model.id && <span className="text-[11px] text-gray-500">v{model.version}</span>}
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <Link
            to="/admin/news/list"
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

      <div className="space-y-6">
        {/* 1. Основное */}
        <SubBlock title="1. Основное">
          <TextField
            label="Slug (URL)"
            value={slugPart}
            onChange={(v) => { setSlugPart(v); patch('slug', normalizeNewsSlug(v)); }}
            hint="Только a-z, 0-9, дефис"
          />
          <TextField label="Заголовок" value={model.title} onChange={(v) => patch('title', v)} />
          <TextareaField label="Краткое описание (excerpt)" value={model.excerpt} onChange={(v) => patch('excerpt', v)} rows={3} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Категория" value={model.category} onChange={(v) => patch('category', v)} />
            <TextField label="Автор" value={model.author} onChange={(v) => patch('author', v)} />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Просмотры" value={model.views} onChange={(v) => patch('views', v)} />
            <TextField label="Дата (ISO)" value={model.date} onChange={(v) => patch('date', v)} hint="2026-12-23" />
          </div>
          <RepeatableList
            title="Теги"
            addLabel="Добавить тег"
            onAdd={() => patch('tags', [...model.tags, ''])}
          >
            {model.tags.map((tag, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto] gap-2 items-center">
                <input
                  value={tag}
                  onChange={(e) => patch('tags', model.tags.map((t, idx) => (idx === i ? e.target.value : t)))}
                  placeholder="Название тега"
                  className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => patch('tags', model.tags.filter((_, idx) => idx !== i))}
                  className="text-gray-500 hover:text-brand-400 text-sm px-1"
                >
                  ✕
                </button>
              </div>
            ))}
          </RepeatableList>
        </SubBlock>

        {/* 2. Обложка */}
        <SubBlock title="2. Обложка">
          <ImageField
            label="Обложка новости"
            value={model.coverId}
            previewUrl={model.coverUrl}
            onUpload={(id, url) => setModel((prev) => ({ ...prev, coverId: id, coverUrl: url }))}
          />
        </SubBlock>

        {/* 3. Блочный контент */}
        <SubBlock title="3. Содержимое новости (блочный редактор)">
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
                    onChange={(v) => updateBlock<Extract<NewsBlock, { type: 'paragraph' }>>(i, { text: v })}
                    rows={3}
                  />
                )}

                {block.type === 'heading' && (
                  <>
                    <TextareaField
                      label="Текст заголовка"
                      value={block.text}
                      onChange={(v) => updateBlock<Extract<NewsBlock, { type: 'heading' }>>(i, { text: v })}
                      rows={2}
                    />
                    <div>
                      <p className="text-xs text-gray-400 mb-1">Уровень</p>
                      <select
                        value={block.level}
                        onChange={(e) => updateBlock<Extract<NewsBlock, { type: 'heading' }>>(i, { level: Number(e.target.value) as 2 | 3 })}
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
                      onUpload={(id, url) => updateBlock<Extract<NewsBlock, { type: 'image' }>>(i, { imageId: id, imageUrl: url })}
                    />
                    <div className="grid sm:grid-cols-2 gap-3">
                      <TextField label="Alt-текст" value={block.alt} onChange={(v) => updateBlock<Extract<NewsBlock, { type: 'image' }>>(i, { alt: v })} />
                      <TextField label="Подпись" value={block.caption} onChange={(v) => updateBlock<Extract<NewsBlock, { type: 'image' }>>(i, { caption: v })} />
                    </div>
                  </>
                )}

                {block.type === 'quote' && (
                  <TextareaField
                    label="Текст цитаты"
                    value={block.text}
                    onChange={(v) => updateBlock<Extract<NewsBlock, { type: 'quote' }>>(i, { text: v })}
                    rows={2}
                  />
                )}

                {block.type === 'link' && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    <TextField label="Текст ссылки" value={block.label} onChange={(v) => updateBlock<Extract<NewsBlock, { type: 'link' }>>(i, { label: v })} />
                    <TextField label="URL" value={block.url} onChange={(v) => updateBlock<Extract<NewsBlock, { type: 'link' }>>(i, { url: v })} hint="https://..." />
                  </div>
                )}

                {block.type === 'list' && (
                  <RepeatableList
                    title="Пункты списка"
                    addLabel="Добавить пункт"
                    onAdd={() => updateBlock<Extract<NewsBlock, { type: 'list' }>>(i, { items: [...block.items, ''] })}
                  >
                    {block.items.map((item, j) => (
                      <div key={j} className="grid grid-cols-[1fr_auto] gap-2 items-center">
                        <input
                          value={item}
                          onChange={(e) => updateBlock<Extract<NewsBlock, { type: 'list' }>>(i, { items: block.items.map((x, idx) => (idx === j ? e.target.value : x)) })}
                          placeholder="Пункт списка"
                          className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => updateBlock<Extract<NewsBlock, { type: 'list' }>>(i, { items: block.items.filter((_, idx) => idx !== j) })}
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

        {/* 4. Читайте также */}
        <SubBlock title="4. Читайте также (похожие новости)">
          <p className="text-xs text-gray-500">Отметьте новости, которые должны отображаться в блоке «Читайте также».</p>
          {newsLoading ? (
            <div className="py-4 flex items-center gap-2 text-gray-400 text-sm">
              <div className="w-5 h-5 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
              Загрузка новостей…
            </div>
          ) : allNews.length === 0 ? (
            <p className="text-xs text-gray-500">Новостей пока нет.</p>
          ) : (
            <div className="border border-white/10 rounded-xl divide-y divide-white/5 max-h-80 overflow-y-auto">
              {allNews.filter((n) => n.id !== model.id).map((n) => (
                <label key={n.id} className="flex items-center gap-3 px-3 py-2 hover:bg-white/5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedRelated.has(n.id)}
                    onChange={(e) => toggleRelated(n.id, e.target.checked)}
                    className="accent-brand-600"
                  />
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm text-white truncate">{n.title || '—'}</span>
                    <span className="block text-[11px] text-gray-500 font-mono truncate">{n.slug}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </SubBlock>
      </div>
    </div>
  );
}