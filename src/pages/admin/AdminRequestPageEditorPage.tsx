import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AdminSectionCard, TextField, TextareaField, ImageField } from '../../components/admin/fields';
import { emptyRequestPage } from '../../lib/requestPage';
import type { RequestPageModel, RequestBenefit, RequestFaqItem } from '../../lib/requestPage';
import { loadRequestModel, saveRequestModel } from '../../lib/requestPageService';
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

export default function AdminRequestPageEditorPage() {
  const [model, setModel] = useState<RequestPageModel>(emptyRequestPage());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadRequestModel();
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

  const patch = useCallback(<K extends keyof RequestPageModel>(key: K, value: RequestPageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  }, []);

  const doSave = async () => {
    setSaveState('saving');
    setSaveError('');
    try {
      const saved = await saveRequestModel(model, { publish: true });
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
        <p className="text-sm">Загрузка страницы «Запрос расчёта»…</p>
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

  const updateBenefit = (i: number, p: Partial<RequestBenefit>) =>
    patch('benefits', model.benefits.map((b, idx) => (idx === i ? { ...b, ...p } : b)));
  const addBenefit = () =>
    patch('benefits', [...model.benefits, { text: '', iconId: '', iconUrl: '' }]);
  const removeBenefit = (i: number) =>
    patch('benefits', model.benefits.filter((_, idx) => idx !== i));

  const updateFaq = (i: number, p: Partial<RequestFaqItem>) =>
    patch('faq', model.faq.map((f, idx) => (idx === i ? { ...f, ...p } : f)));
  const addFaq = () =>
    patch('faq', [...model.faq, { question: '', answer: '' }]);
  const removeFaq = (i: number) =>
    patch('faq', model.faq.filter((_, idx) => idx !== i));

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Страницы</p>
          <h1 className="text-2xl font-bold text-white">Редактор страницы «Запрос расчёта»</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`px-2 py-0.5 border rounded-full text-[11px] font-medium ${statusBadge.cls}`}>{statusBadge.text}</span>
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <Link
            to="/request"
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
          <TextareaField label="Описание страницы" value={model.heroText} onChange={(v) => patch('heroText', v)} rows={4} />
        </AdminSectionCard>

        {/* 2. ЧТО ВЫ ПОЛУЧИТЕ */}
        <AdminSectionCard title="2. «Что вы получите»" subtitle="Карточки преимуществ с иконками" badge="Преимущества">
          <TextField label="Заголовок блока" value={model.benefitsTitle} onChange={(v) => patch('benefitsTitle', v)} />
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <div className="space-y-3">
              {model.benefits.map((b, i) => (
                <SubBlock key={i} title={`Пункт ${i + 1}`}>
                  <TextField label="Текст" value={b.text} onChange={(v) => updateBenefit(i, { text: v })} />
                  <ImageField
                    label="Иконка"
                    value={b.iconId}
                    previewUrl={b.iconUrl}
                    onUpload={(id, url) => updateBenefit(i, { iconId: id, iconUrl: url })}
                  />
                  <button type="button" onClick={() => removeBenefit(i)} className="text-xs text-gray-500 hover:text-red-400">
                    Удалить пункт
                  </button>
                </SubBlock>
              ))}
            </div>
            <button
              type="button"
              onClick={addBenefit}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
            >
              <span className="text-base leading-none">+</span> Добавить пункт
            </button>
          </div>
        </AdminSectionCard>

        {/* 3. ИЛИ ПОЗВОНИТЕ */}
        <AdminSectionCard title="3. «Или позвоните»" subtitle="Контактный блок" badge="Контакты">
          <TextField label="Заголовок блока" value={model.contactTitle} onChange={(v) => patch('contactTitle', v)} />
          <TextareaField label="Текст" value={model.contactText} onChange={(v) => patch('contactText', v)} rows={2} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Телефон" value={model.contactPhone} onChange={(v) => patch('contactPhone', v)} hint="+7 (495) 123-45-67" />
            <TextField label="Email" value={model.contactEmail} onChange={(v) => patch('contactEmail', v)} hint="info@izocomplast.ru" />
          </div>
          <TextField label="Режим работы" value={model.contactHours} onChange={(v) => patch('contactHours', v)} hint="Пн–Пт с 9:00 до 18:00" />
        </AdminSectionCard>

        {/* 4. ЧАСТЫЕ ВОПРОСЫ */}
        <AdminSectionCard title="4. «Частые вопросы»" subtitle="FAQ" badge="FAQ">
          <TextField label="Заголовок блока" value={model.faqTitle} onChange={(v) => patch('faqTitle', v)} />
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <div className="space-y-3">
              {model.faq.map((f, i) => (
                <SubBlock key={i} title={`Вопрос ${i + 1}`}>
                  <TextField label="Вопрос" value={f.question} onChange={(v) => updateFaq(i, { question: v })} />
                  <TextareaField label="Ответ" value={f.answer} onChange={(v) => updateFaq(i, { answer: v })} rows={3} />
                  <button type="button" onClick={() => removeFaq(i)} className="text-xs text-gray-500 hover:text-red-400">
                    Удалить вопрос
                  </button>
                </SubBlock>
              ))}
            </div>
            <button
              type="button"
              onClick={addFaq}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
            >
              <span className="text-base leading-none">+</span> Добавить вопрос
            </button>
          </div>
        </AdminSectionCard>

        {/* 5. CTA */}
        <AdminSectionCard title="5. CTA" subtitle="Финальный блок с кнопками" badge="CTA">
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок — первая часть" value={model.ctaTitleFirst} onChange={(v) => patch('ctaTitleFirst', v)} />
            <TextField label="Заголовок — выделенная часть" value={model.ctaTitleAccent} onChange={(v) => patch('ctaTitleAccent', v)} />
          </div>
          <TextareaField label="Текст под заголовком" value={model.ctaText} onChange={(v) => patch('ctaText', v)} rows={3} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст основной кнопки" value={model.ctaPrimaryButtonText} onChange={(v) => patch('ctaPrimaryButtonText', v)} />
            <TextField label="Ссылка основной кнопки" value={model.ctaPrimaryButtonLink} onChange={(v) => patch('ctaPrimaryButtonLink', v)} hint="tel:+7... или /contacts" />
       
          </div>
        </AdminSectionCard>
      </div>
    </div>
  );
}