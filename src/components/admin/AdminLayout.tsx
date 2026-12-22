// Каркас админ-панели: сайдбар с разделами + контентная область.
import { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import ChangePasswordModal from './ChangePasswordModal';

interface NavItem {
  to: string;
  label: string;
  icon?: ReactNode;
}

interface NavGroup {
  title: string;
  icon?: ReactNode;
  items: NavItem[];
}

const iconCls = 'w-4 h-4 shrink-0';

const homeIcon = (
  <svg className={iconCls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

const pageIcon = (
  <svg className={iconCls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const energyIcon = (
  <svg className={iconCls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);
const staticPagesItems: NavItem[] = [
  { to: '/admin/home-page', label: 'Главная страница', icon: homeIcon },
  { to: '/admin/pages/about', label: 'О компании', icon: pageIcon },
  { to: '/admin/pages/standards', label: 'Стандарты', icon: pageIcon },
  { to: '/admin/pages/documents', label: 'Документы', icon: pageIcon },
  { to: '/admin/pages/dealers', label: 'Представительства', icon: pageIcon },
  { to: '/admin/pages/request', label: 'Страница заявки', icon: pageIcon },
];

const articlePagesGroup: NavGroup = {
  title: 'Статейные страницы',
  icon: energyIcon,
  items: [
    { to: '/admin/pages/energy', label: 'Энергоэффективность', icon: pageIcon },
    { to: '/admin/pages/about-pipes', label: 'Всё о трубах', icon: pageIcon },
    { to: '/admin/pages/energy/articles', label: 'Статьи: Энергоэффективность', icon: pageIcon },
    { to: '/admin/pages/about-pipes/articles', label: 'Статьи: Всё о трубах', icon: pageIcon },
    { to: '/admin/pages/articles', label: 'Все статьи', icon: pageIcon },
  ],
};
const contactsGroup: NavGroup = {
  title: 'Контакты',
  icon: pageIcon,
  items: [
    { to: '/admin/pages/contacts/sales', label: 'Отдел продаж', icon: pageIcon },
    { to: '/admin/pages/contacts/supply', label: 'Отдел снабжения', icon: pageIcon },
    { to: '/admin/pages/contacts/dealers', label: 'Дилеры', icon: pageIcon },
    { to: '/admin/pages/contacts/accounting', label: 'Бухгалтерия', icon: pageIcon },
  ],
};
const projectsGroup: NavGroup = {
  title: 'Наши объекты',
  icon: pageIcon,
  items: [
    { to: '/admin/pages/projects', label: 'Страница раздела', icon: pageIcon },
    { to: '/admin/pages/projects/items', label: 'Объекты', icon: pageIcon },
  ],
};
// const energyGroup: NavGroup = {
//   title: 'Энергоэффективность', // предлагаю заменить на "статейные страницы"
//   icon: energyIcon,
//   items: [
//     { to: '/admin/pages/energy', label: 'Страница раздела', icon: pageIcon },  // предлагаю заменить на "'энергоэффективность'" и добавить "всё о трубах"
//     { to: '/admin/pages/energy/articles', label: 'Статьи', icon: pageIcon },
//   ],
// };

const catalogItems: NavItem[] = [
  {
    to: '/admin/catalog/categories',
    label: 'Категории',
    icon: (
      <svg className={iconCls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </svg>
    ),
  },
  {
    to: '/admin/catalog/products',
    label: 'Товары',
    icon: (
      <svg className={iconCls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    ),
  },
];

const newsItems: NavItem[] = [
  {
    to: '/admin/news/list',
    label: 'Список новостей',
    icon: (
      <svg className={iconCls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
        <path d="M18 14h-8M15 18h-5M10 8h8v6h-8V8Z" />
      </svg>
    ),
  },
  {
    to: '/admin/news/create',
    label: 'Добавить новость',
    icon: (
      <svg className={iconCls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    ),
  },
];

function SidebarGroup({ title, items }: { title: string; items: NavItem[] }) {
  return (
    <div className="mb-6">
      <p className="px-3 mb-2 text-[11px] uppercase tracking-wider font-semibold text-gray-500">{title}</p>
      <ul className="space-y-0.5">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
                    : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`
              }
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Вложенная группа: заголовок + подпункты с отступом. */
function SidebarNavGroup({ group }: { group: NavGroup }) {
  return (
    <div className="mb-6">
      <p className="px-3 mb-2 text-[11px] uppercase tracking-wider font-semibold text-gray-500 flex items-center gap-2">
        {group.icon}
        {group.title}
      </p>
      <ul className="space-y-0.5">
        {group.items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end
              className={({ isActive }) =>
                `flex items-center gap-2.5 pl-5 pr-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
                    : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`
              }
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white flex">
      {/* Мобильная шапка */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-gray-900/95 backdrop-blur border-b border-white/10 flex items-center justify-between px-4">
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-lg hover:bg-white/10 text-gray-300"
          aria-label="Открыть меню"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>
        <span className="font-bold text-sm">Админ-панель</span>
        <button
          onClick={handleLogout}
          className="p-2 rounded-lg hover:bg-white/10 text-gray-300"
          aria-label="Выйти"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </header>

      {/* Оверлей для мобильных */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/60" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Сайдбар */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-gray-900 border-r border-white/10 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 flex items-center justify-between px-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <img src="/logo.png" className="w-[70px]" alt="" />
            <div className="leading-tight">
              <p className="font-bold text-sm">Изоком Пласт</p>
              <p className="text-[11px] text-gray-500">Панель управления</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-gray-400"
            aria-label="Закрыть меню"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
 
        <nav className="flex-1 overflow-y-auto px-3 py-5">
<SidebarGroup title="Страницы" items={staticPagesItems} />
<SidebarNavGroup group={articlePagesGroup} />
<SidebarNavGroup group={projectsGroup} />
<SidebarNavGroup group={contactsGroup} />
<SidebarGroup title="Каталог" items={catalogItems} />
<SidebarGroup title="Новости" items={newsItems} />
        </nav>

        <div className="p-3 border-t border-white/10">
          {user?.email && (
            <div className="px-3 py-1.5 mb-1 text-[12px] text-gray-500 truncate" title={user.email}>
              {user.email}
            </div>
          )}
          <button
            onClick={() => setChangePasswordOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Сменить пароль
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Выйти
          </button>
        </div>
      </aside>

      {/* Контент */}
      <main className="flex-1 min-w-0 pt-14 lg:pt-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <Outlet />
        </div>
      </main>

      {changePasswordOpen && (
        <ChangePasswordModal onClose={() => setChangePasswordOpen(false)} />
      )}
    </div>
  );
}