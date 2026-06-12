import {
  BarChart3,
  Boxes,
  ClipboardList,
  FileBarChart,
  FolderTree,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import clsx from 'clsx';

import { useAuth } from '../context/AuthContext.jsx';
import { canManageInventory, canViewAdminReports } from '../utils/permissions.js';

const baseNav = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['Admin', 'Inventory Manager', 'Staff'] },
  { label: 'Assets', path: '/assets', icon: Boxes, roles: ['Admin', 'Inventory Manager', 'Staff'] },
  { label: 'Borrow Requests', path: '/borrow-requests', icon: ClipboardList, roles: ['Admin', 'Inventory Manager'] },
  { label: 'My Borrowed Assets', path: '/my-borrowed-assets', icon: PackageCheck, roles: ['Admin', 'Inventory Manager', 'Staff'] },
  { label: 'Categories', path: '/categories', icon: FolderTree, roles: ['Admin', 'Inventory Manager'] },
  { label: 'Locations', path: '/locations', icon: MapPin, roles: ['Admin', 'Inventory Manager'] },
  { label: 'Users', path: '/users', icon: Users, roles: ['Admin'] },
  { label: 'Audit Logs', path: '/audit-logs', icon: History, roles: ['Admin'] },
  { label: 'Reports', path: '/reports', icon: FileBarChart, roles: ['Admin'] },
];

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const navItems = baseNav.filter((item) => item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-red-100 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
            <BarChart3 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-lg font-black tracking-normal text-slate-950">StockIt</p>
            <p className="text-xs font-medium text-slate-500">Inventory Control</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              title={item.label}
              onClick={onNavigate}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold transition',
                  isActive
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-red-100 p-4">
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              {user.name?.slice(0, 1)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.role}</p>
            </div>
          </div>
          <button type="button" className="btn-secondary mt-3 w-full" onClick={handleLogout} title="Sign out of StockIt">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-red-100 bg-white lg:block">
        <SidebarContent />
      </aside>

      <div
        className={clsx(
          'fixed inset-0 z-40 bg-slate-950/45 transition lg:hidden',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 w-80 max-w-[88vw] border-r border-red-100 bg-white transition-transform lg:hidden',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex justify-end px-4 pt-4">
          <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close navigation menu">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <SidebarContent onNavigate={() => setOpen(false)} />
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button type="button" className="icon-btn lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation menu" title="Open menu">
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div>
              <p className="text-sm font-bold text-slate-950">StockIt Workspace</p>
              <p className="hidden text-xs text-slate-500 sm:block">
                {canManageInventory(user.role)
                  ? 'Manage assets, requests, locations, and categories'
                  : 'Find available assets and track your requests'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
            <Shield className={clsx('h-4 w-4', canViewAdminReports(user.role) ? 'text-brand-600' : 'text-slate-400')} aria-hidden="true" />
            <span>{user.role}</span>
          </div>
        </header>

        <main className="min-h-[calc(100vh-4rem)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
