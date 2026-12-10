import { Link, useNavigate } from 'react-router';
import type { HealthStatus } from '@fp-pweb/shared';
import { Badge, Button, Typography } from '@/components/atoms';
import { StatusPill } from '@/components/molecules';
import { useAuth } from '@/context/AuthContext';

export interface NavbarProps {
  health?: HealthStatus;
  isHealthLoading?: boolean;
  isHealthError?: boolean;
}

export function Navbar({ health, isHealthLoading, isHealthError }: NavbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const pill = (() => {
    if (isHealthLoading) return { label: 'Checking API...', tone: 'neutral' as const };
    if (isHealthError || !health) return { label: 'API Offline', tone: 'danger' as const };
    if (health.database === 'connected') {
      return { label: 'API & NeonDB Connected', tone: 'success' as const };
    }
    return { label: 'API Online · NeonDB Not Configured', tone: 'warning' as const };
  })();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 text-white hover:opacity-90">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-sm font-bold text-indigo-400 ring-1 ring-indigo-500/30">
            FP
          </span>
          <div>
            <Typography variant="h3" as="span" className="block leading-none">
              FP Pemrograman Web
            </Typography>
            <Typography variant="caption" className="block">
              Atomic TSX · Express · Prisma · NeonDB
            </Typography>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin/peminjaman"
              className="text-xs font-medium text-slate-300 hover:text-white sm:text-sm"
            >
              Pengajuan
            </Link>
          )}
          <StatusPill label={pill.label} tone={pill.tone} />
          {user && (
            <div className="hidden items-center gap-2 sm:flex">
              <Typography variant="caption" as="span" className="text-slate-300">
                {user.name}
              </Typography>
              <Badge tone={user.role === 'ADMIN' ? 'warning' : 'neutral'}>{user.role}</Badge>
            </div>
          )}
          {user && (
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              Logout
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
