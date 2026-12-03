// Модальное окно смены пароля (POST /api/v1/auth/change-password).
// Открыть можно из сайдбара админ-панели.

import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, apiChangePassword } from '../../lib/api';

interface Props {
  onClose: () => void;
}

export default function ChangePasswordModal({ onClose }: Props) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!current) return setError('Введите текущий пароль');
    if (next.length < 12) return setError('Новый пароль должен быть не короче 12 символов');
    if (next !== repeat) return setError('Пароли не совпадают');

    setSubmitting(true);
    try {
      await apiChangePassword(current, next);
      setSuccess(true);
      setCurrent('');
      setNext('');
      setRepeat('');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) setError('Сессия истекла, войдите заново');
        else setError(err.message);
      } else {
        setError('Сервер недоступен');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-gray-900 border border-white/10 rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white">Смена пароля</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400"
            aria-label="Закрыть"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-300">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-300">
            Пароль успешно изменён
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(
            [
              ['Текущий пароль', current, setCurrent, 'current-password'],
              ['Новый пароль (мин. 12 символов)', next, setNext, 'new-password'],
              ['Повторите новый пароль', repeat, setRepeat, 'new-password'],
            ] as [string, string, (v: string) => void, string][]
          ).map(([label, value, setter, autoComplete]) => (
            <label key={label} className="block">
              <span className="block text-sm font-medium text-gray-300 mb-1.5">{label}</span>
              <input
                type="password"
                autoComplete={autoComplete}
                value={value}
                onChange={(e) => setter(e.target.value)}
                disabled={submitting}
                className="w-full bg-gray-950 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500/50 transition-colors disabled:opacity-60"
              />
            </label>
          ))}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-brand-600 hover:bg-brand-700 active:bg-brand-800 disabled:opacity-60 text-white font-medium text-sm rounded-lg px-4 py-2.5 transition-colors"
          >
            {submitting ? 'Сохраняем…' : 'Сменить пароль'}
          </button>
        </form>
      </div>
    </div>
  );
}
