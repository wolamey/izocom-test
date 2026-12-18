// Редактор страницы «О компании».
// Структура повторяет блоки AboutPage.tsx: Hero, Принципы, Производственный процесс,
// Сертификация, Корпоративная презентация, CTA.
// Данные загружаются и сохраняются через Изоком Пласт API (конструктор страниц):
//   GET  /api/v1/public/pages/about + GET /api/v1/admin/pages/{id} — загрузка
//   POST/PATCH /api/v1/admin/pages                                — сохранение
//   POST /api/v1/admin/pages/{id}/publish                         — публикация
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { TextField, TextareaField, ImageField, RepeatableList } from '../../components/admin/fields';
import { emptyAboutPage } from '../../lib/aboutPage';
import type { AboutPageModel } from '../../lib/aboutPage';
import { loadAboutModel, saveAboutModel } from '../../lib/aboutPageService';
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
            {badge && (
              <span className="px-2 py-0.5 bg-brand-500/10 border border-brand-500/30 text-brand-400 text-[10px] font-medium rounded-full">
                {badge}
              </span>
            )}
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

export default function AdminAboutPageEditor() {
  const [model, setModel] = useState<AboutPageModel>(emptyAboutPage());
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
      const m = await loadAboutModel();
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
  const patch = useCallback(<K extends keyof AboutPageModel>(key: K, value: AboutPageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  }, []);

  const patchNested = useCallback(
    <K extends keyof AboutPageModel>(key: K, updater: (v: AboutPageModel[K]) => AboutPageModel[K]) => {
      setModel((prev) => ({ ...prev, [key]: updater(prev[key]) }));
      setDirty(true);
      setSaveState('idle');
    },
    [],
  );

  // ===== Блок 1. Hero =====
  const updateHeroStat = (i: number, p: Partial<AboutPageModel['heroStats'][number]>) =>
    patchNested('heroStats', (arr) => arr.map((s, idx) => (idx === i ? { ...s, ...p } : s)));

  // ===== Блок 2. Наши принципы =====
  const updateValue = (i: number, p: Partial<AboutPageModel['values'][number]>) =>
    patchNested('values', (arr) => arr.map((v, idx) => (idx === i ? { ...v, ...p } : v)));

  // ===== Блок 3. Производственный процесс =====
  const updateStep = (i: number, p: Partial<AboutPageModel['steps'][number]>) =>
    patchNested('steps', (arr) => arr.map((s, idx) => (idx === i ? { ...s, ...p } : s)));

  // ===== Блок 4. Сертификация =====
  const updateCertItem = (i: number, text: string) =>
    patchNested('certItems', (arr) => arr.map((it, idx) => (idx === i ? text : it)));

  // ===== Блок 5. Презентация =====
  const updateSlide = (i: number, p: Partial<AboutPageModel['slides'][number]>) =>
    patchNested('slides', (arr) => arr.map((s, idx) => (idx === i ? { ...s, ...p } : s)));

  // ===== Сохранение (сразу публикуем, черновик не показываем) =====
  const doSave = async () => {
    setSaveState('saving');
    setSaveError('');
    try {
      const saved = await saveAboutModel(model, { publish: true });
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
        <p className="text-sm">Загрузка страницы «О компании» с сервера…</p>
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
      {/* Шапка редактора — sticky */}
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Страницы</p>
          <h1 className="text-2xl font-bold text-white">Редактор страницы «О компании»</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`px-2 py-0.5 border rounded-full text-[11px] font-medium ${statusBadge.cls}`}>{statusBadge.text}</span>
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex  items-end gap-2">
                    <Link
                      to="/about"
                      className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
                    >
                      Перейти на страницу →
                    </Link>
          <button
            onClick={() => void doSave()}
            disabled={saveState === 'saving'}
            className="bg-green-600 hover:bg-green-700 active:bg-green-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-5 py-2.5 transition-colors shadow-lg shadow-green-600/20"
          >
            {saveState === 'saving' ? 'Сохранение…' : 'Сохранить и опубликовать'}
          </button>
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
          title="1. Первый экран (Hero)"
          subtitle="Заголовок страницы, описание компании и мини-показатели справа"
          badge="Hero"
        >
          <TextField label="Плашка (бейдж)" value={model.heroBadge} onChange={(v) => patch('heroBadge', v)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок — первая часть" value={model.heroTitleFirst} onChange={(v) => patch('heroTitleFirst', v)} hint="Например: «Изоком Пласт —»" />
            <TextField label="Заголовок — выделенная часть" value={model.heroTitleAccent} onChange={(v) => patch('heroTitleAccent', v)} hint="Отображается цветом бренда" />
          </div>
          <TextareaField label="Абзац 1 (введение)" value={model.heroText1} onChange={(v) => patch('heroText1', v)} rows={3} />
          <TextareaField label="Абзац 2 (история и производство)" value={model.heroText2} onChange={(v) => patch('heroText2', v)} rows={3} />
          <TextareaField label="Абзац 3 (цикл услуг)" value={model.heroText3} onChange={(v) => patch('heroText3', v)} rows={2} />
          <RepeatableList
            title="Мини-показатели (сетка 2×2)"
            addLabel="Добавить показатель"
            onAdd={() => patchNested('heroStats', (arr) => [...arr, { value: '', label: '', iconId: '', iconUrl: '' }])}
          >
            {model.heroStats.map((stat, i) => (
              <SubBlock key={i} title={`Показатель ${i + 1}`}>
                <div className="grid sm:grid-cols-2 gap-3">
                  <TextField label="Значение" value={stat.value} onChange={(v) => updateHeroStat(i, { value: v })} />
                  <TextField label="Подпись" value={stat.label} onChange={(v) => updateHeroStat(i, { label: v })} />
                </div>
                <ImageField
                  label="Иконка показателя"
                  value={stat.iconId}
                  previewUrl={stat.iconUrl}
                  onUpload={(mediaId, url) => updateHeroStat(i, { iconId: mediaId, iconUrl: url })}
                />
                <button
                  type="button"
                  onClick={() => patchNested('heroStats', (arr) => arr.filter((_, idx) => idx !== i))}
                  className="text-xs text-gray-500 hover:text-red-400 transition-colors"
                >
                  Удалить показатель
                </button>
              </SubBlock>
            ))}
          </RepeatableList>
        </CollapsibleCard>

        {/* ==================== 2. НАШИ ПРИНЦИПЫ ==================== */}
        <CollapsibleCard
          title="2. Наши принципы"
          subtitle="Карточки ценностей компании в сетке"
          badge="Список"
        >
          <TextField label="Заголовок блока" value={model.valuesTitle} onChange={(v) => patch('valuesTitle', v)} />
          <TextareaField label="Подзаголовок" value={model.valuesSubtitle} onChange={(v) => patch('valuesSubtitle', v)} rows={2} />
          <RepeatableList
            title="Принципы"
            addLabel="Добавить принцип"
            onAdd={() => patchNested('values', (arr) => [...arr, { title: '', desc: '', iconId: '', iconUrl: '' }])}
          >
            {model.values.map((value, i) => (
              <SubBlock key={i} title={`Принцип ${i + 1}`}>
                <TextField label="Название" value={value.title} onChange={(v) => updateValue(i, { title: v })} />
                <ImageField
                  label="Иконка принципа"
                  value={value.iconId}
                  previewUrl={value.iconUrl}
                  onUpload={(mediaId, url) => updateValue(i, { iconId: mediaId, iconUrl: url })}
                />
                <TextareaField label="Описание" value={value.desc} onChange={(v) => updateValue(i, { desc: v })} rows={2} />
                <button
                  type="button"
                  onClick={() => patchNested('values', (arr) => arr.filter((_, idx) => idx !== i))}
                  className="text-xs text-gray-500 hover:text-red-400 transition-colors"
                >
                  Удалить принцип
                </button>
              </SubBlock>
            ))}
          </RepeatableList>
        </CollapsibleCard>

        {/* ==================== 3. ПРОИЗВОДСТВЕННЫЙ ПРОЦЕСС ==================== */}
        <CollapsibleCard
          title="3. Производственный процесс"
          subtitle="Нумерованные этапы от сырья до готовой продукции"
          badge="Этапы"
        >
          <TextField label="Заголовок блока" value={model.processTitle} onChange={(v) => patch('processTitle', v)} />
          <TextareaField label="Подзаголовок" value={model.processSubtitle} onChange={(v) => patch('processSubtitle', v)} rows={2} />
          <RepeatableList
            title="Этапы"
            addLabel="Добавить этап"
            onAdd={() => patchNested('steps', (arr) => [...arr, { step: '', title: '', desc: '' }])}
          >
            {model.steps.map((step, i) => (
              <SubBlock key={i} title={`Этап ${i + 1}`}>
                <div className="grid sm:grid-cols-[120px_1fr] gap-3">
                  <TextField label="Номер этапа" value={step.step} onChange={(v) => updateStep(i, { step: v })} hint="например: 01" />
                  <TextField label="Название" value={step.title} onChange={(v) => updateStep(i, { title: v })} />
                </div>
                <TextareaField label="Описание" value={step.desc} onChange={(v) => updateStep(i, { desc: v })} rows={2} />
                <button
                  type="button"
                  onClick={() => patchNested('steps', (arr) => arr.filter((_, idx) => idx !== i))}
                  className="text-xs text-gray-500 hover:text-red-400 transition-colors"
                >
                  Удалить этап
                </button>
              </SubBlock>
            ))}
          </RepeatableList>
        </CollapsibleCard>

        {/* ==================== 4. СЕРТИФИКАЦИЯ ==================== */}
        <CollapsibleCard
          title="4. Сертификация"
          subtitle="Список документов, подтверждающих качество продукции"
          badge="Сертификаты"
        >
          <TextField label="Заголовок блока" value={model.certTitle} onChange={(v) => patch('certTitle', v)} />
          <TextareaField label="Подзаголовок" value={model.certSubtitle} onChange={(v) => patch('certSubtitle', v)} rows={2} />
          <RepeatableList
            title="Пункты сертификации"
            addLabel="Добавить пункт"
            onAdd={() => patchNested('certItems', (arr) => [...arr, ''])}
          >
            {model.certItems.map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  value={item}
                  onChange={(e) => updateCertItem(i, e.target.value)}
                  placeholder="Название документа"
                  className="flex-1 bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-brand-500/50"
                />
                <button
                  type="button"
                  onClick={() => patchNested('certItems', (arr) => arr.filter((_, idx) => idx !== i))}
                  className="text-gray-500 hover:text-brand-400 text-sm px-1"
                  aria-label="Удалить"
                >
                  ✕
                </button>
              </div>
            ))}
          </RepeatableList>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст кнопки «Все документы»" value={model.certButtonText} onChange={(v) => patch('certButtonText', v)} />
            <TextField label="Ссылка кнопки" value={model.certButtonLink} onChange={(v) => patch('certButtonLink', v)} hint="Абсолютный URL: https://..." />
          </div>
        </CollapsibleCard>

        {/* ==================== 5. КОРПОРАТИВНАЯ ПРЕЗЕНТАЦИЯ ==================== */}
        <CollapsibleCard
          title="5. Корпоративная презентация"
          subtitle="Галерея слайдов презентации — добавляйте изображения по порядку"
          badge="Галерея"
        >
          <TextField label="Плашка (бейдж)" value={model.presBadge} onChange={(v) => patch('presBadge', v)} />
          <TextField label="Заголовок блока" value={model.presTitle} onChange={(v) => patch('presTitle', v)} />
          <TextareaField label="Подзаголовок" value={model.presSubtitle} onChange={(v) => patch('presSubtitle', v)} rows={2} />
          <RepeatableList
            title="Слайды презентации"
            addLabel="Добавить слайд"
            onAdd={() => patchNested('slides', (arr) => [...arr, { imageId: '', imageUrl: '', alt: '' }])}
          >
            {model.slides.map((slide, i) => (
              <SubBlock key={i} title={`Слайд ${i + 1}`}>
                <ImageField
                  label="Изображение слайда"
                  value={slide.imageId}
                  previewUrl={slide.imageUrl}
                  onUpload={(mediaId, url) => updateSlide(i, { imageId: mediaId, imageUrl: url })}
                />
                <TextField label="Alt-текст" value={slide.alt} onChange={(v) => updateSlide(i, { alt: v })} />
                <button
                  type="button"
                  onClick={() => patchNested('slides', (arr) => arr.filter((_, idx) => idx !== i))}
                  className="text-xs text-gray-500 hover:text-red-400 transition-colors"
                >
                  Удалить слайд
                </button>
              </SubBlock>
            ))}
          </RepeatableList>
        </CollapsibleCard>

        {/* ==================== 6. CTA ==================== */}
        <CollapsibleCard
          title="6. Призыв к сотрудничеству (CTA)"
          subtitle="Финальный блок с двумя кнопками"
          badge="CTA"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок — первая часть" value={model.ctaTitleFirst} onChange={(v) => patch('ctaTitleFirst', v)} />
            <TextField label="Заголовок — выделенная часть" value={model.ctaTitleAccent} onChange={(v) => patch('ctaTitleAccent', v)} />
          </div>
          <TextareaField label="Текст под заголовком" value={model.ctaText} onChange={(v) => patch('ctaText', v)} rows={2} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст основной кнопки" value={model.ctaPrimaryButtonText} onChange={(v) => patch('ctaPrimaryButtonText', v)} />
            <TextField label="Ссылка основной кнопки" value={model.ctaPrimaryButtonLink} onChange={(v) => patch('ctaPrimaryButtonLink', v)} hint="Абсолютный URL: https://..." />
            <TextField label="Текст вторичной кнопки" value={model.ctaSecondaryButtonText} onChange={(v) => patch('ctaSecondaryButtonText', v)} />
            <TextField label="Ссылка вторичной кнопки" value={model.ctaSecondaryButtonLink} onChange={(v) => patch('ctaSecondaryButtonLink', v)} hint="Абсолютный URL: https://..." />
          </div>
        </CollapsibleCard>
      </div>
    </div>
  );
}