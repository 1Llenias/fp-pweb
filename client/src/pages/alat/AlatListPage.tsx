import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { Alat, PaginatedResponse } from '@fp-pweb/shared';
import { Badge, Button, Input, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/molecules';
import { SmartKitSection } from '@/components/organisms/SmartKitSection';
import { AppShell } from '@/components/templates/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useDebounce } from '@/hooks/useDebounce';
import { useKategoriOptions } from '@/hooks/useKategoriOptions';
import { getAlatImageSrc } from '@/lib/alatImages';
import { cn } from '@/lib/cn';
import { readFlash } from '@/lib/flash';
import { getErrorMessage } from '@/lib/formErrors';
import { selectClassName } from '@/lib/styles';
import { alatService } from '@/services/alat.service';

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: 'nama:asc', label: 'Nama (A-Z)' },
  { value: 'nama:desc', label: 'Nama (Z-A)' },
  { value: 'stokTersedia:desc', label: 'Stok terbanyak' },
  { value: 'stokTersedia:asc', label: 'Stok tersedikit' },
  { value: 'createdAt:desc', label: 'Terbaru' },
] as const;

type SortValue = (typeof SORT_OPTIONS)[number]['value'];

const SORT_PARAMS: Record<SortValue, { sortBy: string; sortOrder: 'asc' | 'desc' }> = {
  'nama:asc': { sortBy: 'nama', sortOrder: 'asc' },
  'nama:desc': { sortBy: 'nama', sortOrder: 'desc' },
  'stokTersedia:desc': { sortBy: 'stokTersedia', sortOrder: 'desc' },
  'stokTersedia:asc': { sortBy: 'stokTersedia', sortOrder: 'asc' },
  'createdAt:desc': { sortBy: 'createdAt', sortOrder: 'desc' },
};

export function AlatListPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const navigate = useNavigate();
  const location = useLocation();
  const kategori = useKategoriOptions();

  // Pencarian, filter, urutan, dan halaman
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search.trim());
  const [kategoriId, setKategoriId] = useState('');
  const [tersediaSaja, setTersediaSaja] = useState(false);
  const [sort, setSort] = useState<SortValue>('nama:asc');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  // Data dari API
  const [result, setResult] = useState<PaginatedResponse<Alat> | undefined>(undefined);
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

  // Ambil data setiap kali pencarian, filter, urutan, halaman, atau reloadKey berubah.
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    alatService
      .list({
        search: debouncedSearch,
        kategoriId,
        tersedia: tersediaSaja ? true : undefined,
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
  }, [debouncedSearch, kategoriId, tersediaSaja, sort, page, reloadKey]);

  async function handleDelete(id: string) {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await alatService.remove(id);
      setFlash('Alat berhasil dihapus');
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

  function resetFilter() {
    setSearch('');
    setKategoriId('');
    setTersediaSaja(false);
    setPage(1);
  }

  const items = result?.items ?? [];
  const pagination = result?.pagination;
  const hasFilter = debouncedSearch !== '' || kategoriId !== '' || tersediaSaja;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <Typography variant="h2">Daftar Alat</Typography>
            <Typography variant="muted">
              Katalog alat dan komponen IoT beserta ketersediaan stoknya.
            </Typography>
          </div>
          {isAdmin && <Button onClick={() => navigate('/alat/baru')}>Tambah Alat</Button>}
        </div>

        {flash && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700"
          >
            <span className="flex-1 leading-relaxed">{flash}</span>
            <button
              type="button"
              onClick={() => setFlash(null)}
              aria-label="Tutup"
              className="rounded px-1 text-emerald-600/80 transition-colors hover:text-emerald-800"
            >
              &times;
            </button>
          </div>
        )}

        {deleteError && <ErrorBanner message={deleteError} onDismiss={() => setDeleteError(null)} />}
        {kategori.error && <ErrorBanner message={`Pilihan kategori gagal dimuat: ${kategori.error}`} />}

        <SmartKitSection />

        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1 sm:max-w-xs">
            <Input
              aria-label="Cari alat"
              placeholder="Cari nama alat..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="w-full sm:w-52">
            <select
              aria-label="Filter kategori"
              value={kategoriId}
              onChange={(event) => {
                setKategoriId(event.target.value);
                setPage(1);
              }}
              className={selectClassName()}
            >
              <option value="">Semua kategori</option>
              {kategori.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-44">
            <select
              aria-label="Urutkan alat"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as SortValue);
                setPage(1);
              }}
              className={selectClassName()}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={tersediaSaja}
              onChange={(event) => {
                setTersediaSaja(event.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-slate-300 bg-white accent-indigo-500"
            />
            Hanya yang tersedia
          </label>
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
          <LoadingState label="Memuat alat..." />
        ) : items.length === 0 ? (
          <EmptyState
            title={hasFilter ? 'Alat tidak ditemukan' : 'Belum ada alat'}
            description={
              hasFilter
                ? 'Tidak ada alat yang cocok dengan pencarian atau filter yang dipilih.'
                : 'Tambahkan alat pertama untuk mulai mengisi katalog.'
            }
            action={
              hasFilter ? (
                <Button variant="secondary" size="sm" onClick={resetFilter}>
                  Hapus filter
                </Button>
              ) : isAdmin ? (
                <Button size="sm" onClick={() => navigate('/alat/baru')}>
                  Tambah Alat
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            <div
              className={cn(
                'overflow-x-auto rounded-xl border border-sky-100 transition-opacity',
                isLoading && 'opacity-60',
              )}
            >
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F4F8FF] text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nama</th>
                    <th className="px-4 py-3 font-medium">Kategori</th>
                    <th className="px-4 py-3 font-medium">Stok (tersedia / total)</th>
                    <th className="px-4 py-3 font-medium">Lokasi</th>
                    {isAdmin && <th className="px-4 py-3 text-right font-medium">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((alat) => (
                    <tr key={alat.id} className="bg-white">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {getAlatImageSrc(alat) && (
                            <img
                              src={getAlatImageSrc(alat) ?? undefined}
                              alt={alat.nama}
                              loading="lazy"
                              className="h-10 w-14 shrink-0 rounded-lg border border-sky-100 object-cover"
                            />
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/alat/${alat.id}`}
                              className="font-semibold text-slate-800 hover:text-[#1462D8]"
                            >
                              {alat.nama}
                            </Link>
                            {alat.lacakUnit && <Badge tone="neutral">Berunit</Badge>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{alat.kategori?.nama ?? '-'}</td>
                      <td className="px-4 py-3">
                        <Badge tone={alat.stokTersedia > 0 ? 'success' : 'danger'}>
                          {alat.stokTersedia} / {alat.stokTotal}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{alat.lokasi ?? '-'}</td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          {confirmId === alat.id ? (
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-xs text-slate-500">Hapus alat ini?</span>
                              <Button
                                variant="danger"
                                size="sm"
                                isLoading={isDeleting}
                                onClick={() => void handleDelete(alat.id)}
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
                                onClick={() => navigate(`/alat/${alat.id}/edit`)}
                              >
                                Ubah
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
                                onClick={() => {
                                  setDeleteError(null);
                                  setConfirmId(alat.id);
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
                  Halaman {pagination.page} dari {pagination.totalPages} ({pagination.total} alat)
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