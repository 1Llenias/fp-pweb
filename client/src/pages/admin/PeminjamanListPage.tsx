import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { PaginatedResponse, Peminjaman, SelectOption, StatusPeminjaman } from '@fp-pweb/shared';
import { Badge, Button, Input, Select, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState, StatusPill } from '@/components/molecules';
import { PeminjamanKanbanBoard } from '@/components/organisms';
import { AppShell } from '@/components/templates/AppShell';
import { useDebounce } from '@/hooks/useDebounce';
import { getErrorMessage } from '@/lib/formErrors';
import { formatDate } from '@/lib/format';
import { formatKodePeminjaman, getDisplayStatus } from '@/lib/peminjamanStatus';
import { dropdownService } from '@/services/dropdown.service';
import { peminjamanService } from '@/services/peminjaman.service';
import type { PeminjamanSortBy } from '@/types/peminjaman.types';

const PAGE_SIZE = 10;
const KANBAN_LIMIT = 100;

type ViewMode = 'table' | 'kanban';

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Terbaru diajukan' },
  { value: 'createdAt:asc', label: 'Terlama diajukan' },
  { value: 'tanggalPinjam:asc', label: 'Tanggal pinjam terdekat' },
  { value: 'tanggalKembali:asc', label: 'Tenggat kembali terdekat' },
  { value: 'status:asc', label: 'Status (A–Z)' },
] as const;

function parseSort(value: string): { sortBy: PeminjamanSortBy; sortOrder: 'asc' | 'desc' } {
  const [sortBy, sortOrder] = value.split(':');
  return {
    sortBy: (sortBy as PeminjamanSortBy) ?? 'createdAt',
    sortOrder: sortOrder === 'asc' ? 'asc' : 'desc',
  };
}

export function PeminjamanListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const viewMode: ViewMode = searchParams.get('view') === 'kanban' ? 'kanban' : 'table';

  const [searchInput, setSearchInput] = useState('');
  const search = useDebounce(searchInput.trim(), 300);

  const [status, setStatus] = useState<StatusPeminjaman | 'ALL'>('ALL');
  const [statusOptions, setStatusOptions] = useState<SelectOption[]>([]);
  const [sortValue, setSortValue] = useState<string>(SORT_OPTIONS[0].value);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [data, setData] = useState<PaginatedResponse<Peminjaman> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function setViewMode(next: ViewMode) {
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'kanban') {
      nextParams.set('view', 'kanban');
    } else {
      nextParams.delete('view');
    }
    setSearchParams(nextParams, { replace: true });
    setPage(1);
  }

  useEffect(() => {
    let active = true;
    dropdownService
      .statusPeminjaman()
      .then((options) => {
        if (active) setStatusOptions(options);
      })
      .catch(() => {
        // Dropdown gagal tidak memblokir halaman daftar; user tetap bisa melihat semua status.
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    const { sortBy, sortOrder } = parseSort(sortValue);
    const effectiveStatus = viewMode === 'kanban' ? 'ALL' : status;
    const effectivePage = viewMode === 'kanban' ? 1 : page;
    const effectiveLimit = viewMode === 'kanban' ? KANBAN_LIMIT : PAGE_SIZE;

    peminjamanService
      .list({
        search,
        status: effectiveStatus,
        sortBy,
        sortOrder,
        page: effectivePage,
        limit: effectiveLimit,
      })
      .then((result) => {
        if (active) setData(result);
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
  }, [search, status, sortValue, page, reloadKey, viewMode]);

  const pagination = data?.pagination;
  const isFiltered = Boolean(search) || (viewMode === 'table' && status !== 'ALL');
  const startRow =
    pagination && pagination.total > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0;
  const endRow = pagination ? Math.min(pagination.page * pagination.limit, pagination.total) : 0;

  return (
    <AppShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <Badge tone="neutral">Operasional Admin · Peminjaman</Badge>
            <Typography variant="h1">Pengajuan Peminjaman</Typography>
            <Typography variant="muted" className="max-w-2xl">
              Daftar pengajuan dari seluruh peminjam. Setujui, tolak, atau catat pengembalian dari
              tampilan tabel, papan Kanban drag-and-drop, maupun halaman detail agar stok alat dan
              audit log diperbarui dalam satu transaksi.
            </Typography>
          </div>

          <div
            role="group"
            aria-label="Mode tampilan pengajuan"
            className="inline-flex rounded-lg border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-1"
          >
            <Button
              size="sm"
              variant={viewMode === 'table' ? 'primary' : 'ghost'}
              onClick={() => setViewMode('table')}
            >
              Tabel
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'kanban' ? 'primary' : 'ghost'}
              onClick={() => setViewMode('kanban')}
            >
              Kanban Board
            </Button>
          </div>
        </header>

        <section className="space-y-3 rounded-xl border border-sky-100 bg-white shadow-[0_10px_24px_-14px_rgba(20,98,216,0.14)] p-4">
          <div
            className={
              viewMode === 'kanban'
                ? 'grid gap-3 sm:grid-cols-[1fr_auto]'
                : 'grid gap-3 sm:grid-cols-[1fr_auto_auto]'
            }
          >
            <div>
              <label
                htmlFor="search"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500"
              >
                Cari
              </label>
              <Input
                id="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Nama peminjam, email, keperluan, atau kode verifikasi"
              />
            </div>
            {viewMode === 'table' && (
              <div>
                <label
                  htmlFor="status"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500"
                >
                  Status
                </label>
                <Select
                  id="status"
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value as StatusPeminjaman | 'ALL');
                    setPage(1);
                  }}
                  className="sm:w-44"
                >
                  <option value="ALL">Semua status</option>
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            <div>
              <label
                htmlFor="sort"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500"
              >
                Urutkan
              </label>
              <Select
                id="sort"
                value={sortValue}
                onChange={(event) => {
                  setSortValue(event.target.value);
                  setPage(1);
                }}
                className="sm:w-56"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {isFiltered && (
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchInput('');
                  setStatus('ALL');
                  setPage(1);
                }}
              >
                Reset filter
              </Button>
            </div>
          )}
        </section>

        {error && (
          <ErrorBanner
            message={error}
            action={
              <Button variant="secondary" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
                Coba lagi
              </Button>
            }
            onDismiss={() => setError(null)}
          />
        )}

        {isLoading && !data ? (
          <LoadingState label="Memuat pengajuan..." />
        ) : viewMode === 'kanban' && data ? (
          <PeminjamanKanbanBoard
            items={data.items}
            totalCount={data.pagination.total}
            onTransitionSuccess={() => setReloadKey((key) => key + 1)}
          />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="Tidak ada pengajuan"
            description={
              isFiltered
                ? 'Tidak ada pengajuan yang cocok dengan filter saat ini.'
                : 'Belum ada pengajuan yang masuk.'
            }
            action={
              isFiltered ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchInput('');
                    setStatus('ALL');
                    setPage(1);
                  }}
                >
                  Reset filter
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto rounded-xl border border-sky-100">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-[#F4F8FF] text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Pengajuan
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Peminjam
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Pinjam
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Kembali
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Item
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((row) => {
                    const display = getDisplayStatus(row.status, row.tanggalKembali);
                    const totalUnit = row.detail.reduce((sum, item) => sum + item.jumlah, 0);
                    return (
                      <tr
                        key={row.id}
                        className="border-t border-sky-100 transition-colors hover:bg-white"
                      >
                        <td className="px-4 py-3">
                          <Link
                            to={`/admin/peminjaman/${row.id}`}
                            className="font-mono text-xs text-[#1462D8] hover:text-[#1462D8]"
                          >
                            {formatKodePeminjaman(row)}
                          </Link>
                          <Typography variant="caption" as="p" className="mt-0.5">
                            Diajukan {formatDate(row.createdAt)}
                          </Typography>
                        </td>
                        <td className="px-4 py-3">
                          <Typography variant="body" as="p" className="font-medium">
                            {row.user?.name ?? row.userId}
                          </Typography>
                          <Typography variant="caption" as="p">
                            {row.user?.email ?? '—'}
                          </Typography>
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill label={display.label} tone={display.tone} />
                        </td>
                        <td className="px-4 py-3 text-slate-600">{formatDate(row.tanggalPinjam)}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {formatDate(row.tanggalKembali)}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {row.detail.length} jenis · {totalUnit} unit
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/admin/peminjaman/${row.id}`}
                            className="text-sm font-medium text-[#1462D8] hover:text-[#1462D8]"
                          >
                            Detail →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {pagination && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Typography variant="caption" as="p">
                  Menampilkan {startRow}–{endRow} dari {pagination.total} pengajuan
                  {isLoading && ' · memuat...'}
                </Typography>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page <= 1 || isLoading}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    Sebelumnya
                  </Button>
                  <Typography variant="caption" as="span" className="px-1">
                    Halaman {pagination.page} / {pagination.totalPages}
                  </Typography>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages || isLoading}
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
