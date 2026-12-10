import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Badge, Button, Input, Select, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState, StatusPill } from '@/components/molecules';
import { Navbar } from '@/components/organisms';
import { MainLayout } from '@/components/templates';
import { useHealth } from '@/hooks/useHealth';
import { ApiClientError } from '@/lib/apiClient';
import { formatDate } from '@/lib/format';
import {
  PEMINJAMAN_STATUS_OPTIONS,
  getDisplayStatus,
} from '@/lib/peminjamanStatus';
import { peminjamanService } from '@/services/peminjaman.service';
import type {
  PeminjamanListResponse,
  PeminjamanSortBy,
  PeminjamanStatus,
} from '@/types/peminjaman.types';

const PAGE_SIZE = 5;

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Terbaru diajukan' },
  { value: 'createdAt:asc', label: 'Terlama diajukan' },
  { value: 'tanggalPinjam:asc', label: 'Tanggal pinjam terdekat' },
  { value: 'peminjamNama:asc', label: 'Nama peminjam (A–Z)' },
] as const;

function parseSort(value: string): { sortBy: PeminjamanSortBy; sortOrder: 'asc' | 'desc' } {
  const [sortBy, sortOrder] = value.split(':');
  return {
    sortBy: (sortBy as PeminjamanSortBy) ?? 'createdAt',
    sortOrder: sortOrder === 'asc' ? 'asc' : 'desc',
  };
}

export function PeminjamanListPage() {
  const healthQuery = useHealth();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<PeminjamanStatus | 'ALL'>('ALL');
  const [sortValue, setSortValue] = useState<string>(SORT_OPTIONS[0].value);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [data, setData] = useState<PeminjamanListResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Debounce pencarian supaya tidak memanggil service tiap ketukan tombol.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    const { sortBy, sortOrder } = parseSort(sortValue);

    peminjamanService
      .list({ search, status, sortBy, sortOrder, page, limit: PAGE_SIZE })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError ? err.message : 'Gagal memuat daftar pengajuan.',
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, status, sortValue, page, reloadKey]);

  const pagination = data?.pagination;
  const isFiltered = Boolean(search) || status !== 'ALL';
  const startRow = pagination && pagination.total > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0;
  const endRow = pagination ? Math.min(pagination.page * pagination.limit, pagination.total) : 0;

  return (
    <MainLayout
      header={
        <Navbar
          health={healthQuery.data}
          isHealthLoading={healthQuery.isLoading}
          isHealthError={healthQuery.isError}
        />
      }
    >
      <div className="space-y-6">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">Modul C · Transaksi</Badge>
            <Badge tone="warning">Data contoh (mock)</Badge>
          </div>
          <Typography variant="h1">Pengajuan Peminjaman</Typography>
          <Typography variant="muted" className="max-w-2xl">
            Daftar pengajuan dari seluruh user. Setujui, tolak, atau catat pengembalian dari
            halaman detail. Stok dan audit log hanya berubah lewat aksi di halaman detail.
          </Typography>
        </header>

        <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <div>
              <label htmlFor="search" className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500">
                Cari
              </label>
              <Input
                id="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Kode pengajuan, nama, atau email peminjam"
              />
            </div>
            <div>
              <label htmlFor="status" className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500">
                Status
              </label>
              <Select
                id="status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as PeminjamanStatus | 'ALL');
                  setPage(1);
                }}
                className="sm:w-44"
              >
                <option value="ALL">Semua status</option>
                {PEMINJAMAN_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label htmlFor="sort" className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500">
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
                  setSearch('');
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
                    setSearch('');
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
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-900/80 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Pengajuan</th>
                    <th scope="col" className="px-4 py-3 font-medium">Peminjam</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 font-medium">Pinjam</th>
                    <th scope="col" className="px-4 py-3 font-medium">Kembali</th>
                    <th scope="col" className="px-4 py-3 font-medium">Item</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((row) => {
                    const display = getDisplayStatus(row.status, row.tanggalKembaliRencana);
                    return (
                      <tr
                        key={row.id}
                        className="border-t border-slate-800/80 transition-colors hover:bg-slate-900/60"
                      >
                        <td className="px-4 py-3">
                          <Link
                            to={`/admin/peminjaman/${row.id}`}
                            className="font-mono text-xs text-indigo-400 hover:text-indigo-300"
                          >
                            {row.kode}
                          </Link>
                          <Typography variant="caption" as="p" className="mt-0.5">
                            Diajukan {formatDate(row.createdAt)}
                          </Typography>
                        </td>
                        <td className="px-4 py-3">
                          <Typography variant="body" as="p" className="font-medium">
                            {row.peminjamNama}
                          </Typography>
                          <Typography variant="caption" as="p">
                            {row.peminjamEmail}
                          </Typography>
                        </td>
                        <td className="px-4 py-3">
                          <StatusPill label={display.label} tone={display.tone} />
                        </td>
                        <td className="px-4 py-3 text-slate-300">{formatDate(row.tanggalPinjam)}</td>
                        <td className="px-4 py-3 text-slate-300">
                          {formatDate(row.tanggalKembaliRencana)}
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          {row.jumlahItem} jenis · {row.totalUnit} unit
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/admin/peminjaman/${row.id}`}
                            className="text-sm font-medium text-indigo-400 hover:text-indigo-300"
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
    </MainLayout>
  );
}
