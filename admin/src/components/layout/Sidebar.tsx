import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, FileText, Users, MessageSquare, Tags, Mail, Send, Settings, LogOut, ChevronRight, ExternalLink, X
} from 'lucide-react';
import { useAdminAuth } from '../../context/AuthContext';
import { cn } from '../../utils/helpers';

const NAV_ITEMS = [
  {
    label: 'Overview',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', href: '/', roles: ['contributor', 'editor', 'admin', 'superadmin'] },
    ],
  },
  {
    label: 'Content',
    items: [
      { icon: FileText, label: 'Articles', href: '/articles', roles: ['contributor', 'editor', 'admin', 'superadmin'] },
      { icon: Tags, label: 'Categories', href: '/categories', roles: ['editor', 'admin', 'superadmin'] },
      { icon: MessageSquare, label: 'Comments', href: '/comments', roles: ['editor', 'admin', 'superadmin'] },
    ],
  },
  {
    label: 'Community',
    items: [
      { icon: Send, label: 'Submissions', href: '/submissions', roles: ['editor', 'admin', 'superadmin'] },
      { icon: Mail, label: 'Newsletter', href: '/newsletter', roles: ['editor', 'admin', 'superadmin'] },
    ],
  },
  {
    label: 'Users',
    items: [
      { icon: Users, label: 'Users', href: '/users', roles: ['admin', 'superadmin'] },
    ],
  },
  {
    label: 'System',
    items: [
      { icon: Settings, label: 'Settings', href: '/settings', roles: ['admin', 'superadmin'] },
    ],
  },
];

interface Props {
  collapsed: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function Sidebar({ collapsed, mobileOpen = false, onCloseMobile }: Props) {
  const location = useLocation();
  const { user, logout } = useAdminAuth();

  const isActive = (href: string) => {
    if (href === '/') return location.pathname === '/';
    return location.pathname.startsWith(href);
  };

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-50 lg:static lg:z-auto flex flex-col h-screen bg-sidebar-bg border-r border-white/10 transition-transform lg:transition-[width] duration-200 flex-shrink-0',
        mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0',
        collapsed ? 'lg:w-16' : 'lg:w-60'
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center h-14 border-b border-white/10 px-4 flex-shrink-0', collapsed && 'lg:justify-center lg:px-0')}>
        {collapsed ? (
          <Link to="/" className="hidden lg:flex w-9 h-9 rounded-lg bg-brand-yellow text-brand-navy items-center justify-center font-serif font-bold text-lg no-underline" aria-label="The Orbis Journal">
            O
          </Link>
        ) : null}
        <div className={cn('flex items-center justify-between w-full min-w-0', collapsed && 'lg:hidden')}>
          <Link to="/" className="flex items-center gap-0.5 no-underline truncate">
            <span className="text-[17px] font-serif font-bold text-white truncate">The Orbis Journal</span>
            <span className="text-[17px] font-serif font-bold text-brand-yellow">.</span>
          </Link>
          <span className="hidden lg:inline text-[10px] font-semibold font-sans uppercase tracking-wider text-white/60 ml-2 flex-shrink-0">CMS</span>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2" aria-label="Admin navigation">
        {NAV_ITEMS.map((group) => {
          const items = group.items.filter((item) => !item.roles || item.roles.includes(user?.role ?? ''));
          if (items.length === 0) return null;
          return (
            <div key={group.label}>
              {!collapsed && (
                <p className="sidebar-section-label">{group.label}</p>
              )}
              {items.map(({ icon: Icon, label, href }) => (
                <Link
                  key={href}
                  to={href}
                  title={collapsed ? label : undefined}
                  aria-current={isActive(href) ? 'page' : undefined}
                  className={cn(
                    'sidebar-link',
                    isActive(href) && 'sidebar-link-active',
                    collapsed && 'justify-center mx-2 px-0'
                  )}
                >
                  <Icon size={16} className={cn('flex-shrink-0', isActive(href) ? 'text-brand-yellow' : 'text-white/65')} />
                  {!collapsed && <span>{label}</span>}
                  {!collapsed && isActive(href) && (
                    <ChevronRight size={13} className="ml-auto text-brand-yellow" aria-hidden="true" />
                  )}
                </Link>
              ))}
            </div>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="border-t border-white/10 pt-2 pb-2 flex-shrink-0">
        {/* View site */}
        <a
          href={import.meta.env.VITE_CLIENT_URL || 'http://localhost:3000'}
          target="_blank"
          rel="noopener noreferrer"
          title={collapsed ? 'View Site' : undefined}
          className={cn('sidebar-link text-white/70 hover:text-white', collapsed && 'justify-center px-0')}
        >
          <ExternalLink size={15} className="flex-shrink-0" />
          {!collapsed && <span className="text-xs">View Site</span>}
        </a>

        {/* User info */}
        {!collapsed && user && (
          <div className="px-4 py-3 flex items-center gap-2.5">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-1 ring-white/20" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-brand-yellow text-brand-navy flex items-center justify-center text-xs font-bold flex-shrink-0">
                {user.name[0]}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-white/65 uppercase tracking-wide">{user.role}</p>
            </div>
          </div>
        )}

        {/* Logout */}
        <button
          onClick={logout}
          title={collapsed ? 'Sign Out' : undefined}
          className={cn('sidebar-link w-[calc(100%-1rem)] text-white/70 hover:text-white', collapsed && 'justify-center px-0')}
        >
          <LogOut size={15} className="flex-shrink-0" />
          {!collapsed && <span className="text-xs">Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
