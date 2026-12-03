// Контекст авторизации админ-панели.
// - При монтировании, если есть сохраненный access-токен, проверяем его через GET /auth/me.
// - Если токен просрочен — apiRequest сам попытается сделать POST /auth/refresh;
//   при неудаче токены очищаются и пользователя редиректит на страницу входа.
// - logout() вызывает POST /auth/logout и очищает хранилище токенов.

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  apiLogin,
  apiLogout,
  apiMe,
  getAccessToken,
  setTokens,
  subscribeAuth,
} from '../lib/api';
import type { CurrentUser } from '../lib/api';

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: CurrentUser | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() =>
    getAccessToken() ? 'checking' : 'unauthenticated',
  );
  const navigate = useNavigate();

  // Проверка/восстановление сессии при старте приложения
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getAccessToken()) {
        // Попробуем восстановить сессию по refresh-cookie (если бэкенд так раздает токены)
        try {
          const me = await apiMe();
          if (!cancelled) {
            setUser(me);
            setStatus('authenticated');
          }
        } catch {
          if (!cancelled) setStatus('unauthenticated');
        }
        return;
      }
      try {
        const me = await apiMe(); // при 401 внутри будет рефреш
        if (!cancelled) {
          setUser(me);
          setStatus('authenticated');
        }
      } catch {
        if (!cancelled) {
          setUser(null);
          setStatus('unauthenticated');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Если токены очистились где-то внутри API-клиента (просрок сессии при запросе) —
  // синхронизируем состояние и уводим пользователя на страницу входа.
  useEffect(() => {
    return subscribeAuth(() => {
      if (!getAccessToken()) {
        setUser((prev) => {
          if (prev) navigate('/admin-login', { replace: true });
          return null;
        });
        setStatus((s) => (s === 'unauthenticated' ? s : 'unauthenticated'));
      }
    });
  }, [navigate]);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await apiLogin(email, password);
    const me = await apiMe().catch(() => null);
    setUser(me ?? { id: '', email, roles: [] });
    setStatus('authenticated');
    void tokens;
  }, []);

  const logout = useCallback(async () => {
    await apiLogout();
    setUser(null);
    setStatus('unauthenticated');
    navigate('/admin-login', { replace: true });
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user, status, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth должен вызываться внутри <AuthProvider>');
  return ctx;
}

/** Защита маршрутов админки: без сессии — редирект на /admin-login */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (status === 'unauthenticated') navigate('/admin-login', { replace: true });
  }, [status, navigate]);

  if (status === 'checking') {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <span className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
          <span className="text-sm">Проверка сессии…</span>
        </div>
      </div>
    );
  }
  if (status === 'unauthenticated') return null; // идёт редирект
  return <>{children}</>;
}

export { setTokens };
