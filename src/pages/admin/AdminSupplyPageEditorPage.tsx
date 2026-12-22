import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AdminSectionCard, TextField, TextareaField } from '../../components/admin/fields';
import { emptySupplyPage } from '../../lib/supplyPage';
import type { SupplyPageModel, SupplyScheduleItem, SupplyStat } from '../../lib/supplyPage';
import { loadSupplyModel, saveSupplyModel } from '../../lib/supplyPageService';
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

export default function AdminSupplyPageEditorPage() {
  const [model, setModel] = useState<SupplyPageModel>(emptySupplyPage());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadSupplyModel();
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

  const patch = useCallback(<K extends keyof SupplyPageModel>(key: K, value: SupplyPageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  }, []);

  const doSave = async () => {
    setSaveState('saving');
    setSaveError('');
    try {
      const saved = await saveSupplyModel(model, { publish: true });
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
        <p className="text-sm">Загрузка страницы «Отдел снабжения»…</p>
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

  const updateSchedule = (i: number, p: Partial<SupplyScheduleItem>) =>
    patch('schedule', model.schedule.map((s, idx) => (idx === i ? { ...s, ...p } : s)));
  const addSchedule = () =>
    patch('schedule', [...model.schedule, { days: '', time: '', active: false }]);
  const removeSchedule = (i: number) =>
    patch('schedule', model.schedule.filter((_, idx) => idx !== i));

  const updateScheduleStat = (i: number, p: Partial<SupplyStat>) =>
    patch('scheduleStats', model.scheduleStats.map((s, idx) => (idx === i ? { ...s, ...p } : s)));
  const addScheduleStat = () =>
    patch('scheduleStats', [...model.scheduleStats, { value: '', label: '' }]);
  const removeScheduleStat = (i: number) =>
    patch('scheduleStats', model.scheduleStats.filter((_, idx) => idx !== i));

  const updateCtaStat = (i: number, p: Partial<SupplyStat>) =>
    patch('ctaStats', model.ctaStats.map((s, idx) => (idx === i ? { ...s, ...p } : s)));
  const addCtaStat = () =>
    patch('ctaStats', [...model.ctaStats, { value: '', label: '' }]);
  const removeCtaStat = (i: number) =>
    patch('ctaStats', model.ctaStats.filter((_, idx) => idx !== i));

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Контакты</p>
          <h1 className="text-2xl font-bold text-white">Редактор страницы «Отдел снабжения»</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`px-2 py-0.5 border rounded-full text-[11px] font-medium ${statusBadge.cls}`}>{statusBadge.text}</span>
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <Link
            to="/contacts/supply"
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

        {/* 2. КОНТАКТЫ */}
        <AdminSectionCard title="2. Контактная информация" subtitle="Телефон, email, Skype, режим работы, быстрая связь" badge="Контакты">
          <TextField label="Заголовок блока" value={model.contactsTitle} onChange={(v) => patch('contactsTitle', v)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Телефон" value={model.phone} onChange={(v) => patch('phone', v)} hint="+375 (44) 718-11-20" />
            <TextField label="Подпись к телефону" value={model.phoneLabel} onChange={(v) => patch('phoneLabel', v)} hint="Телефон (Андрей)" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Email 1" value={model.email1} onChange={(v) => patch('email1', v)} hint="7181120@izocom.by" />
            <TextField label="Email 2" value={model.email2} onChange={(v) => patch('email2', v)} hint="omtsizokom@gmail.com" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Skype 1" value={model.skype1} onChange={(v) => patch('skype1', v)} hint="andrei.koniukh" />
            <TextField label="Skype 2" value={model.skype2} onChange={(v) => patch('skype2', v)} hint="live:27722795369c5f7a" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок блока «Режим работы»" value={model.hoursTitle} onChange={(v) => patch('hoursTitle', v)} />
            <TextField label="Текст блока «Режим работы»" value={model.hoursText} onChange={(v) => patch('hoursText', v)} hint="Мы на связи! По будням с 8:00 до 17:00" />
          </div>
          <TextField label="Заголовок блока «Быстрая связь»" value={model.quickTitle} onChange={(v) => patch('quickTitle', v)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст кнопки «Позвонить»" value={model.quickPhoneText} onChange={(v) => patch('quickPhoneText', v)} />
          </div>
        </AdminSectionCard>

        {/* 3. РЕЖИМ РАБОТЫ */}
        <AdminSectionCard title="3. Режим работы и помощь" subtitle="Расписание, блок «Отдел материально-технического снабжения», статистика" badge="Режим">
          <TextField label="Заголовок блока" value={model.scheduleTitle} onChange={(v) => patch('scheduleTitle', v)} />
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <div className="space-y-3">
              {model.schedule.map((s, i) => (
                <SubBlock key={i} title={`Строка ${i + 1}`}>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <TextField label="Дни" value={s.days} onChange={(v) => updateSchedule(i, { days: v })} hint="Понедельник - Пятница" />
                    <TextField label="Время" value={s.time} onChange={(v) => updateSchedule(i, { time: v })} hint="08:00 - 17:00" />
                  </div>
       
                  <button type="button" onClick={() => removeSchedule(i)} className="text-xs text-gray-500 hover:text-red-400">
                    Удалить строку
                  </button>
                </SubBlock>
              ))}
            </div>
            <button
              type="button"
              onClick={addSchedule}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
            >
              <span className="text-base leading-none">+</span> Добавить строку
            </button>
          </div>

          <TextField label="Заголовок «Отдел материально-технического снабжения»" value={model.helpTitle} onChange={(v) => patch('helpTitle', v)} />
          <TextareaField label="Текст «Отдел материально-технического снабжения»" value={model.helpText} onChange={(v) => patch('helpText', v)} rows={3} />

          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <p className="text-xs text-gray-400 mb-2">Статистика (3 карточки)</p>
            <div className="space-y-3">
              {model.scheduleStats.map((s, i) => (
                <div key={i} className="grid sm:grid-cols-[1fr_2fr_auto] gap-2 items-center">
                  <input
                    value={s.value}
                    onChange={(e) => updateScheduleStat(i, { value: e.target.value })}
                    placeholder="Значение (24ч)"
                    className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <input
                    value={s.label}
                    onChange={(e) => updateScheduleStat(i, { label: e.target.value })}
                    placeholder="Подпись (Время ответа)"
                    className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <button type="button" onClick={() => removeScheduleStat(i)} className="text-gray-500 hover:text-brand-400 text-sm px-1">✕</button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addScheduleStat}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
            >
              <span className="text-base leading-none">+</span> Добавить показатель
            </button>
          </div>
        </AdminSectionCard>

        {/* 4. CTA / СНАБЖЕНИЕ */}
        <AdminSectionCard title="4. Комплексное снабжение" subtitle="Блок «Комплексное снабжение вашего проекта»" badge="Снабжение">
          <TextField label="Заголовок блока" value={model.ctaTitle} onChange={(v) => patch('ctaTitle', v)} />
          <TextField label="Плашка (бейдж)" value={model.ctaBadge} onChange={(v) => patch('ctaBadge', v)} hint="Материально-техническое снабжение" />
          <TextareaField label="Текст" value={model.ctaText} onChange={(v) => patch('ctaText', v)} rows={3} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст кнопки" value={model.ctaButtonText} onChange={(v) => patch('ctaButtonText', v)} hint="Каталог продукции" />
            <TextField label="Ссылка кнопки" value={model.ctaButtonLink} onChange={(v) => patch('ctaButtonLink', v)} hint="/products" />
          </div>
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <p className="text-xs text-gray-400 mb-2">Статистика (4 карточки)</p>
            <div className="space-y-3">
              {model.ctaStats.map((s, i) => (
                <div key={i} className="grid sm:grid-cols-[1fr_2fr_auto] gap-2 items-center">
                  <input
                    value={s.value}
                    onChange={(e) => updateCtaStat(i, { value: e.target.value })}
                    placeholder="Значение (500+)"
                    className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <input
                    value={s.label}
                    onChange={(e) => updateCtaStat(i, { label: e.target.value })}
                    placeholder="Подпись (Поставок в год)"
                    className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <button type="button" onClick={() => removeCtaStat(i)} className="text-gray-500 hover:text-brand-400 text-sm px-1">✕</button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addCtaStat}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:text-brand-500 transition-colors"
            >
              <span className="text-base leading-none">+</span> Добавить показатель
            </button>
          </div>
        </AdminSectionCard>
      </div>
    </div>
  );
}