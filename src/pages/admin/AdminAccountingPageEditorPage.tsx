import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AdminSectionCard, TextField, TextareaField } from '../../components/admin/fields';
import { emptyAccountingPage } from '../../lib/accountingPage';
import type { AccountingPageModel, AccountingScheduleItem, AccountingStat } from '../../lib/accountingPage';
import { loadAccountingModel, saveAccountingModel } from '../../lib/accountingPageService';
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

export default function AdminAccountingPageEditorPage() {
  const [model, setModel] = useState<AccountingPageModel>(emptyAccountingPage());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [dirty, setDirty] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const m = await loadAccountingModel();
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

  const patch = useCallback(<K extends keyof AccountingPageModel>(key: K, value: AccountingPageModel[K]) => {
    setModel((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setSaveState('idle');
  }, []);

  const doSave = async () => {
    setSaveState('saving');
    setSaveError('');
    try {
      const saved = await saveAccountingModel(model, { publish: true });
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
        <p className="text-sm">Загрузка страницы «Бухгалтерия»…</p>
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

  const updateSchedule = (i: number, p: Partial<AccountingScheduleItem>) =>
    patch('schedule', model.schedule.map((s, idx) => (idx === i ? { ...s, ...p } : s)));
  const addSchedule = () =>
    patch('schedule', [...model.schedule, { days: '', time: '', active: false }]);
  const removeSchedule = (i: number) =>
    patch('schedule', model.schedule.filter((_, idx) => idx !== i));

  const updateScheduleStat = (i: number, p: Partial<AccountingStat>) =>
    patch('scheduleStats', model.scheduleStats.map((s, idx) => (idx === i ? { ...s, ...p } : s)));
  const addScheduleStat = () =>
    patch('scheduleStats', [...model.scheduleStats, { value: '', label: '' }]);
  const removeScheduleStat = (i: number) =>
    patch('scheduleStats', model.scheduleStats.filter((_, idx) => idx !== i));

  const updateRequisitesStat = (i: number, p: Partial<AccountingStat>) =>
    patch('requisitesStats', model.requisitesStats.map((s, idx) => (idx === i ? { ...s, ...p } : s)));
  const addRequisitesStat = () =>
    patch('requisitesStats', [...model.requisitesStats, { value: '', label: '' }]);
  const removeRequisitesStat = (i: number) =>
    patch('requisitesStats', model.requisitesStats.filter((_, idx) => idx !== i));

  return (
    <div className="pb-10">
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 mb-6 rounded-lg backdrop-blur border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-brand-400 font-semibold mb-1">Контакты</p>
          <h1 className="text-2xl font-bold text-white">Редактор страницы «Бухгалтерия»</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`px-2 py-0.5 border rounded-full text-[11px] font-medium ${statusBadge.cls}`}>{statusBadge.text}</span>
            {dirty && <span className="text-[11px] text-yellow-400">● есть несохранённые изменения</span>}
          </div>
        </div>
        <div className="shrink-0 flex items-center gap-2">
          <Link
            to="/contacts/accounting"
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
        <AdminSectionCard title="2. Контактная информация" subtitle="Телефон, email, режим работы, быстрая связь" badge="Контакты">
          <TextField label="Заголовок блока" value={model.contactsTitle} onChange={(v) => patch('contactsTitle', v)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Телефон" value={model.phone} onChange={(v) => patch('phone', v)} hint="+375 (01563) 64772" />
            <TextField label="Подпись к телефону" value={model.phoneLabel} onChange={(v) => patch('phoneLabel', v)} hint="Телефон" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Email 1" value={model.email1} onChange={(v) => patch('email1', v)} hint="izocom.plast@izocom.by" />
            <TextField label="Email 2" value={model.email2} onChange={(v) => patch('email2', v)} hint="7181120@izocom.by" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Заголовок блока «Режим работы»" value={model.hoursTitle} onChange={(v) => patch('hoursTitle', v)} />
            <TextField label="Текст блока «Режим работы»" value={model.hoursText} onChange={(v) => patch('hoursText', v)} hint="Мы на связи! По будням с 8:00 до 17:00" />
          </div>
          <TextField label="Заголовок блока «Быстрая связь»" value={model.quickTitle} onChange={(v) => patch('quickTitle', v)} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст кнопки «Позвонить»" value={model.quickPhoneText} onChange={(v) => patch('quickPhoneText', v)} />
            <TextField label="Текст кнопки «Написать»" value={model.quickEmailText} onChange={(v) => patch('quickEmailText', v)} />
          </div>
        </AdminSectionCard>

        {/* 3. РЕЖИМ РАБОТЫ + ДОКУМЕНТООБОРОТ */}
        <AdminSectionCard title="3. Режим работы и документооборот" subtitle="Расписание, блок «Документооборот», статистика" badge="Режим">
          <TextField label="Заголовок блока" value={model.scheduleTitle} onChange={(v) => patch('scheduleTitle', v)} />
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <div className="space-y-3">
              {model.schedule.map((s, i) => (
                <SubBlock key={i} title={`Строка ${i + 1}`}>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <TextField label="Дни" value={s.days} onChange={(v) => updateSchedule(i, { days: v })} hint="Понедельник - Пятница" />
                    <TextField label="Время" value={s.time} onChange={(v) => updateSchedule(i, { time: v })} hint="08:00 - 17:00" />
                  </div>
                  <label className="flex items-center gap-2 text-sm text-gray-300">
                    <input
                      type="checkbox"
                      checked={s.active}
                      onChange={(e) => updateSchedule(i, { active: e.target.checked })}
                      className="accent-brand-600"
                    />
                    Активно (зелёная точка)
                  </label>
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

          <TextField label="Заголовок «Документооборот»" value={model.documentsTitle} onChange={(v) => patch('documentsTitle', v)} />
          <TextareaField label="Текст «Документооборот»" value={model.documentsText} onChange={(v) => patch('documentsText', v)} rows={3} />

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

        {/* 4. РЕКВИЗИТЫ */}
        <AdminSectionCard title="4. Реквизиты компании" subtitle="Блок «ООО “Изоком Пласт”»" badge="Реквизиты">
          <TextField label="Заголовок блока" value={model.requisitesTitle} onChange={(v) => patch('requisitesTitle', v)} />
          <TextField label="Плашка (бейдж)" value={model.requisitesBadge} onChange={(v) => patch('requisitesBadge', v)} hint="Реквизиты" />
          <TextareaField label="Текст" value={model.requisitesText} onChange={(v) => patch('requisitesText', v)} rows={3} />
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст кнопки 1" value={model.requisitesButton1Text} onChange={(v) => patch('requisitesButton1Text', v)} hint="Отдел продаж" />
            <TextField label="Ссылка кнопки 1" value={model.requisitesButton1Link} onChange={(v) => patch('requisitesButton1Link', v)} hint="/contacts/sales" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <TextField label="Текст кнопки 2" value={model.requisitesButton2Text} onChange={(v) => patch('requisitesButton2Text', v)} hint="Документы" />
            <TextField label="Ссылка кнопки 2" value={model.requisitesButton2Link} onChange={(v) => patch('requisitesButton2Link', v)} hint="/documents" />
          </div>
          <div className="border border-dashed border-white/10 rounded-xl p-4">
            <p className="text-xs text-gray-400 mb-2">Статистика (4 карточки)</p>
            <div className="space-y-3">
              {model.requisitesStats.map((s, i) => (
                <div key={i} className="grid sm:grid-cols-[1fr_2fr_auto] gap-2 items-center">
                  <input
                    value={s.value}
                    onChange={(e) => updateRequisitesStat(i, { value: e.target.value })}
                    placeholder="Значение (2005)"
                    className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <input
                    value={s.label}
                    onChange={(e) => updateRequisitesStat(i, { label: e.target.value })}
                    placeholder="Подпись (Год основания)"
                    className="bg-gray-950 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                  <button type="button" onClick={() => removeRequisitesStat(i)} className="text-gray-500 hover:text-brand-400 text-sm px-1">✕</button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={addRequisitesStat}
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