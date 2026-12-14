import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { IotOrigamiBrandMark, IotOrigamiHeroScene } from '@/components/atoms/IotOrigamiArt';
import {
  HamburgerMenuButton,
  MobileNavDrawer,
  NAV_ITEMS,
} from '@/components/organisms/MobileNavDrawer';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { cn } from '@/lib/cn';

export interface IotLightShellProps {
  heroVariant?: 'user' | 'admin';
  heroContent: ReactNode;
  floatingOverlap?: ReactNode;
  footerBand?: ReactNode;
  children: ReactNode;
}

/**
 * Isolated bright sky-blue & white readable IoT Lab shell (max-w-[1380px], spacious h-20 navbar).
 */
export function IotLightShell({
  heroVariant = 'user',
  heroContent,
  floatingOverlap,
  footerBand,
  children,
}: IotLightShellProps) {
  const { user, logout } = useAuth();
  const { totalJenis } = useCart();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F2F7FD] text-slate-800">
      {/* Sky-Blue Gradient Hero + Spacious Top Navbar */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0B53C8] via-[#1C77E6] to-[#56B3FF] text-white">
        <IotOrigamiHeroScene
          variant={heroVariant}
          className="absolute bottom-0 right-0 h-[90%] w-full max-w-[740px] opacity-90 sm:opacity-100"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
        />

        {/* Spacious Non-Wrapping Navbar */}
        <header className="relative z-20 border-b border-white/15">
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
                className="hidden items-center gap-0.5 lg:flex xl:gap-1"
                aria-label="Navigasi utama"
              >
                {NAV_ITEMS.filter((item) => !item.adminOnly || user.role === 'ADMIN').map(
                  (item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium transition-all xl:px-3 xl:text-sm',
                          isActive
                            ? 'bg-white/20 text-white shadow-xs backdrop-blur-xs'
                            : 'text-sky-100 hover:bg-white/10 hover:text-white',
                        )
                      }
                    >
                      {item.label}
                      {item.to === '/peminjaman/baru' && totalJenis > 0 && (
                        <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-[#1462D8] shadow-xs">
                          {totalJenis}
                        </span>
                      )}
                    </NavLink>
                  ),
                )}
              </nav>
            )}

            <div className="flex shrink-0 items-center gap-3">
              {user && (
                <div className="hidden items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs backdrop-blur-xs sm:flex">
                  <span className="max-w-[150px] truncate font-medium text-white">{user.name}</span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide',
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
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/55 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white hover:text-[#0F5BD8]"
                >
                  Keluar
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Hero Copy Slot */}
        <div
          className={cn(
            'relative z-10 mx-auto max-w-[1380px] px-6 pt-12 lg:px-10 lg:pt-16',
            floatingOverlap ? 'pb-24 sm:pb-28' : 'pb-14 sm:pb-16',
          )}
        >
          {heroContent}
        </div>
      </div>

      {/* Floating Overlapping Card */}
      {floatingOverlap && (
        <div className="relative z-20 mx-auto -mt-14 w-full max-w-[1380px] px-6 sm:-mt-16 lg:px-10">
          {floatingOverlap}
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1380px] flex-1 space-y-10 px-6 py-10 sm:py-12 lg:px-10">
        {children}
      </main>

      {/* Bottom Blue Stats / Info Band */}
      {footerBand ? (
        <footer className="mt-auto">{footerBand}</footer>
      ) : (
        <footer className="mt-auto bg-gradient-to-r from-[#0F5BD8] via-[#1C77E6] to-[#3B9BF8] py-6 text-white">
          <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2 px-6 text-xs text-sky-100 lg:px-10">
            <span>ET234305 Pemrograman Web · Sistem Peminjaman Alat Laboratorium IoT ITS</span>
            <span>Atomic Design TSX · Express · Prisma · NeonDB</span>
          </div>
        </footer>
      )}

      <MobileNavDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        user={user}
        totalJenis={totalJenis}
        onLogout={handleLogout}
      />
    </div>
  );
}
