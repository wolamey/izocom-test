import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { TextField, TextareaField, ImageField, RepeatableList } from '../../components/admin/fields';
import {
  ARTICLE_SECTION_LABEL,
  ARTICLE_SECTION_PREFIX,
  emptyArticle,
  normalizeArticleSlug,
  slugFromTitle,
} from '../../lib/article';
import type { ArticleBlock, ArticleModel, ArticleSection } from '../../lib/article';
import { deleteArticle, loadArticle, saveArticle, listArticles } from '../../lib/articleService';
import { ApiError } from '../../lib/api';
import type { AdminPageListItem } from '../../lib/api';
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

const emptyParagraph = (): ArticleBlock => ({ type: 'paragraph', text: '' });
const emptyHeading = (): ArticleBlock => ({ type: 'heading', level: 2, text: '' });
const emptyImage = (): ArticleBlock => ({ type: 'image', imageId: '', imageUrl: '', alt: '', caption: '' });
const emptyQuote = (): ArticleBlock => ({ type: 'quote', text: '' });
const emptyLink = (): ArticleBlock => ({ type: 'link', label: '', url: '' });
const emptyList = (): ArticleBlock => ({ type: 'list', items: [''] });

function sectionFromPath(pathname: string): ArticleSection | null {
  if (pathname.startsWith('/admin/pages/about-pipes/articles')) return 'about-pipes';
  if (pathname.startsWith('/admin/pages/energy/articles')) return 'energy';
  return null;
}

export default function AdminEnergyArticleEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'create';
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const isSuperadmin = !!user?.roles?.includes('superadmin');

  const pathSection = sectionFromPath(location.pathname);
  const [model, setModel] = useState<ArticleModel>(emptyArticle(pathSection ?? 'energy'));
  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [slugPart, setSlugPart] = useState('');
  const [allArticles, setAllArticles] = useState<AdminPageListItem[]>([]);
  const [articlesLoading, setArticlesLoading] = useState(true);

  const reload = useCallback(async () => {
    if (isNew) {
      setModel(emptyArticle(pathSection ?? 'energy'));
      setSlugPart('');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadArticle(id!);
      setModel(m);
      setSlugPart(m.slug.replace(new RegExp(`^${ARTICLE_SECTION_PREFIX[m.section]}`), ''));
      setDirty(false);
      setSaveState('idle');
    } catch (e) {
      setLoadError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, [id, isNew, pathSection]);

  useEffect(() => { void reload(); }, [reload]);

  // Все статьи (энергоэффективность + трубы) для блока «Похожие статьи»
  useEffect(() => {
    let alive = true;
    (async () => {
      setArticlesLoading(true);
      try {
        const list = await listArticles();
        if (alive) setAllArticles(list);
      } catch {
        /* список статей не критичен для редактирования */
      } finally {
        if (alive) setArticlesLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const patch = <K extends keyof ArticleModel>(key: K, value: ArticleModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  };

  const addBlock = (b: ArticleBlock) => patch('blocks', [...model.blocks, b]);
  const updateBlock = <T extends ArticleBlock>(i: number, p: Partial<T>) =>
    patch('blocks', model.blocks.map((b, idx) => (idx === i ? ({ ...b, ...p } as ArticleBlock) : b)));
  const removeBlock = (i: number) => patch('blocks', model.blocks.filter((_, idx) => idx !== i));
  const moveBlock = (i: number, dir: -1 | 1) => {
    const next = [...model.blocks];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    patch('blocks', next);
  };

  const doSave = async (publish: boolean) => {
    setSaveState('saving');
    setSaveError('');
    try {
      const payload: ArticleModel = {
        ...model,
        slug: normalizeArticleSlug(model.slug || slugPart || slugFromTitle(model.title), model.section),
      };
      const saved = await saveArticle(payload, { publish });
      setModel(saved);
      setSlugPart(saved.slug.replace(new RegExp(`^${ARTICLE_SECTION_PREFIX[saved.section]}`), ''));
      setDirty(false);
      setSaveState('saved');
      if (isNew) {
        const base = saved.section === 'about-pipes' ? '/admin/pages/about-pipes/articles' : '/admin/pages/energy/articles';
        navigate(`${base}/${saved.pageId}`, { replace: true });
      }
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  const doDelete = async () => {
    if (!model.pageId) return;
    if (!window.confirm('Удалить статью навсегда? Восстановление невозможно.')) return;
    setSaveState('saving');
    setSaveError('');
    try {
      await deleteArticle(model);
      const base = model.section === 'about-pipes' ? '/admin/pages/about-pipes/articles' : '/admin/pages/energy/articles';
      navigate(base, { replace: true });
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  const selectedRelated = useMemo(
    () => new Set(model.relatedSlugs),
    [model.relatedSlugs],
  );

  const toggleRelated = (slug: string, checked: boolean) => {
    setModel((prev) => {
      const exists = prev.relatedSlugs.includes(slug);
      let next;
      if (checked && !exists) next = [...prev.relatedSlugs, slug];
      else if (!checked && exists) next = prev.relatedSlugs.filter((s) => s !== slug);
      else next = prev.relatedSlugs;
      return { ...prev, relatedSlugs: next };
    });
    setDirty(true);
    setSaveState('idle');
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-sm">Загрузка статьи…</p>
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

  const listPath = model.section === 'about-pipes' ? '/admin/pages/about-pipes/articles' : '/admin/pages/energy/articles';
  const publicBase = model.section === 'about-pipes' ? '/about-pipes' : '/energy';
  const publicSlug = model.slug.replace(new RegExp(`^${ARTICLE_SECTION_PREFIX[model.section]}`), '');
  const publicUrl = publicSlug ? `${publicBase}/${publicSlug}` : publicBase;

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">
            {ARTICLE_SECTION_LABEL[model.section]} · статьи
          </p>
          <h1 className="text-2xl font-bold text-white">{isNew ? 'Новая статья' : 'Редактирование статьи'}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {model.status !== 'missing' && (
              <span className={`px-2 py-0.5 border rounded-full text-[11px] font-medium ${
                model.status === 'published' ? 'bg-green-500/10 border-green-500/30 text-green-400'
                : model.status === 'draft' ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'
                : 'bg-gray-500/10 border-gray-500/30 text-gray-400'}`}>
                {model.status === 'published' ? 'Опубликована' : model.status === 'draft' ? 'Черновик' : 'В архиве'}
              </span>
            )}
            {model.pageId && <span className="text-[11px] text-gray-500">v{model.version}</span>}
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <Link
              to={listPath}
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
              onClick={() => void doSave(true)}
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
            <p className="text-xs text-green-400">✓ Сохранено{model.status === 'published' ? ' и опубликовано' : ''}</p>
          )}
          {saveState === 'error' && <p className="text-xs text-red-400 max-w-xs text-right">{saveError}</p>}
        </div>
      </div>

      <div className="space-y-6">
        {/* 1. Основное */}
        <SubBlock title="1. Основное">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-gray-400 mb-1">Раздел</p>
              <select
                value={model.section}
                disabled={!isNew}
                onChange={(e) => {
                  const sec = e.target.value as ArticleSection;
                  setModel((prev) => ({ ...prev, section: sec, category: ARTICLE_SECTION_LABEL[sec] }));
                  setDirty(true);
                }}
                className="w-full bg-gray-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white disabled:opacity-60"
              >
                <option value="energy">Энергоэффективность</option>
                <option value="about-pipes">Всё о трубах</option>
              </select>
            </div>
            <TextField
              label="Slug (URL)"
              value={slugPart}
              onChange={(v) => { setSlugPart(v); patch('slug', normalizeArticleSlug(v, model.section)); }}
              hint={`Только a-z, 0-9, дефис. Полный slug: ${ARTICLE_SECTION_PREFIX[model.section]}<slug>`}
            />
          </div>
          <TextField label="Категория" value={model.category} onChange={(v) => patch('category', v)} />
          <TextField label="Заголовок" value={model.title} onChange={(v) => patch('title', v)} />
          <TextareaField label="Анонс (краткое описание)" value={model.excerpt} onChange={(v) => patch('excerpt', v)} rows={3} />
        </SubBlock>

        {/* 2. Картинка и мета */}
        <SubBlock title="2. Картинка и мета">
          <ImageField
            label="Изображение статьи"
            value={model.imageId}
            previewUrl={model.imageUrl}
            onUpload={(id, url) => setModel((prev) => ({ ...prev, imageId: id, imageUrl: url }))}
          />
          <div className="grid sm:grid-cols-3 gap-3">
            <TextField label="Автор" value={model.author} onChange={(v) => patch('author', v)} />
            <TextField label="Просмотры" value={model.views} onChange={(v) => patch('views', v)} />
            <TextField label="Дата (ISO)" value={model.date} onChange={(v) => patch('date', v)} hint="2022-02-01" />
          </div>
        </SubBlock>

        {/* 3. Блочный контент */}
        <SubBlock title="3. Содержимое статьи (блочный редактор)">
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
                    onChange={(v) => updateBlock<Extract<ArticleBlock, { type: 'paragraph' }>>(i, { text: v })}
                    rows={3}
                  />
                )}

                {block.type === 'heading' && (
                  <>
                    <TextareaField
                      label="Текст заголовка"
                      value={block.text}
                      onChange={(v) => updateBlock<Extract<ArticleBlock, { type: 'heading' }>>(i, { text: v })}
                      rows={2}
                    />
                    <div>
                      <p className="text-xs text-gray-400 mb-1">Уровень</p>
                      <select
                        value={block.level}
                        onChange={(e) => updateBlock<Extract<ArticleBlock, { type: 'heading' }>>(i, { level: Number(e.target.value) as 2 | 3 })}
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
                      onUpload={(id, url) => updateBlock<Extract<ArticleBlock, { type: 'image' }>>(i, { imageId: id, imageUrl: url })}
                    />
                    <div className="grid sm:grid-cols-2 gap-3">
                      <TextField label="Alt-текст" value={block.alt} onChange={(v) => updateBlock<Extract<ArticleBlock, { type: 'image' }>>(i, { alt: v })} />
                      <TextField label="Подпись" value={block.caption} onChange={(v) => updateBlock<Extract<ArticleBlock, { type: 'image' }>>(i, { caption: v })} />
                    </div>
                  </>
                )}

                {block.type === 'quote' && (
                  <TextareaField
                    label="Текст цитаты"
                    value={block.text}
                    onChange={(v) => updateBlock<Extract<ArticleBlock, { type: 'quote' }>>(i, { text: v })}
                    rows={2}
                  />
                )}

                {block.type === 'link' && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    <TextField label="Текст ссылки" value={block.label} onChange={(v) => updateBlock<Extract<ArticleBlock, { type: 'link' }>>(i, { label: v })} />
                    <TextField label="URL" value={block.url} onChange={(v) => updateBlock<Extract<ArticleBlock, { type: 'link' }>>(i, { url: v })} hint="https://..." />
                  </div>
                )}

                {block.type === 'list' && (
                  <RepeatableList
                    title="Пункты списка"
                    addLabel="Добавить пункт"
                    onAdd={() => updateBlock<Extract<ArticleBlock, { type: 'list' }>>(i, { items: [...block.items, ''] })}
                  >
                    {block.items.map((item, j) => (
                      <div key={j} className="grid grid-cols-[1fr_auto] gap-2 items-center">
                        <input
                          value={item}
                          onChange={(e) => updateBlock<Extract<ArticleBlock, { type: 'list' }>>(i, { items: block.items.map((x, idx) => (idx === j ? e.target.value : x)) })}
                          placeholder="Пункт списка"
                          className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => updateBlock<Extract<ArticleBlock, { type: 'list' }>>(i, { items: block.items.filter((_, idx) => idx !== j) })}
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

        {/* 4. Теги */}
        <SubBlock title="4. Теги">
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

        {/* 5. Похожие статьи */}
        <SubBlock title="5. Похожие статьи">
          <p className="text-xs text-gray-500">
            Отметьте статьи, которые будут показаны в блоке «Похожие статьи» на странице этой статьи.
          </p>
          {articlesLoading ? (
            <div className="py-4 flex items-center gap-2 text-gray-400 text-sm">
              <div className="w-5 h-5 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
              Загрузка статей…
            </div>
          ) : allArticles.length === 0 ? (
            <p className="text-xs text-gray-500">Статей пока нет.</p>
          ) : (
            <div className="border border-white/10 rounded-xl divide-y divide-white/5 max-h-80 overflow-y-auto">
              {allArticles.map((a) => {
                const checked = selectedRelated.has(a.slug);
                const sectionLabel = a.template === 'about-pipes-article' ? 'Всё о трубах' : 'Энергоэффективность';
                return (
                  <label key={a.id} className="flex items-center gap-3 px-3 py-2 hover:bg-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => toggleRelated(a.slug, e.target.checked)}
                      className="accent-brand-600"
                    />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm text-white truncate">{a.title || '—'}</span>
                      <span className="block text-[11px] text-gray-500 font-mono truncate">{a.slug}</span>
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 shrink-0">
                      {sectionLabel}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </SubBlock>
      </div>
    </div>
  );
}