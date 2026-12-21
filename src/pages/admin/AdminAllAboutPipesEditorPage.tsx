import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AdminSectionCard, TextField, TextareaField, ImageField } from '../../components/admin/fields';
import { emptyAboutPipesPage } from '../../lib/aboutPipesPage';
import type { AboutPipesPageModel } from '../../lib/aboutPipesPage';
import { loadAboutPipesModel, saveAboutPipesModel } from '../../lib/aboutPipesPageService';
import { listArticles } from '../../lib/articleService';
import { ApiError } from '../../lib/api';
import type { AdminPageListItem } from '../../lib/api';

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

export default function AdminAllAboutPipesEditorPage() {
  const [model, setModel] = useState<AboutPipesPageModel>(emptyAboutPipesPage());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [allArticles, setAllArticles] = useState<AdminPageListItem[]>([]);
  const [articlesLoading, setArticlesLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadAboutPipesModel();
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

  // Все статьи (энергоэффективность + трубы) для выбора в «Популярное»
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

  const patch = useCallback(<K extends keyof AboutPipesPageModel>(key: K, value: AboutPipesPageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  }, []);

  const doSave = async () => {
    setSaveState('saving');
    setSaveError('');
    try {
      const saved = await saveAboutPipesModel(model, { publish: true });
      setModel(saved);
      setDirty(false);
      setSaveState('saved');
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  // slug'и выбранных популярных статей (для чекбоксов)
  const selectedPopularSlugs = useMemo(
    () => new Set(model.popularItems.map((p) => p.slug).filter(Boolean)),
    [model.popularItems],
  );

  const togglePopular = (article: AdminPageListItem, checked: boolean) => {
    setModel((prev) => {
      const exists = prev.popularItems.some((p) => p.slug === article.slug);
      let next;
      if (checked && !exists) {
        next = [...prev.popularItems, { slug: article.slug, title: article.title, views: '', date: '' }];
      } else if (!checked && exists) {
        next = prev.popularItems.filter((p) => p.slug !== article.slug);
      } else {
        next = prev.popularItems;
      }
      return { ...prev, popularItems: next };
    });
    setDirty(true);
    setSaveState('idle');
  };

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-sm">Загрузка страницы «Всё о трубах»…</p>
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

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Статейные страницы</p>
          <h1 className="text-2xl font-bold text-white">Редактор страницы «Всё о трубах»</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`px-2 py-0.5 border rounded-full text-[11px] font-medium ${statusBadge.cls}`}>{statusBadge.text}</span>
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <Link
            to="/admin/pages/about-pipes/articles"
            className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
          >
            К статьям →
          </Link>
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
        <AdminSectionCard title="1. Hero-блок" subtitle="Верхняя секция страницы блога" badge="Hero">
<TextField label="Плашка (бейдж)" value={model.heroBadge} onChange={(v) => patch('heroBadge', v)} />
<TextField label="Заголовок" value={model.heroTitleFirst} onChange={(v) => patch('heroTitleFirst', v)} />
<TextareaField label="Описание страницы" value={model.heroText} onChange={(v) => patch('heroText', v)} rows={5} />          <ImageField
            label="Изображение справа"
            value={model.heroImageId}
            previewUrl={model.heroImage}
            onUpload={(id, url) => setModel((prev) => ({ ...prev, heroImageId: id, heroImage: url }))}
          />
          <TextField label="Alt-текст изображения" value={model.heroImageAlt} onChange={(v) => patch('heroImageAlt', v)} />
        </AdminSectionCard>

        {/* 2. СЕТКА СТАТЕЙ */}
        <AdminSectionCard title="2. Сетка статей" subtitle="Настройки отображения списка статей в блоге" badge="Лента">
          <TextField label="Текст кнопки «Показать ещё»" value={model.loadMoreText} onChange={(v) => patch('loadMoreText', v)} />
          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={model.loadMoreEnabled}
              onChange={(e) => patch('loadMoreEnabled', e.target.checked)}
              className="accent-brand-600"
            />
            Показывать кнопку «Показать ещё»
          </label>
          <TextField
            label="Статей на странице (пагинация)"
            value={model.articlesPerPage}
            onChange={(v) => patch('articlesPerPage', v)}
            hint="например: 9"
          />
        </AdminSectionCard>

        {/* 3. ПОПУЛЯРНОЕ — выбор статей чекбоксами */}
        <AdminSectionCard title="3. Сайдбар: «Популярное в блоге»" subtitle="Отметьте статьи, которые должны отображаться в блоке" badge="Сайдбар">
          <TextField label="Заголовок блока" value={model.popularTitle} onChange={(v) => patch('popularTitle', v)} />
          {articlesLoading ? (
            <div className="py-6 flex items-center gap-2 text-gray-400 text-sm">
              <div className="w-5 h-5 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
              Загрузка статей…
            </div>
          ) : allArticles.length === 0 ? (
            <p className="text-xs text-gray-500">Статей пока нет — создайте их в разделе «Статьи».</p>
          ) : (
            <div className="border border-white/10 rounded-xl divide-y divide-white/5 max-h-80 overflow-y-auto">
              {allArticles.map((a) => {
                const checked = selectedPopularSlugs.has(a.slug);
                const sectionLabel = a.template === 'about-pipes-article' ? 'Всё о трубах' : 'Энергоэффективность';
                return (
                  <label key={a.id} className="flex items-center gap-3 px-3 py-2 hover:bg-white/5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => togglePopular(a, e.target.checked)}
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
        </AdminSectionCard>

        {/* 4. НОВОСТИ */}
        <AdminSectionCard title="4. Сайдбар: «Последние новости»" subtitle="Мини-лента новостей" badge="Сайдбар">
          <TextField label="Заголовок блока" value={model.newsTitle} onChange={(v) => patch('newsTitle', v)} />
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <div className="space-y-3">
              {model.newsItems.map((n, i) => (
                <SubBlock key={i} title={`Новость ${i + 1}`}>
                  <TextField
                    label="Slug новости"
                    value={n.slug}
                    onChange={(v) => patch('newsItems', model.newsItems.map((x, idx) => (idx === i ? { ...x, slug: v } : x)))}
                    hint="из раздела /news/{slug}"
                  />
                  <TextField
                    label="Заголовок"
                    value={n.title}
                    onChange={(v) => patch('newsItems', model.newsItems.map((x, idx) => (idx === i ? { ...x, title: v } : x)))}
                  />
                  <ImageField
                    label="Изображение"
                    value={n.imageId}
                    previewUrl={n.image}
                    onUpload={(id, url) => patch('newsItems', model.newsItems.map((x, idx) => (idx === i ? { ...x, imageId: id, image: url } : x)))}
                  />
                  <button
                    type="button"
                    onClick={() => patch('newsItems', model.newsItems.filter((_, idx) => idx !== i))}
                    className="text-xs text-gray-500 hover:text-red-400"
                  >
                    Удалить новость
                  </button>
                </SubBlock>
              ))}
            </div>
            <button
              type="button"
              onClick={() => patch('newsItems', [...model.newsItems, { slug: '', title: '', imageId: '', image: '' }])}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
            >
              <span className="text-base leading-none">+</span> Добавить новость
            </button>
          </div>
        </AdminSectionCard>

        {/* 5. ТЕГИ */}
        <AdminSectionCard title="5. Сайдбар: «Облако тегов»" subtitle="Теги с весом для размера шрифта" badge="Сайдбар">
          <TextField label="Заголовок блока" value={model.tagsTitle} onChange={(v) => patch('tagsTitle', v)} />
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <div className="space-y-3">
              {model.tags.map((t, i) => (
                <div key={i} className="grid grid-cols-[2fr_1fr_auto] gap-2 items-center">
                  <input
                    value={t.name}
                    onChange={(e) => patch('tags', model.tags.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)))}
                    placeholder="Название тега"
                    className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-brand-500/50"
                  />
                  <input
                    value={t.count}
                    onChange={(e) => patch('tags', model.tags.map((x, idx) => (idx === i ? { ...x, count: e.target.value } : x)))}
                    placeholder="Вес"
                    className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-brand-500/50"
                  />
                  <button
                    type="button"
                    onClick={() => patch('tags', model.tags.filter((_, idx) => idx !== i))}
                    className="text-gray-500 hover:text-brand-400 text-sm px-1"
                    aria-label="Удалить"
                  >✕</button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => patch('tags', [...model.tags, { name: '', count: '' }])}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
            >
              <span className="text-base leading-none">+</span> Добавить тег
            </button>
          </div>
        </AdminSectionCard>

        {/* 6. CTA */}
        <AdminSectionCard title="6. CTA" subtitle="Финальный блок с кнопками" badge="CTA">
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок — первая часть" value={model.ctaTitleFirst} onChange={(v) => patch('ctaTitleFirst', v)} />
            <TextField label="Заголовок — выделенная часть" value={model.ctaTitleAccent} onChange={(v) => patch('ctaTitleAccent', v)} />
          </div>
          <TextareaField label="Текст под заголовком" value={model.ctaText} onChange={(v) => patch('ctaText', v)} rows={3} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст основной кнопки" value={model.ctaPrimaryButtonText} onChange={(v) => patch('ctaPrimaryButtonText', v)} />
            <TextField label="Ссылка основной кнопки" value={model.ctaPrimaryButtonLink} onChange={(v) => patch('ctaPrimaryButtonLink', v)} />
            <TextField label="Текст вторичной кнопки" value={model.ctaSecondaryButtonText} onChange={(v) => patch('ctaSecondaryButtonText', v)} />
            <TextField label="Ссылка вторичной кнопки" value={model.ctaSecondaryButtonLink} onChange={(v) => patch('ctaSecondaryButtonLink', v)} />
          </div>
        </AdminSectionCard>
      </div>
    </div>
  );
}