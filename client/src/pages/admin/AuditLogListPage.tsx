import { useEffect, useState } from 'react';
import type { AuditLogItem, PaginatedResponse } from '@fp-pweb/shared';
import { Badge, Button, Input, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/molecules';
import { AppShell } from '@/components/templates/AppShell';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/formErrors';
import { auditService } from '@/services/audit.service';

const PAGE_SIZE = 15;

// Filter entitas yang umum dipakai modul lain (boleh dikosongkan).
const ENTITAS_OPTIONS = ['Peminjaman', 'Alat', 'UnitAlat', 'Kategori', 'User'] as const;

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Terbaru' },
  { value: 'createdAt:asc', label: 'Terlama' },
  { value: 'aksi:asc', label: 'Aksi (A-Z)' },
  { value: 'entitas:asc', label: 'Entitas (A-Z)' },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

const SORT_PARAMS: Record<SortValue, { sortBy: string; sortOrder: 'asc' | 'desc' }> = {
  'createdAt:desc': { sortBy: 'createdAt', sortOrder: 'desc' },
  'createdAt:asc': { sortBy: 'createdAt', sortOrder: 'asc' },
  'aksi:asc': { sortBy: 'aksi', sortOrder: 'asc' },
  'entitas:asc': { sortBy: 'entitas', sortOrder: 'asc' },
};

function formatWaktu(iso: string): string {
  try {
    return new Date(iso).toLocaleString('id-ID', { hour12: false });
  } catch {
    return iso;
  }
}

export function AuditLogListPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim());
  const [entitas, setEntitas] = useState('');
  const [sort, setSort] = useState<SortValue>('createdAt:desc');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [result, setResult] = useState<PaginatedResponse<AuditLogItem> | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    auditService
      .list({
        search: debouncedSearch,
        entitas: entitas || undefined,
        ...SORT_PARAMS[sort],
        page,
        limit: PAGE_SIZE,
      })
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, entitas, sort, page, reloadKey]);

  const items = result?.items ?? [];
  const pagination = result?.pagination;
  const hasFilter = debouncedSearch !== '' || entitas !== '';

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <Typography variant="h2">Audit Trail</Typography>
          <Typography variant="muted">
            Riwayat perubahan data yang dicatat lewat logAudit() di dalam transaksi.
          </Typography>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="min-w-0 flex-1 sm:max-w-xs">
            <Input
              aria-label="Cari log audit"
              placeholder="Cari aksi, entitas, atau user..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            aria-label="Filter entitas"
            value={entitas}
            onChange={(event) => {
              setEntitas(event.target.value);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 text-sm text-slate-100 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
          >
            <option value="">Semua entitas</option>
            {ENTITAS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <select
            aria-label="Urutkan log audit"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as SortValue);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 text-sm text-slate-100 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/50"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <ErrorBanner
            message={error}
            action={
              <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
                Coba lagi
              </Button>
            }
          />
        ) : isLoading && !result ? (
          <LoadingState label="Memuat log audit..." />
        ) : items.length === 0 ? (
          <EmptyState
            title={hasFilter ? 'Log tidak ditemukan' : 'Belum ada log'}
            description={
              hasFilter
                ? 'Tidak ada log yang cocok dengan filter saat ini.'
                : 'Log akan muncul setelah ada aksi yang memanggil logAudit().'
            }
            action={
              hasFilter ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setEntitas('');
                  }}
                >
                  Hapus filter
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            <div
              className={cn(
                'overflow-x-auto rounded-xl border border-slate-800 transition-opacity',
                isLoading && 'opacity-60',
              )}
            >
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Waktu</th>
                    <th className="px-4 py-3 font-medium">User</th>
                    <th className="px-4 py-3 font-medium">Aksi</th>
                    <th className="px-4 py-3 font-medium">Entitas</th>
                    <th className="px-4 py-3 font-medium">Alasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {items.map((log) => {
                    const expanded = expandedId === log.id;
                    return (
                      <tr key={log.id} className="bg-slate-900/40 align-top">
                        <td className="whitespace-nowrap px-4 py-3 text-slate-300">
                          {formatWaktu(log.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          {log.user?.name ?? log.userId ?? 'sistem'}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="neutral">{log.aksi}</Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : log.id)}
                            className="text-left text-indigo-300 hover:text-indigo-200"
                            title="Lihat detail data"
                          >
                            {log.entitas} · {log.entitasId}
                          </button>
                          {expanded && (
                            <pre className="mt-2 max-w-md overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/80 p-2 text-xs text-slate-400">
                              {JSON.stringify(
                                { sebelum: log.dataSebelum, sesudah: log.dataSesudah },
                                null,
                                2,
                              )}
                            </pre>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-400">{log.alasan ?? '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Typography variant="caption">
                  Halaman {pagination.page} dari {pagination.totalPages} ({pagination.total} log)
                </Typography>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1 || isLoading}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= pagination.totalPages || isLoading}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Berikutnya
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
