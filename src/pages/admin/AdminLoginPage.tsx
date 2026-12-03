// Страница входа в админ-панель — работает с бэкендом (POST /api/v1/auth/login).
// После успешного входа токен сохраняется (см. src/lib/api.ts) и выполняется
// переход в админку. Ошибки 401/429/валидации показываются пользователю.

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { login, status } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Если сессия уже активна — не держим пользователя на странице входа
  useEffect(() => {
    if (status === 'authenticated') navigate('/admin/home-page', { replace: true });
  }, [status, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!email.trim()) return setError('Введите email');
    if (!password) return setError('Введите пароль');

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/admin/home-page', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) setError('Неверный email или пароль');
        else if (err.status === 429) setError('Слишком много попыток входа. Попробуйте позже.');
        else setError(err.message);
      } else {
        setError('Сервер недоступен. Проверьте подключение и попробуйте ещё раз.');
      }
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        {/* Логотип */}
        <div className="flex flex-col items-center mb-8">
          <img src="/logo.png" className="w-[150px] mb-3" alt="" />
          <h1 className="text-xl font-bold text-white">Админ-панель</h1>
        </div>

        {/* Форма */}
        <form onSubmit={handleSubmit} className="bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-300">
              {error}
            </div>
          )}

          <label className="block">
            <span className="block text-sm font-medium text-gray-300 mb-1.5">Email</span>
            <input
              type="email"
              autoComplete="username"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              className="w-full bg-gray-950 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500/50 transition-colors disabled:opacity-60"
            />
          </label>

          <label className="block">
            <span className="block text-sm font-medium text-gray-300 mb-1.5">Пароль</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              className="w-full bg-gray-950 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-brand-500/50 transition-colors disabled:opacity-60"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-brand-600 hover:bg-brand-700 active:bg-brand-800 disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg px-4 py-2.5 transition-colors shadow-lg shadow-brand-600/20"
          >
            {submitting ? 'Входим…' : 'Войти'}
          </button>
        </form>
      </div>
    </div>
  );
}
