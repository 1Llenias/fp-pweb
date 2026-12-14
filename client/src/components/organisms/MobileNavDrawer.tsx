import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import type { User } from '@fp-pweb/shared';
import { IotOrigamiBrandMark } from '@/components/atoms/IotOrigamiArt';
import { cn } from '@/lib/cn';

export interface NavItem {
  to: string;
  label: string;
  adminOnly?: boolean;
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/alat', label: 'Alat' },
  { to: '/kategori', label: 'Kategori' },
  { to: '/peminjaman/saya', label: 'Pengajuan Saya' },
  { to: '/peminjaman/baru', label: 'Keranjang' },
  { to: '/admin', label: 'Dashboard', adminOnly: true, end: true },
  { to: '/admin/peminjaman', label: 'Pengajuan', adminOnly: true },
  { to: '/admin/audit', label: 'Audit', adminOnly: true },
  { to: '/admin/trust', label: 'Trust', adminOnly: true },
  { to: '/admin/reminder', label: 'Reminder', adminOnly: true },
];

export interface HamburgerMenuButtonProps {
  isOpen: boolean;
  onClick: () => void;
  badgeCount?: number;
}

export function HamburgerMenuButton({
  isOpen,
  onClick,
  badgeCount = 0,
}: HamburgerMenuButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Buka menu navigasi"
      aria-expanded={isOpen}
      aria-controls="mobile-nav-drawer"
      className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/30 bg-white/10 text-white backdrop-blur-xs transition-colors hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white/60 lg:hidden"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <line x1="4" y1="6" x2="20" y2="6" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <line x1="4" y1="18" x2="20" y2="18" />
      </svg>
      {badgeCount > 0 && (
        <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-300 px-1 text-[10px] font-bold text-slate-900 shadow-xs">
          {badgeCount}
        </span>
      )}
    </button>
  );
}

export interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user?: User | null;
  totalJenis: number;
  onLogout: () => void;
  dbStatus?: { label: string; color: string };
}

export function MobileNavDrawer({
  isOpen,
  onClose,
  user,
  totalJenis,
  onLogout,
  dbStatus,
}: MobileNavDrawerProps) {
  const location = useLocation();
  const prevPathRef = useRef(location.pathname);

  useEffect(() => {
    if (prevPathRef.current !== location.pathname) {
      prevPathRef.current = location.pathname;
      if (isOpen) {
        onClose();
      }
    }
  }, [location.pathname, isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !user) return null;

  const userItems = NAV_ITEMS.filter((item) => !item.adminOnly);
  const adminItems = user.role === 'ADMIN' ? NAV_ITEMS.filter((item) => item.adminOnly) : [];

  return (
    <div
      id="mobile-nav-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Menu navigasi"
      className="fixed inset-0 z-50 flex lg:hidden"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Tutup menu navigasi"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs transition-opacity"
      />

      {/* Slide-over Sidebar Panel */}
      <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white text-slate-800 shadow-2xl">
        {/* Sky-Blue Drawer Header */}
        <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#0B53C8] via-[#1C77E6] to-[#3B9BF8] px-5 py-4 text-white">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 text-white hover:opacity-95"
          >
            <IotOrigamiBrandMark />
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-wider">IOTLAB ITS</span>
              <span className="block text-[11px] font-medium text-sky-100/90">
                Peminjaman Alat Lab
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* User Profile Card */}
        <div className="border-b border-[#DCEBFE] bg-[#F4F8FF] px-5 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide',
                user.role === 'ADMIN'
                  ? 'bg-amber-200 text-amber-950'
                  : 'bg-[#DCEBFE] text-[#0F5BD8]',
              )}
            >
              {user.role}
            </span>
          </div>

          {dbStatus && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#DCEBFE] bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              <span className={cn('h-2 w-2 rounded-full', dbStatus.color)} />
              {dbStatus.label}
            </div>
          )}
        </div>

        {/* Scrollable Navigation Links */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Menu samping">
          <div>
            <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Menu Utama
            </p>
            <ul className="space-y-1">
              {userItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors',
                        isActive
                          ? 'border border-[#C6DFFF] bg-[#EBF4FF] font-semibold text-[#0F5BD8]'
                          : 'font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900',
                      )
                    }
                  >
                    <span>{item.label}</span>
                    {item.to === '/peminjaman/baru' && totalJenis > 0 && (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1462D8] px-1.5 text-[11px] font-bold text-white">
                        {totalJenis}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          {adminItems.length > 0 && (
            <div>
              <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Area Admin
              </p>
              <ul className="space-y-1">
                {adminItems.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors',
                          isActive
                            ? 'border border-[#C6DFFF] bg-[#EBF4FF] font-semibold text-[#0F5BD8]'
                            : 'font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900',
                        )
                      }
                    >
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>

        {/* Drawer Footer */}
        <div className="border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100"
          >
            Keluar
          </button>
        </div>
      </aside>
    </div>
  );
}
