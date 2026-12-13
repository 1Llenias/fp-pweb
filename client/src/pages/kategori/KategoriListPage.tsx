import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { Kategori, PaginatedResponse } from '@fp-pweb/shared';
import { Button, Input, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/molecules';
import { AppShell } from '@/components/templates/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/lib/formErrors';
import { kategoriService } from '@/services/kategori.service';

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: 'nama:asc', label: 'Nama (A-Z)' },
  { value: 'nama:desc', label: 'Nama (Z-A)' },
  { value: 'createdAt:desc', label: 'Terbaru' },
  { value: 'createdAt:asc', label: 'Terlama' },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

const SORT_PARAMS: Record<SortValue, { sortBy: string; sortOrder: 'asc' | 'desc' }> = {
  'nama:asc': { sortBy: 'nama', sortOrder: 'asc' },
  'nama:desc': { sortBy: 'nama', sortOrder: 'desc' },
  'createdAt:desc': { sortBy: 'createdAt', sortOrder: 'desc' },
  'createdAt:asc': { sortBy: 'createdAt', sortOrder: 'asc' },
};

// Pesan sukses dikirim dari halaman form lewat state navigasi: navigate('/kategori', { state: { flash } }).
function readFlash(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'flash' in state) {
    const { flash } = state as { flash: unknown };
    if (typeof flash === 'string') return flash;
  }
  return null;
}

export function KategoriListPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const navigate = useNavigate();
  const location = useLocation();

  // Kondisi pencarian, urutan, dan halaman
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim());
  const [sort, setSort] = useState<SortValue>('nama:asc');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  // Data dari API
  const [result, setResult] = useState<PaginatedResponse<Kategori> | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pesan sukses dan alur hapus
  const [flash, setFlash] = useState<string | null>(readFlash(location.state));
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Bersihkan state navigasi agar pesan sukses tidak muncul lagi saat halaman di-refresh.
  useEffect(() => {
    if (location.state !== null && location.state !== undefined) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  // Ambil data setiap kali pencarian, urutan, halaman, atau reloadKey berubah.
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    kategoriService
      .list({ search: debouncedSearch, ...SORT_PARAMS[sort], page, limit: PAGE_SIZE })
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
  }, [debouncedSearch, sort, page, reloadKey]);

  async function handleDelete(id: string) {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await kategoriService.remove(id);
      setFlash('Kategori berhasil dihapus');
      // Jika yang dihapus item terakhir di halaman ini, mundur satu halaman.
      if (result && result.items.length === 1 && page > 1) setPage(page - 1);
      else setReloadKey((key) => key + 1);
    } catch (err) {
      setDeleteError(getErrorMessage(err));
    } finally {
      setConfirmId(null);
      setIsDeleting(false);
    }
  }

  const items = result?.items ?? [];
  const pagination = result?.pagination;
  const hasFilter = debouncedSearch !== '';

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <Typography variant="h2">Kategori Alat</Typography>
            <Typography variant="muted">
              Kelompok alat laboratorium untuk memudahkan pencarian.
            </Typography>
          </div>
          {isAdmin && <Button onClick={() => navigate('/kategori/baru')}>Tambah Kategori</Button>}
        </div>

        {flash && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-sm text-emerald-300"
          >
            <span className="flex-1 leading-relaxed">{flash}</span>
            <button
              type="button"
              onClick={() => setFlash(null)}
              aria-label="Tutup"
              className="rounded px-1 text-emerald-300/70 transition-colors hover:text-emerald-200"
            >
              &times;
            </button>
          </div>
        )}

        {deleteError && <ErrorBanner message={deleteError} onDismiss={() => setDeleteError(null)} />}

        <div className="flex flex-wrap gap-3">
          <div className="min-w-0 flex-1 sm:max-w-xs">
            <Input
              aria-label="Cari kategori"
              placeholder="Cari nama kategori..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            aria-label="Urutkan kategori"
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
          <LoadingState label="Memuat kategori..." />
        ) : items.length === 0 ? (
          <EmptyState
            title={hasFilter ? 'Kategori tidak ditemukan' : 'Belum ada kategori'}
            description={
              hasFilter
                ? `Tidak ada kategori yang cocok dengan "${debouncedSearch}".`
                : 'Tambahkan kategori pertama untuk mulai mengelompokkan alat.'
            }
            action={
              hasFilter ? (
                <Button variant="secondary" size="sm" onClick={() => setSearch('')}>
                  Hapus pencarian
                </Button>
              ) : isAdmin ? (
                <Button size="sm" onClick={() => navigate('/kategori/baru')}>
                  Tambah Kategori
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
                    <th className="px-4 py-3 font-medium">Nama</th>
                    <th className="px-4 py-3 font-medium">Deskripsi</th>
                    <th className="px-4 py-3 text-right font-medium">Jumlah Alat</th>
                    {isAdmin && <th className="px-4 py-3 text-right font-medium">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {items.map((kategori) => (
                    <tr key={kategori.id} className="bg-slate-900/40">
                      <td className="px-4 py-3 font-medium text-slate-100">{kategori.nama}</td>
                      <td className="px-4 py-3 text-slate-400">{kategori.deskripsi ?? '-'}</td>
                      <td className="px-4 py-3 text-right text-slate-300">
                        {kategori.jumlahAlat ?? 0}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          {confirmId === kategori.id ? (
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-xs text-slate-400">Hapus kategori ini?</span>
                              <Button
                                variant="danger"
                                size="sm"
                                isLoading={isDeleting}
                                onClick={() => void handleDelete(kategori.id)}
                              >
                                Ya, hapus
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={isDeleting}
                                onClick={() => setConfirmId(null)}
                              >
                                Batal
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => navigate(`/kategori/${kategori.id}/edit`)}
                              >
                                Ubah
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                  setDeleteError(null);
                                  setConfirmId(kategori.id);
                                }}
                              >
                                Hapus
                              </Button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Typography variant="caption">
                  Halaman {pagination.page} dari {pagination.totalPages} ({pagination.total}{' '}
                  kategori)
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