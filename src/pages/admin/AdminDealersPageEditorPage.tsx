import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AdminSectionCard, TextField, TextareaField } from '../../components/admin/fields';
import { emptyDealersPage } from '../../lib/dealersPage';
import type { DealersPageModel, DealersStat } from '../../lib/dealersPage';
import { loadDealersPageModel, saveDealersPageModel } from '../../lib/dealersPageService';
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

export default function AdminDealersPageEditorPage() {
  const [model, setModel] = useState<DealersPageModel>(emptyDealersPage());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadDealersPageModel();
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

  const patch = useCallback(<K extends keyof DealersPageModel>(key: K, value: DealersPageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  }, []);

  const doSave = async () => {
    setSaveState('saving');
    setSaveError('');
    try {
      const saved = await saveDealersPageModel(model, { publish: true });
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
        <p className="text-sm">Загрузка страницы «Наши дилеры»…</p>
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

  const updateStat = (i: number, p: Partial<DealersStat>) =>
    patch('stats', model.stats.map((s, idx) => (idx === i ? { ...s, ...p } : s)));
  const addStat = () =>
    patch('stats', [...model.stats, { value: '', label: '' }]);
  const removeStat = (i: number) =>
    patch('stats', model.stats.filter((_, idx) => idx !== i));

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Контакты</p>
          <h1 className="text-2xl font-bold text-white">Редактор страницы «Наши дилеры»</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`px-2 py-0.5 border rounded-full text-[11px] font-medium ${statusBadge.cls}`}>{statusBadge.text}</span>
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <Link
            to="/contacts/dealers"
            className="shrink-0 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
          >
            Перейти на страницу →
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
        <AdminSectionCard title="1. Hero-блок" subtitle="Верхняя секция страницы" badge="Hero">
          <TextField label="Плашка (бейдж)" value={model.heroBadge} onChange={(v) => patch('heroBadge', v)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок (обычная часть)" value={model.heroTitleFirst} onChange={(v) => patch('heroTitleFirst', v)} />
            <TextField label="Заголовок (акцентная часть)" value={model.heroTitleAccent} onChange={(v) => patch('heroTitleAccent', v)} />
          </div>
          <TextareaField label="Абзац 1" value={model.heroText1} onChange={(v) => patch('heroText1', v)} rows={3} />
          <TextareaField label="Абзац 2" value={model.heroText2} onChange={(v) => patch('heroText2', v)} rows={3} />
        </AdminSectionCard>

        {/* 2. СТАТИСТИКА */}
        <AdminSectionCard title="2. Статистика" subtitle="Карточки-показатели под hero" badge="Статистика">
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <div className="space-y-3">
              {model.stats.map((s, i) => (
                <SubBlock key={i} title={`Показатель ${i + 1}`}>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <TextField label="Значение" value={s.value} onChange={(v) => updateStat(i, { value: v })} hint="10+" />
                    <TextField label="Подпись" value={s.label} onChange={(v) => updateStat(i, { label: v })} hint="Дилеров" />
                  </div>
                  <button type="button" onClick={() => removeStat(i)} className="text-xs text-gray-500 hover:text-red-400">
                    Удалить показатель
                  </button>
                </SubBlock>
              ))}
            </div>
            <button
              type="button"
              onClick={addStat}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
            >
              <span className="text-base leading-none">+</span> Добавить показатель
            </button>
          </div>
        </AdminSectionCard>

        {/* 3. CTA */}
        <AdminSectionCard title="3. CTA" subtitle="Финальный блок с кнопками" badge="CTA">
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок — первая часть" value={model.ctaTitleFirst} onChange={(v) => patch('ctaTitleFirst', v)} />
            <TextField label="Заголовок — выделенная часть" value={model.ctaTitleAccent} onChange={(v) => patch('ctaTitleAccent', v)} />
          </div>
          <TextareaField label="Текст под заголовком" value={model.ctaText} onChange={(v) => patch('ctaText', v)} rows={3} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст основной кнопки" value={model.ctaPrimaryButtonText} onChange={(v) => patch('ctaPrimaryButtonText', v)} />
            <TextField label="Ссылка основной кнопки" value={model.ctaPrimaryButtonLink} onChange={(v) => patch('ctaPrimaryButtonLink', v)} hint="/contacts/sales или https://..." />
            <TextField label="Текст вторичной кнопки" value={model.ctaSecondaryButtonText} onChange={(v) => patch('ctaSecondaryButtonText', v)} />
            <TextField label="Ссылка вторичной кнопки" value={model.ctaSecondaryButtonLink} onChange={(v) => patch('ctaSecondaryButtonLink', v)} hint="/products или https://..." />
          </div>
        </AdminSectionCard>
      </div>
    </div>
  );
}