import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import type { HealthStatus } from '@fp-pweb/shared';
import { IotOrigamiBrandMark } from '@/components/atoms/IotOrigamiArt';
import {
  HamburgerMenuButton,
  MobileNavDrawer,
  NAV_ITEMS,
} from '@/components/organisms/MobileNavDrawer';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { cn } from '@/lib/cn';

export interface NavbarProps {
  health?: HealthStatus;
  isHealthLoading?: boolean;
  isHealthError?: boolean;
}

export function Navbar({ health, isHealthLoading, isHealthError }: NavbarProps) {
  const { user, logout } = useAuth();
  const { totalJenis } = useCart();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const dbDot = (() => {
    if (isHealthLoading) return { label: 'Memeriksa API', color: 'bg-sky-200 animate-pulse' };
    if (isHealthError || !health) return { label: 'API Offline', color: 'bg-rose-400' };
    if (health.database === 'connected') {
      return { label: 'NeonDB Connected', color: 'bg-emerald-300' };
    }
    return { label: 'API Online', color: 'bg-amber-300' };
  })();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/15 bg-gradient-to-r from-[#0B53C8] via-[#1C77E6] to-[#3B9BF8] text-white shadow-[0_8px_24px_-12px_rgba(11,83,200,0.45)]">
        <div className="mx-auto flex h-20 max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex shrink-0 items-center gap-3">
            {user && (
              <HamburgerMenuButton
                isOpen={isMenuOpen}
                onClick={() => setIsMenuOpen(true)}
                badgeCount={totalJenis}
              />
            )}
            <Link
              to="/"
              className="flex shrink-0 items-center gap-3 whitespace-nowrap text-white hover:opacity-95"
            >
              <IotOrigamiBrandMark />
              <div className="leading-tight">
                <span className="block text-sm font-extrabold tracking-wider">IOTLAB ITS</span>
                <span className="block text-[11px] font-medium text-sky-100/90">
                  Peminjaman Alat Lab
                </span>
              </div>
            </Link>
          </div>

        {user && (
          <nav
            className="hidden items-center gap-0.5 lg:flex"
            aria-label="Navigasi utama"
          >
            {NAV_ITEMS.filter((item) => !item.adminOnly || user.role === 'ADMIN').map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium transition-all xl:px-3 xl:text-[13px]',
                    isActive
                      ? 'bg-white/20 text-white shadow-xs backdrop-blur-xs'
                      : 'text-sky-100 hover:bg-white/10 hover:text-white',
                  )
                }
              >
                {item.label}
                {item.to === '/peminjaman/baru' && totalJenis > 0 && (
                  <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-[#1462D8] shadow-xs">
                    {totalJenis}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-2">
          <span
            title={dbDot.label}
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-sky-50 2xl:inline-flex"
          >
            <span className={cn('h-2 w-2 rounded-full', dbDot.color)} />
            {dbDot.label}
          </span>

          {user && (
            <div className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-xs backdrop-blur-xs sm:flex">
              <span className="max-w-[105px] truncate font-medium text-white">{user.name}</span>
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold tracking-wide',
                  user.role === 'ADMIN'
                    ? 'bg-amber-300 text-slate-900'
                    : 'bg-white/25 text-white',
                )}
              >
                {user.role}
              </span>
            </div>
          )}

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-white/55 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white hover:text-[#0F5BD8]"
            >
              Keluar
            </button>
          )}
        </div>
      </div>
    </header>

      <MobileNavDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        user={user}
        totalJenis={totalJenis}
        onLogout={handleLogout}
        dbStatus={dbDot}
      />
    </>
  );
}
