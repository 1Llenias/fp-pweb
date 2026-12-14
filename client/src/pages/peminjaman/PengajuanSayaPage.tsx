import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { PaginatedResponse, Peminjaman, SelectOption, StatusPeminjaman } from '@fp-pweb/shared';
import { Badge, Button, Input, Select, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/molecules';
import { AppShell } from '@/components/templates/AppShell';
import { useDebounce } from '@/hooks/useDebounce';
import { readFlash } from '@/lib/flash';
import { getErrorMessage } from '@/lib/formErrors';
import { formatDate } from '@/lib/format';
import { formatKodePeminjaman, getDisplayStatus } from '@/lib/peminjamanStatus';
import { dropdownService } from '@/services/dropdown.service';
import { peminjamanService } from '@/services/peminjaman.service';

const PAGE_LIMIT = 10;

type SortOption = 'createdAt:desc' | 'createdAt:asc' | 'tanggalPinjam:asc' | 'tanggalKembali:asc';

export function PengajuanSayaPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const [flash, setFlash] = useState<string | null>(() => readFlash(location.state));
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState<StatusPeminjaman | 'ALL'>('ALL');
  const [sortOption, setSortOption] = useState<SortOption>('createdAt:desc');
  const [page, setPage] = useState(1);

  const [statusOptions, setStatusOptions] = useState<SelectOption[]>([]);
  const [data, setData] = useState<PaginatedResponse<Peminjaman> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Ambil opsi status dari endpoint dropdown backend (sesuai ketentuan brief)
  useEffect(() => {
    let active = true;
    dropdownService
      .statusPeminjaman()
      .then((options) => {
        if (active) setStatusOptions(options);
      })
      .catch(() => {
        // Jika dropdown gagal, filter tetap dapat berjalan tanpa memblokir daftar
      });
    return () => {
      active = false;
    };
  }, []);

  // Reset ke halaman 1 setiap kali filter/search/sort berubah
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, sortOption]);

  const fetchList = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const [sortBy, sortOrder] = sortOption.split(':') as [
      'createdAt' | 'tanggalPinjam' | 'tanggalKembali',
      'asc' | 'desc',
    ];

    try {
      const result = await peminjamanService.listSaya({
        search: debouncedSearch.trim() || undefined,
        status: statusFilter,
        sortBy,
        sortOrder,
        page,
        limit: PAGE_LIMIT,
      });
      setData(result);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, sortOption, page]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  async function handleBatalkan(peminjaman: Peminjaman) {
    const kode = formatKodePeminjaman(peminjaman);
    const konfirmasi = window.confirm(
      `Batalkan pengajuan ${kode}? Pengajuan yang dibatalkan akan dihapus permanen.`,
    );
    if (!konfirmasi) return;

    setDeletingId(peminjaman.id);
    setActionError(null);
    try {
      await peminjamanService.remove(peminjaman.id);
      setFlash(`Pengajuan ${kode} berhasil dibatalkan.`);
      await fetchList();
    } catch (err: unknown) {
      setActionError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  const items = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <Typography variant="h2">Pengajuan Saya</Typography>
            <Typography variant="muted">
              Pantau status pengajuan peminjaman alat IoT Anda, ubah, atau batalkan selama masih berstatus Diajukan.
            </Typography>
          </div>
          <Button onClick={() => navigate('/peminjaman/baru')}>+ Ajukan Peminjaman</Button>
        </div>

        {flash && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            <span>{flash}</span>
            <button
              type="button"
              onClick={() => setFlash(null)}
              className="text-xs text-emerald-700 underline hover:text-emerald-100"
            >
              Tutup
            </button>
          </div>
        )}

        {actionError && <ErrorBanner message={actionError} />}

        {/* Filter, Search, Sort */}
        <div className="grid gap-3 rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-4 sm:grid-cols-3">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari keperluan atau nama alat..."
            aria-label="Cari pengajuan"
          />

          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusPeminjaman | 'ALL')}
            aria-label="Filter status pengajuan"
          >
            <option value="ALL">Semua Status</option>
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value as SortOption)}
            aria-label="Urutkan pengajuan"
          >
            <option value="createdAt:desc">Terbaru diajukan</option>
            <option value="createdAt:asc">Terlama diajukan</option>
            <option value="tanggalPinjam:asc">Tanggal pinjam terdekat</option>
            <option value="tanggalKembali:asc">Tanggal kembali terdekat</option>
          </Select>
        </div>

        {/* Konten Daftar */}
        {isLoading ? (
          <LoadingState label="Memuat daftar pengajuan Anda..." />
        ) : error ? (
          <ErrorBanner
            message={error}
            action={
              <Button size="sm" variant="secondary" onClick={() => void fetchList()}>
                Coba lagi
              </Button>
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            title="Belum ada pengajuan peminjaman"
            description={
              debouncedSearch || statusFilter !== 'ALL'
                ? 'Tidak ada pengajuan yang cocok dengan filter saat ini.'
                : 'Pilih alat dari katalog atau langsung buat pengajuan peminjaman baru.'
            }
            action={
              debouncedSearch || statusFilter !== 'ALL' ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('ALL');
                  }}
                >
                  Reset filter
                </Button>
              ) : (
                <Button size="sm" onClick={() => navigate('/peminjaman/baru')}>
                  Buat Pengajuan Pertama
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)]">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-sky-100 bg-white shadow-xl/90 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Kode & Keperluan</th>
                    <th className="px-4 py-3">Jadwal Pinjam</th>
                    <th className="px-4 py-3">Daftar Alat</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((pjm) => {
                    const statusBadge = getDisplayStatus(pjm.status, pjm.tanggalKembali);
                    const totalUnit = pjm.detail.reduce((sum, d) => sum + d.jumlah, 0);
                    const canModify = pjm.status === 'DIAJUKAN';

                    return (
                      <tr key={pjm.id} className="hover:bg-[#EBF3FF]/40">
                        <td className="px-4 py-3">
                          <Link
                            to={`/peminjaman/${pjm.id}`}
                            className="font-mono text-xs font-semibold text-[#1462D8] hover:text-[#0F4CB8] hover:underline"
                          >
                            {formatKodePeminjaman(pjm)}
                          </Link>
                          <p className="mt-0.5 text-slate-700">
                            {pjm.keperluan || <span className="italic text-slate-500">Tanpa catatan keperluan</span>}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <div>{formatDate(pjm.tanggalPinjam)}</div>
                          <div className="text-slate-500">s/d {formatDate(pjm.tanggalKembali)}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <div className="font-medium text-slate-800">
                            {pjm.detail.length} jenis ({totalUnit} unit)
                          </div>
                          <div className="mt-0.5 line-clamp-1 text-slate-500">
                            {pjm.detail
                              .map((d) => `${d.alat?.nama ?? 'Alat'} ×${d.jumlah}`)
                              .join(', ')}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={statusBadge.tone}>{statusBadge.label}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => navigate(`/peminjaman/${pjm.id}`)}
                            >
                              Detail
                            </Button>
                            {canModify && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => navigate(`/peminjaman/${pjm.id}/edit`)}
                                >
                                  Ubah
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger"
                                  isLoading={deletingId === pjm.id}
                                  onClick={() => void handleBatalkan(pjm)}
                                >
                                  Batalkan
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
                <span>
                  Menampilkan halaman <strong className="text-slate-700">{pagination.page}</strong> dari{' '}
                  <strong className="text-slate-700">{pagination.totalPages}</strong> (total{' '}
                  <strong className="text-slate-700">{pagination.total}</strong> pengajuan)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Sebelumnya
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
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
