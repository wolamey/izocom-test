// Редактор главной страницы сайта.
// Структура повторяет блоки HomePage.tsx: Hero-слайдер, Каталог, Области применения,
// Преимущества, Статистика, О компании, Производство, АПТС, Представительства, Заявка.
// Данные загружаются и сохраняются через Изоком Пласт API (конструктор страниц):
//   GET  /api/v1/public/pages/home + GET /api/v1/admin/pages/{id} — загрузка
//   POST/PATCH /api/v1/admin/pages                                — сохранение
//   POST /api/v1/admin/pages/{id}/publish                         — публикация
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { TextField, TextareaField, ImageField, RepeatableList } from '../../components/admin/fields';
import { emptyHomePage } from '../../lib/homePage';
import type { HomePageModel } from '../../lib/homePage';
import { loadHomeModel, saveHomeModel } from '../../lib/homePageService';
import { ApiError } from '../../lib/api';
import { Link } from 'react-router-dom';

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

/** Аккордеон-секция: по умолчанию свёрнута, видно название/бейдж/подзаголовок. */
function CollapsibleCard({
  title,
  subtitle,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-gray-900/40 border border-white/10 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-4 sm:px-5 py-3 text-left hover:bg-white/5 transition-colors"
      >
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-2 flex-wrap">
            <span className="text-sm sm:text-base font-semibold text-white">{title}</span>
         
          </span>
          {subtitle && <span className="block text-xs text-gray-500 mt-0.5">{subtitle}</span>}
        </span>
        <span className={`text-gray-400 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>
          ▼
        </span>
      </button>
      {open && <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-1 border-t border-white/5 space-y-3">{children}</div>}
    </div>
  );
}

const inputCls =
  'bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-brand-500/50';

export default function AdminHomePageEditor() {
  const [model, setModel] = useState<HomePageModel>(emptyHomePage());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);

  // ===== Загрузка данных с сервера =====
  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadHomeModel();
      setModel(m);
      setDirty(false);
      setSaveState('idle');
    } catch (e) {
      setLoadError(describeError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Универсальные мутации модели
  const patch = useCallback(<K extends keyof HomePageModel>(key: K, value: HomePageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  }, []);

  const patchNested = useCallback(
    <K extends keyof HomePageModel>(key: K, updater: (v: HomePageModel[K]) => HomePageModel[K]) => {
      setModel((prev) => ({ ...prev, [key]: updater(prev[key]) }));
      setDirty(true);
      setSaveState('idle');
    },
    [],
  );

  // ===== Блок 1. Hero-слайдер =====
  const updateSlide = (i: number, p: Partial<HomePageModel['slides'][number]>) =>
    patchNested('slides', (arr) => arr.map((s, idx) => (idx === i ? { ...s, ...p } : s)));
  const updateSlideStat = (i: number, j: number, p: Partial<{ value: string; label: string }>) =>
    patchNested('slides', (arr) =>
      arr.map((s, idx) => (idx === i ? { ...s, stats: s.stats.map((st, sj) => (sj === j ? { ...st, ...p } : st)) } : s)),
    );

  // ===== Блок 3. Области применения =====
  const updateArea = (i: number, p: Partial<HomePageModel['areas'][number]>) =>
    patchNested('areas', (arr) => arr.map((a, idx) => (idx === i ? { ...a, ...p } : a)));

  // ===== Блок 4. Преимущества =====
  const updateAdv = (i: number, p: Partial<HomePageModel['advantages']['items'][number]>) =>
    patch('advantages', { ...model.advantages, items: model.advantages.items.map((a, idx) => (idx === i ? { ...a, ...p } : a)) });

  // ===== Блок 5. Статистика =====
  const updateStat = (i: number, p: Partial<HomePageModel['stats']['items'][number]>) =>
    patch('stats', { ...model.stats, items: model.stats.items.map((s, idx) => (idx === i ? { ...s, ...p } : s)) });

  // ===== Блок 7. Производство =====
  const updateProductionItem = (i: number, text: string) =>
    patch('production', { ...model.production, list: model.production.list.map((t, idx) => (idx === i ? text : t)) });
  const updateProductionTile = (i: number, p: Partial<HomePageModel['production']['tiles'][number]>) =>
    patch('production', { ...model.production, tiles: model.production.tiles.map((t, idx) => (idx === i ? { ...t, ...p } : t)) });

  // ===== Блок 10. Заявка =====
  const updateCtaBenefit = (i: number, p: Partial<HomePageModel['cta']['benefits'][number]>) =>
    patch('cta', { ...model.cta, benefits: model.cta.benefits.map((b, idx) => (idx === i ? { ...b, ...p } : b)) });
  const updateCtaMiniStat = (i: number, p: Partial<HomePageModel['cta']['miniStats'][number]>) =>
    patch('cta', { ...model.cta, miniStats: model.cta.miniStats.map((s, idx) => (idx === i ? { ...s, ...p } : s)) });
const updateDealer = (i: number, p: Partial<HomePageModel['dealers']['items'][number]>) =>
  patch('dealers', { ...model.dealers, items: model.dealers.items.map((it, idx) => (idx === i ? { ...it, ...p } : it)) });
  // ===== Сохранение =====
  const doSave = async (publish: boolean) => {
    setSaveState('saving');
    setSaveError('');
    try {
      const saved = await saveHomeModel(model, { publish });
      setModel(saved);
      setDirty(false);
      setSaveState('saved');
    } catch (e) {
      setSaveError(describeError(e));
      setSaveState('error');
    }
  };

  const statusBadge = (() => {
    switch (model.status) {
      case 'published':
        return { text: 'Опубликована', cls: 'bg-green-500/10 border-green-500/30 text-green-400' };
      case 'draft':
        return { text: 'Черновик', cls: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' };
      case 'archived':
        return { text: 'В архиве', cls: 'bg-gray-500/10 border-gray-500/30 text-gray-400' };
      default:
        return { text: 'Ещё не создана на сервере', cls: 'bg-gray-500/10 border-gray-500/30 text-gray-400' };
    }
  })();

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
        <div className="w-8 h-8 border-2 border-brand-500/30 border-t-brand-500 rounded-full animate-spin" />
        <p className="text-sm">Загрузка главной страницы с сервера…</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="py-20 flex flex-col items-center gap-4 max-w-md mx-auto text-center">
        <p className="text-red-400 text-sm">{loadError}</p>
        <button
          onClick={() => void reload()}
          className="bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg px-5 py-2.5 transition-colors"
        >
          Повторить загрузку
        </button>
      </div>
    );
  }

  return (
    <div className="pb-10">
      {/* Шапка редактора — sticky, кнопки сохранения всегда на виду */}
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Страницы</p>
          <h1 className="text-2xl font-bold text-white">Редактор главной страницы</h1>
   
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`px-2 py-0.5 border rounded-full text-[11px] font-medium ${statusBadge.cls}`}>{statusBadge.text}</span>
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-2">
          <div className="flex gap-2">
                       <Link
                      to="/"
                      className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
                    >
                      Перейти на главную →
                    </Link>
            <button
              onClick={() => void doSave(true)}
              disabled={saveState === 'saving'}
              className="bg-green-600 hover:bg-green-700 active:bg-green-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-5 py-2.5 transition-colors shadow-lg shadow-green-600/20"
            >
              {saveState === 'saving' ? 'Сохранение…' : 'Сохранить и опубликовать'}
            </button>
          </div>
          {saveState === 'saved' && !dirty && (
            <p className="text-xs text-green-400">
              ✓ Сохранено на сервере{model.status === 'published' ? ' и опубликовано' : ''}
            </p>
          )}
          {saveState === 'error' && <p className="text-xs text-red-400 max-w-xs text-right">{saveError}</p>}
        </div>
      </div>

      <div className="space-y-4">
        {/* ==================== 1. HERO ==================== */}
        <CollapsibleCard
          title="1. Первый экран (Hero-слайдер)"
          subtitle="Верхний баннер с автоматической сменой слайдов"
          badge="Слайдер"
        >
          <RepeatableList addLabel="Добавить слайд" onAdd={() => patchNested('slides', (arr) => [...arr, emptyHomePage().slides[0]])}>
            {model.slides.map((slide, i) => (
              <SubBlock key={i} title={`Слайд ${i + 1}`}>
                <TextField label="Плашка (бейдж)" value={slide.badge} onChange={(v) => updateSlide(i, { badge: v })} />
                <TextField label="Заголовок" value={slide.title} onChange={(v) => updateSlide(i, { title: v })} />
                <TextField label="Подзаголовок" value={slide.subtitle} onChange={(v) => updateSlide(i, { subtitle: v })} />
                <TextareaField label="Описание" value={slide.description} onChange={(v) => updateSlide(i, { description: v })} rows={3} />
                <ImageField
                  label="Изображение слайда"
                  value={slide.imageId}
                  previewUrl={slide.imageUrl}
                  onUpload={(mediaId, url) => updateSlide(i, { imageId: mediaId, imageUrl: url })}
                />
                <div className="grid sm:grid-cols-2 gap-3">
                  <TextField label="Текст основной кнопки" value={slide.primaryButtonText} onChange={(v) => updateSlide(i, { primaryButtonText: v })} />
                  <TextField label="Ссылка основной кнопки" value={slide.primaryButtonLink} onChange={(v) => updateSlide(i, { primaryButtonLink: v })} hint="Абсолютный URL: https://..." />
                  <TextField label="Текст вторичной кнопки" value={slide.secondaryButtonText} onChange={(v) => updateSlide(i, { secondaryButtonText: v })} />
                  <TextField label="Ссылка вторичной кнопки" value={slide.secondaryButtonLink} onChange={(v) => updateSlide(i, { secondaryButtonLink: v })} hint="Абсолютный URL: https://..." />
                </div>
                <RepeatableList
                  title="Мини-статистика слайда (3 значения)"
                  addLabel="Добавить значение"
                  onAdd={() => updateSlide(i, { stats: [...slide.stats, { value: '', label: '' }] })}
                >
                  {slide.stats.map((stat, j) => (
                    <div key={j} className="grid grid-cols-[1fr_2fr_auto] gap-2 items-center">
                      <input value={stat.value} onChange={(e) => updateSlideStat(i, j, { value: e.target.value })} placeholder="Значение" className={inputCls} />
                      <input value={stat.label} onChange={(e) => updateSlideStat(i, j, { label: e.target.value })} placeholder="Подпись" className={inputCls} />
                      <button
                        type="button"
                        onClick={() => updateSlide(i, { stats: slide.stats.filter((_, sj) => sj !== j) })}
                        className="text-gray-500 hover:text-brand-400 text-sm px-1"
                        aria-label="Удалить"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </RepeatableList>
              </SubBlock>
            ))}
          </RepeatableList>
        </CollapsibleCard>

        {/* ==================== 2. КАТАЛОГ ==================== */}
        <CollapsibleCard
          title="2. Каталог на главной («Что производим»)"
          subtitle="Карточки категорий берутся из каталога API — здесь редактируются только заголовки блока"
        >
          <TextField label="Плашка (бейдж)" value={model.catalog.badge} onChange={(v) => patch('catalog', { ...model.catalog, badge: v })} />
          <TextField label="Заголовок" value={model.catalog.title} onChange={(v) => patch('catalog', { ...model.catalog, title: v })} />
          <TextareaField label="Подзаголовок" value={model.catalog.subtitle} onChange={(v) => patch('catalog', { ...model.catalog, subtitle: v })} rows={2} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст кнопки «Весь каталог»" value={model.catalog.buttonText} onChange={(v) => patch('catalog', { ...model.catalog, buttonText: v })} />
            <TextField label="Ссылка кнопки" value={model.catalog.buttonLink} onChange={(v) => patch('catalog', { ...model.catalog, buttonLink: v })} />
          </div>
        </CollapsibleCard>

        {/* ==================== 3. ОБЛАСТИ ПРИМЕНЕНИЯ ==================== */}
        <CollapsibleCard
          title="3. Области применения"
          subtitle="Интерактивный список отраслей с визуальной схемой справа"
          badge="Список"
        >
          <TextField label="Заголовок блока" value={model.areasTitle} onChange={(v) => patch('areasTitle', v)} />
          <TextareaField label="Подзаголовок" value={model.areasSubtitle} onChange={(v) => patch('areasSubtitle', v)} rows={2} />
          <TextField label="Подпись под схемой" value={model.areasCaption} onChange={(v) => patch('areasCaption', v)} />
          <RepeatableList
            title="Отрасли"
            addLabel="Добавить отрасль"
            onAdd={() => patchNested('areas', (arr) => [...arr, { title: '', desc: '', info: '', iconId: '', iconUrl: '' }])}
          >
            {model.areas.map((area, i) => (
              <SubBlock key={i} title={`Отрасль ${i + 1}`}>
                <TextField label="Название" value={area.title} onChange={(v) => updateArea(i, { title: v })} />
                <ImageField
                  label="Иконка отрасли"
                  value={area.iconId}
                  previewUrl={area.iconUrl}
                  onUpload={(mediaId, url) => updateArea(i, { iconId: mediaId, iconUrl: url })}
                />
                <TextareaField label="Краткое описание" value={area.desc} onChange={(v) => updateArea(i, { desc: v })} rows={2} />
                <TextareaField label="Всплывающая информация (при наведении)" value={area.info} onChange={(v) => updateArea(i, { info: v })} rows={2} />
                <button
                  type="button"
                  onClick={() => patchNested('areas', (arr) => arr.filter((_, ai) => ai !== i))}
                  className="text-xs text-gray-500 hover:text-red-400 transition-colors"
                >
                  Удалить отрасль
                </button>
              </SubBlock>
            ))}
          </RepeatableList>
        </CollapsibleCard>

        {/* ==================== 4. ПРЕИМУЩЕСТВА ==================== */}
        <CollapsibleCard
          title="4. Преимущества («Почему выбирают нас»)"
          subtitle="Аккордеон с раскрывающимися пунктами"
          badge="Аккордеон"
        >
          <TextField label="Плашка (бейдж)" value={model.advantages.badge} onChange={(v) => patch('advantages', { ...model.advantages, badge: v })} />
          <TextField label="Заголовок" value={model.advantages.title} onChange={(v) => patch('advantages', { ...model.advantages, title: v })} />
          <TextareaField label="Подзаголовок" value={model.advantages.subtitle} onChange={(v) => patch('advantages', { ...model.advantages, subtitle: v })} rows={2} />
          <RepeatableList
            title="Пункты преимуществ"
            addLabel="Добавить пункт"
            onAdd={() =>
              patch('advantages', {
                ...model.advantages,
                items: [...model.advantages.items, { title: '', desc: '', stat: '', statLabel: '', iconId: '', iconUrl: '' }],
              })
            }
          >
            {model.advantages.items.map((item, i) => (
              <SubBlock key={i} title={`Пункт ${i + 1}`}>
                <TextField label="Заголовок" value={item.title} onChange={(v) => updateAdv(i, { title: v })} />
                <ImageField
                  label="Иконка преимущества"
                  value={item.iconId}
                  previewUrl={item.iconUrl}
                  onUpload={(mediaId, url) => updateAdv(i, { iconId: mediaId, iconUrl: url })}
                />
                <TextareaField label="Описание" value={item.desc} onChange={(v) => updateAdv(i, { desc: v })} rows={3} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <TextField label="Число (крупная цифра)" value={item.stat} onChange={(v) => updateAdv(i, { stat: v })} />
                  <TextField label="Подпись к числу" value={item.statLabel} onChange={(v) => updateAdv(i, { statLabel: v })} />
                </div>
              </SubBlock>
            ))}
          </RepeatableList>
        </CollapsibleCard>

        {/* ==================== 5. ЦИФРЫ ==================== */}
        <CollapsibleCard
          title="5. Статистика («Цифры говорят сами за себя»)"
          subtitle="Сетка крупных показателей + CTA-плашка под ней"
          badge="Цифры"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок (первая часть)" value={model.stats.titleFirst} onChange={(v) => patch('stats', { ...model.stats, titleFirst: v })} />
            <TextField label="Заголовок (акцентная часть)" value={model.stats.titleAccent} onChange={(v) => patch('stats', { ...model.stats, titleAccent: v })} />
          </div>
          <TextareaField label="Подзаголовок" value={model.stats.subtitle} onChange={(v) => patch('stats', { ...model.stats, subtitle: v })} rows={2} />
          <RepeatableList
            title="Показатели"
            addLabel="Добавить показатель"
            onAdd={() => patch('stats', { ...model.stats, items: [...model.stats.items, { value: '', unit: '', label: '' }] })}
          >
            {model.stats.items.map((stat, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_2fr_auto] gap-2 items-center">
                <input value={stat.value} onChange={(e) => updateStat(i, { value: e.target.value })} placeholder="Значение" className={inputCls} />
                <input value={stat.unit} onChange={(e) => updateStat(i, { unit: e.target.value })} placeholder="Единица (п.м., %)" className={inputCls} />
                <input value={stat.label} onChange={(e) => updateStat(i, { label: e.target.value })} placeholder="Подпись" className={inputCls} />
                <button
                  type="button"
                  onClick={() => patch('stats', { ...model.stats, items: model.stats.items.filter((_, si) => si !== i) })}
                  className="text-gray-500 hover:text-brand-400 text-sm px-1 justify-self-start"
                  aria-label="Удалить"
                >
                  ✕
                </button>
              </div>
            ))}
          </RepeatableList>
          <div className="grid sm:grid-cols-3 gap-3">
            <TextField label="Текст CTA-плашки" value={model.stats.ctaText} onChange={(v) => patch('stats', { ...model.stats, ctaText: v })} />
            <TextField label="Текст кнопки" value={model.stats.ctaButtonText} onChange={(v) => patch('stats', { ...model.stats, ctaButtonText: v })} />
            <TextField label="Ссылка кнопки" value={model.stats.ctaButtonLink} onChange={(v) => patch('stats', { ...model.stats, ctaButtonLink: v })} />
          </div>
        </CollapsibleCard>

        {/* ==================== 6. О КОМПАНИИ ==================== */}
        <CollapsibleCard title="6. О компании" subtitle="Текстовый блок слева, видео YouTube справа">
          <TextField label="Плашка (бейдж)" value={model.about.badge} onChange={(v) => patch('about', { ...model.about, badge: v })} />
          <TextField label="Заголовок" value={model.about.title} onChange={(v) => patch('about', { ...model.about, title: v })} />
          <TextareaField label="Абзац 1" value={model.about.text1} onChange={(v) => patch('about', { ...model.about, text1: v })} rows={4} />
          <TextareaField label="Абзац 2" value={model.about.text2} onChange={(v) => patch('about', { ...model.about, text2: v })} rows={4} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст основной кнопки" value={model.about.primaryButtonText} onChange={(v) => patch('about', { ...model.about, primaryButtonText: v })} />
            <TextField label="Ссылка основной кнопки" value={model.about.primaryButtonLink} onChange={(v) => patch('about', { ...model.about, primaryButtonLink: v })} hint="Абсолютный URL: https://..." />
            <TextField label="Текст вторичной кнопки" value={model.about.secondaryButtonText} onChange={(v) => patch('about', { ...model.about, secondaryButtonText: v })} />
            <TextField label="Ссылка вторичной кнопки" value={model.about.secondaryButtonLink} onChange={(v) => patch('about', { ...model.about, secondaryButtonLink: v })} hint="Абсолютный URL: https://..." />
          </div>
          <TextField label="URL видео (YouTube embed)" value={model.about.videoUrl} onChange={(v) => patch('about', { ...model.about, videoUrl: v })} hint="https://www.youtube.com/embed/..." />
          <TextField label="Название видео (alt/title)" value={model.about.videoTitle} onChange={(v) => patch('about', { ...model.about, videoTitle: v })} />
        </CollapsibleCard>

        {/* ==================== 7. ПРОИЗВОДСТВО ==================== */}
        <CollapsibleCard title="7. Собственное производство" subtitle="Текст со списком пунктов и плитка показателей справа">
          <TextField label="Заголовок" value={model.production.title} onChange={(v) => patch('production', { ...model.production, title: v })} />
          <TextareaField label="Описание" value={model.production.text} onChange={(v) => patch('production', { ...model.production, text: v })} rows={4} />
          <RepeatableList
            title="Пункты списка (галочки)"
            addLabel="Добавить пункт"
            onAdd={() => patch('production', { ...model.production, list: [...model.production.list, ''] })}
          >
            {model.production.list.map((text, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto] gap-2 items-center">
                <input value={text} onChange={(e) => updateProductionItem(i, e.target.value)} placeholder="Текст пункта" className={inputCls} />
                <button
                  type="button"
                  onClick={() => patch('production', { ...model.production, list: model.production.list.filter((_, pi) => pi !== i) })}
                  className="text-gray-500 hover:text-brand-400 text-sm px-1"
                  aria-label="Удалить"
                >
                  ✕
                </button>
              </div>
            ))}
          </RepeatableList>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст ссылки «Подробнее о производстве»" value={model.production.linkText} onChange={(v) => patch('production', { ...model.production, linkText: v })} />
            <TextField label="Ссылка" value={model.production.linkUrl} onChange={(v) => patch('production', { ...model.production, linkUrl: v })} hint="Абсолютный URL: https://..." />
          </div>
          <RepeatableList
            title="Плитка показателей"
            addLabel="Добавить показатель"
            onAdd={() => patch('production', { ...model.production, tiles: [...model.production.tiles, { value: '', unit: '', label: '', iconId: '', iconUrl: '' }] })}
          >
            {model.production.tiles.map((tile, i) => (
              <SubBlock key={i} title={`Показатель ${i + 1}`}>
                <div className="grid sm:grid-cols-3 gap-3">
                  <input value={tile.value} onChange={(e) => updateProductionTile(i, { value: e.target.value })} placeholder="Значение" className={inputCls} />
                  <input value={tile.unit} onChange={(e) => updateProductionTile(i, { unit: e.target.value })} placeholder="Единица" className={inputCls} />
                  <input value={tile.label} onChange={(e) => updateProductionTile(i, { label: e.target.value })} placeholder="Подпись" className={inputCls} />
                </div>
                <ImageField
                  label="Иконка показателя"
                  value={tile.iconId}
                  previewUrl={tile.iconUrl}
                  onUpload={(mediaId, url) => updateProductionTile(i, { iconId: mediaId, iconUrl: url })}
                />
                <button
                  type="button"
                  onClick={() => patch('production', { ...model.production, tiles: model.production.tiles.filter((_, ti) => ti !== i) })}
                  className="text-xs text-gray-500 hover:text-red-400 transition-colors"
                >
                  Удалить показатель
                </button>
              </SubBlock>
            ))}
          </RepeatableList>
        </CollapsibleCard>

        {/* ==================== 8. АПТС ==================== */}
        <CollapsibleCard title="8. Членство в ассоциации (АПТС)" subtitle="Плашка с текстом, ссылкой и логотипом ассоциации">
          <TextField label="Плашка (бейдж)" value={model.apts.badge} onChange={(v) => patch('apts', { ...model.apts, badge: v })} />
          <TextareaField label="Заголовок" value={model.apts.title} onChange={(v) => patch('apts', { ...model.apts, title: v })} rows={2} />
          <TextareaField label="Текст" value={model.apts.text} onChange={(v) => patch('apts', { ...model.apts, text: v })} rows={3} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст ссылки" value={model.apts.linkText} onChange={(v) => patch('apts', { ...model.apts, linkText: v })} />
            <TextField label="URL ссылки" value={model.apts.linkUrl} onChange={(v) => patch('apts', { ...model.apts, linkUrl: v })} hint="Абсолютный URL: https://..." />
          </div>
          <ImageField
            label="Логотип ассоциации"
            value={model.apts.logoId}
            previewUrl={model.apts.logoUrl}
            onUpload={(mediaId, url) => patch('apts', { ...model.apts, logoId: mediaId, logoUrl: url })}
          />
          <TextareaField label="Подпись под логотипом" value={model.apts.logoCaption} onChange={(v) => patch('apts', { ...model.apts, logoCaption: v })} rows={2} />
        </CollapsibleCard>

        {/* ==================== 9. ПРЕДСТАВИТЕЛЬСТВА ==================== */}
  <CollapsibleCard title="9. Наши представительства" subtitle="Карточки представительств на главной">
  <TextField label="Плашка (бейдж)" value={model.dealers.badge} onChange={(v) => patch('dealers', { ...model.dealers, badge: v })} />
  <TextField label="Заголовок" value={model.dealers.title} onChange={(v) => patch('dealers', { ...model.dealers, title: v })} />
  <TextareaField label="Подзаголовок" value={model.dealers.subtitle} onChange={(v) => patch('dealers', { ...model.dealers, subtitle: v })} rows={2} />

  <RepeatableList
    title="Представительства"
    addLabel="Добавить представительство"
    onAdd={() => patch('dealers', { ...model.dealers, items: [...model.dealers.items, { name: '', description: '', phone: '', phone2: '', email: '', website: '', address: '', hours: '' }] })}
  >
    {model.dealers.items.map((it, i) => (
      <SubBlock key={i} title={`Представительство ${i + 1}`}>
        <TextField label="Название" value={it.name} onChange={(v) => updateDealer(i, { name: v })} />
        <TextareaField label="Описание" value={it.description} onChange={(v) => updateDealer(i, { description: v })} rows={2} />
        <div className="grid sm:grid-cols-2 gap-3">
          <TextField label="Телефон" value={it.phone} onChange={(v) => updateDealer(i, { phone: v })} />
          <TextField label="Телефон 2" value={it.phone2} onChange={(v) => updateDealer(i, { phone2: v })} />
          <TextField label="Email" value={it.email} onChange={(v) => updateDealer(i, { email: v })} />
          <TextField label="Сайт" value={it.website} onChange={(v) => updateDealer(i, { website: v })} hint="Абсолютный URL: https://..." />
        </div>
        <TextareaField label="Адрес" value={it.address} onChange={(v) => updateDealer(i, { address: v })} rows={2} />
        <TextField label="Часы работы" value={it.hours} onChange={(v) => updateDealer(i, { hours: v })} hint="например: Пн–Пт: 8:00 – 17:00" />
        <button
          type="button"
          onClick={() => patch('dealers', { ...model.dealers, items: model.dealers.items.filter((_, di) => di !== i) })}
          className="text-xs text-gray-500 hover:text-red-400 transition-colors"
        >
          Удалить представительство
        </button>
      </SubBlock>
    ))}
  </RepeatableList>
</CollapsibleCard>

        {/* ==================== 10. ЗАЯВКА ==================== */}
        <CollapsibleCard
          title="10. Блок заявки (CTA с формой)"
          subtitle="Текстовая часть слева; поля самой формы заявки — глобальные настройки"
          badge="CTA"
        >
          <TextField label="Плашка (бейдж)" value={model.cta.badge} onChange={(v) => patch('cta', { ...model.cta, badge: v })} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок (первая часть)" value={model.cta.titleFirst} onChange={(v) => patch('cta', { ...model.cta, titleFirst: v })} />
            <TextField label="Заголовок (акцентная часть)" value={model.cta.titleAccent} onChange={(v) => patch('cta', { ...model.cta, titleAccent: v })} />
          </div>
          <TextareaField label="Текст под заголовком" value={model.cta.text} onChange={(v) => patch('cta', { ...model.cta, text: v })} rows={3} />
          <RepeatableList
            title="Список преимуществ"
            addLabel="Добавить преимущество"
            onAdd={() => patch('cta', { ...model.cta, benefits: [...model.cta.benefits, { title: '', desc: '' }] })}
          >
            {model.cta.benefits.map((b, i) => (
              <SubBlock key={i} title={`Преимущество ${i + 1}`}>
                <TextField label="Заголовок" value={b.title} onChange={(v) => updateCtaBenefit(i, { title: v })} />
                <TextField label="Подпись" value={b.desc} onChange={(v) => updateCtaBenefit(i, { desc: v })} />
              </SubBlock>
            ))}
          </RepeatableList>
          <RepeatableList
            title="Мини-показатели"
            addLabel="Добавить показатель"
            onAdd={() => patch('cta', { ...model.cta, miniStats: [...model.cta.miniStats, { value: '', label: '' }] })}
          >
            {model.cta.miniStats.map((s, i) => (
              <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-2 items-center">
                <input value={s.value} onChange={(e) => updateCtaMiniStat(i, { value: e.target.value })} placeholder="Значение" className={inputCls} />
                <input value={s.label} onChange={(e) => updateCtaMiniStat(i, { label: e.target.value })} placeholder="Подпись" className={inputCls} />
                <button
                  type="button"
                  onClick={() => patch('cta', { ...model.cta, miniStats: model.cta.miniStats.filter((_, mi) => mi !== i) })}
                  className="text-gray-500 hover:text-brand-400 text-sm px-1"
                  aria-label="Удалить"
                >
                  ✕
                </button>
              </div>
            ))}
          </RepeatableList>
          <TextField label="Заголовок формы заявки" value={model.cta.formTitle} onChange={(v) => patch('cta', { ...model.cta, formTitle: v })} />
        </CollapsibleCard>
      </div>
    </div>
  );
}