import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { TextField, TextareaField, RepeatableList } from '../../components/admin/fields';
import { emptyEnergyPage } from '../../lib/energyPage';
import type { EnergyPageModel } from '../../lib/energyPage';
import { loadEnergyModel, saveEnergyModel } from '../../lib/energyPageService';
import { apiPublicEnergyArticles } from '../../lib/api';
import type { AdminPageListItem } from '../../lib/api';
import { ApiError } from '../../lib/api';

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

function CollapsibleCard({ title, subtitle, badge, defaultOpen = false, children }: {
  title: string; subtitle?: string; badge?: string; defaultOpen?: boolean; children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-gray-900/40 border border-white/10 rounded-2xl overflow-hidden">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full flex items-center gap-3 px-4 sm:px-5 py-3 text-left hover:bg-white/5 transition-colors">
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-2 flex-wrap">
            <span className="text-sm sm:text-base font-semibold text-white">{title}</span>
            {badge && <span className="px-2 py-0.5 bg-brand-500/10 border border-brand-500/30 text-brand-400 text-[10px] font-medium rounded-full">{badge}</span>}
          </span>
          {subtitle && <span className="block text-xs text-gray-500 mt-0.5">{subtitle}</span>}
        </span>
        <span className={`text-gray-400 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>▼</span>
      </button>
      {open && <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-1 border-t border-white/5 space-y-3">{children}</div>}
    </div>
  );
}

/** Селект выбора статьи energy-article по slug */
function ArticleSelect({
  value, articles, onChange, placeholder = '— выберите статью —',
}: {
  value: string;
  articles: AdminPageListItem[];
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-gray-950 border border-white/10 rounded-lg px-3 py-2 text-sm text-white"
    >
      <option value="">{placeholder}</option>
      {articles.map((a) => (
        <option key={a.slug} value={a.slug}>{a.title}</option>
      ))}
    </select>
  );
}

export default function AdminEnergyEfficiencyEditorPage() {
  const [model, setModel] = useState<EnergyPageModel>(emptyEnergyPage());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);
  const [allArticles, setAllArticles] = useState<AdminPageListItem[]>([]);

  const reload = useCallback(async () => {
    setLoading(true); setLoadError('');
    try {
      const m = await loadEnergyModel();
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

  // Список всех статей energy-article для выбора в блоках 2, 3, 4
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const list = await apiPublicEnergyArticles();
        if (alive) setAllArticles(list);
      } catch {
        /* список статей не критичен для редактирования страницы */
      }
    })();
    return () => { alive = false; };
  }, []);

  const patch = useCallback(<K extends keyof EnergyPageModel>(key: K, value: EnergyPageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value })); setDirty(true); setSaveState('idle');
  }, []);
  const patchNested = useCallback(<K extends keyof EnergyPageModel>(key: K, updater: (v: EnergyPageModel[K]) => EnergyPageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: updater(prev[key]) })); setDirty(true); setSaveState('idle');
  }, []);

  const doSave = async () => {
    setSaveState('saving'); setSaveError('');
    try {
      const saved = await saveEnergyModel(model, { publish: true });
      setModel(saved);
      setDirty(false);
      setSaveState('saved');
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  if (loading) return <div className="py-20 flex flex-col items-center gap-3 text-gray-400"><div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" /><p className="text-sm">Загрузка страницы «Энергоэффективность»…</p></div>;
  if (loadError) return <div className="py-20 flex flex-col items-center gap-4 max-w-md mx-auto text-center"><p className="text-red-400 text-sm">{loadError}</p><button onClick={() => void reload()} className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg px-5 py-2.5">Повторить загрузку</button></div>;

  const statusBadge = model.status === 'published' ? { text: 'Опубликована', cls: 'bg-green-500/10 border-green-500/30 text-green-400' }
    : model.status === 'draft' ? { text: 'Черновик', cls: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' }
    : model.status === 'archived' ? { text: 'В архиве', cls: 'bg-gray-500/10 border-gray-500/30 text-gray-400' }
    : { text: 'Ещё не создана', cls: 'bg-gray-500/10 border-gray-500/30 text-gray-400' };
 
  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Страницы</p>
          <h1 className="text-2xl font-bold text-white">Редактор страницы «Энергоэффективность»</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`px-2 py-0.5 border rounded-full text-[11px] font-medium ${statusBadge.cls}`}>{statusBadge.text}</span>
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-2">
          <button onClick={() => void doSave()} disabled={saveState === 'saving'} className="bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-5 py-2.5">
            {saveState === 'saving' ? 'Сохранение…' : 'Сохранить и опубликовать'}
          </button>
          {saveState === 'saved' && !dirty && <p className="text-xs text-green-400">✓ Сохранено{model.status === 'published' ? ' и опубликовано' : ''}</p>}
          {saveState === 'error' && <p className="text-xs text-red-400 max-w-xs text-right">{saveError}</p>}
        </div>
      </div>

      <div className="space-y-4">
        {/* 1. HERO */}
        <CollapsibleCard title="1. Первый экран (Hero)" badge="Hero">
          <TextField label="Плашка (бейдж)" value={model.heroBadge} onChange={(v) => patch('heroBadge', v)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок — первая часть" value={model.heroTitleFirst} onChange={(v) => patch('heroTitleFirst', v)} />
            <TextField label="Заголовок — выделенная часть" value={model.heroTitleAccent} onChange={(v) => patch('heroTitleAccent', v)} />
          </div>
          <TextareaField label="Абзац 1" value={model.heroText1} onChange={(v) => patch('heroText1', v)} rows={3} />
          <TextareaField label="Абзац 2" value={model.heroText2} onChange={(v) => patch('heroText2', v)} rows={3} />
          <RepeatableList title="Карточки-показатели" addLabel="Добавить карточку" onAdd={() => patchNested('heroStats', (arr) => [...arr, { value: '', label: '', iconId: '', iconUrl: '' }])}>
            {model.heroStats.map((stat, i) => (
              <SubBlock key={i} title={`Карточка ${i + 1}`}>
                <div className="grid sm:grid-cols-2 gap-3">
                  <TextField label="Значение" value={stat.value} onChange={(v) => patchNested('heroStats', (arr) => arr.map((s, idx) => (idx === i ? { ...s, value: v } : s)))} />
                  <TextField label="Подпись" value={stat.label} onChange={(v) => patchNested('heroStats', (arr) => arr.map((s, idx) => (idx === i ? { ...s, label: v } : s)))} />
                </div>
                <button type="button" onClick={() => patchNested('heroStats', (arr) => arr.filter((_, idx) => idx !== i))} className="text-xs text-gray-500 hover:text-red-400">Удалить карточку</button>
              </SubBlock>
            ))}
          </RepeatableList>
        </CollapsibleCard>

        {/* 2. СЕРТИФИКАЦИЯ — выбор статьи + сайдбар */}
        <CollapsibleCard title="2. Сертификация (статья + сайдбар)" badge="Блог">
          <SubBlock title="Статья блока «Сертификация»">
            <p className="text-xs text-gray-500 mb-2">Выберите готовую статью — её содержимое будет показано в блоке.</p>
            <ArticleSelect
              value={model.certCard.articleSlug}
              articles={allArticles}
              onChange={(v) => patch('certCard', { ...model.certCard, articleSlug: v })}
            />
            {allArticles.length === 0 && (
              <p className="text-xs text-gray-500">Статьи не загружены или ещё не созданы.</p>
            )}
          </SubBlock>
          <SubBlock title="Сайдбар: Популярное">
            <TextField label="Заголовок блока" value={model.popularTitle} onChange={(v) => patch('popularTitle', v)} />
            <RepeatableList title="Статьи" addLabel="Добавить статью" onAdd={() => patch('popularPosts', [...model.popularPosts, { title: '', views: '', category: '', link: '' }])}>
              {model.popularPosts.map((post, i) => (
                <SubBlock key={i} title={`Статья ${i + 1}`}>
                  <TextField label="Заголовок" value={post.title} onChange={(v) => patch('popularPosts', model.popularPosts.map((p, idx) => (idx === i ? { ...p, title: v } : p)))} />
                  <div className="grid sm:grid-cols-3 gap-3">
                    <TextField label="Просмотры" value={post.views} onChange={(v) => patch('popularPosts', model.popularPosts.map((p, idx) => (idx === i ? { ...p, views: v } : p)))} />
                    <TextField label="Категория" value={post.category} onChange={(v) => patch('popularPosts', model.popularPosts.map((p, idx) => (idx === i ? { ...p, category: v } : p)))} />
                    <TextField label="Ссылка" value={post.link} onChange={(v) => patch('popularPosts', model.popularPosts.map((p, idx) => (idx === i ? { ...p, link: v } : p)))} />
                  </div>
                </SubBlock>
              ))}
            </RepeatableList>
          </SubBlock>
          <SubBlock title="Сайдбар: Облако тегов">
            <TextField label="Заголовок блока" value={model.tagsTitle} onChange={(v) => patch('tagsTitle', v)} />
            <RepeatableList title="Теги" addLabel="Добавить тег" onAdd={() => patch('sidebarTags', [...model.sidebarTags, { name: '', count: '' }])}>
              {model.sidebarTags.map((tag, i) => (
                <div key={i} className="grid grid-cols-[2fr_1fr_auto] gap-2 items-center">
                  <input value={tag.name} onChange={(e) => patch('sidebarTags', model.sidebarTags.map((t, idx) => (idx === i ? { ...t, name: e.target.value } : t)))} placeholder="Название тега" className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white" />
                  <input value={tag.count} onChange={(e) => patch('sidebarTags', model.sidebarTags.map((t, idx) => (idx === i ? { ...t, count: e.target.value } : t)))} placeholder="Кол-во" className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white" />
                  <button type="button" onClick={() => patch('sidebarTags', model.sidebarTags.filter((_, idx) => idx !== i))} className="text-gray-500 hover:text-brand-400 text-sm px-1">✕</button>
                </div>
              ))}
            </RepeatableList>
          </SubBlock>
        </CollapsibleCard>

        {/* 3. ТЕХНОЛОГИЯ — выбор статьи */}
        <CollapsibleCard title="3. Технология" badge="Статья">
          <SubBlock title="Статья блока «Технология»">
            <p className="text-xs text-gray-500 mb-2">Выберите готовую статью — её содержимое будет показано в блоке.</p>
            <ArticleSelect
              value={model.techSection.articleSlug}
              articles={allArticles}
              onChange={(v) => patch('techSection', { ...model.techSection, articleSlug: v })}
            />
            {allArticles.length === 0 && (
              <p className="text-xs text-gray-500">Статьи не загружены или ещё не созданы.</p>
            )}
          </SubBlock>
        </CollapsibleCard>

        {/* 4. СТАТЬИ — только заголовок и подзаголовок слайдера */}
        <CollapsibleCard title="4. Статьи (слайдер)" badge="Статьи">
          <TextField label="Заголовок блока" value={model.newsTitle} onChange={(v) => patch('newsTitle', v)} />
          <TextareaField label="Подзаголовок" value={model.newsSubtitle} onChange={(v) => patch('newsSubtitle', v)} rows={2} />
        </CollapsibleCard>

        {/* 5. CTA */}
        <CollapsibleCard title="5. CTA" badge="CTA">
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
        </CollapsibleCard>
      </div>
    </div>
  );
}