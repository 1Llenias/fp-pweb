import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import type { Peminjaman } from '@fp-pweb/shared';
import { Badge, Button, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/molecules';
import { BeritaAcaraModal } from '@/components/organisms/BeritaAcaraModal';
import { AppShell } from '@/components/templates/AppShell';
import { useAuth } from '@/context/AuthContext';
import { readFlash } from '@/lib/flash';
import { buildBomCsv, buildBomMarkdown, downloadTextFile } from '@/lib/bomExporter';
import { getErrorMessage } from '@/lib/formErrors';
import { formatDate, formatDateTime } from '@/lib/format';
import { formatKodePeminjaman, getDisplayStatus } from '@/lib/peminjamanStatus';
import { peminjamanService } from '@/services/peminjaman.service';

export function PengajuanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [flash, setFlash] = useState<string | null>(() => readFlash(location.state));
  const [peminjaman, setPeminjaman] = useState<Peminjaman | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [isBeritaAcaraOpen, setIsBeritaAcaraOpen] = useState(false);

  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    setIsLoading(true);
    setError(null);

    peminjamanService
      .get(id)
      .then((data) => {
        if (active) setPeminjaman(data);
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
  }, [id]);

  async function handleBatalkan() {
    if (!peminjaman) return;
    const kode = formatKodePeminjaman(peminjaman);
    const ok = window.confirm(
      `Batalkan pengajuan ${kode}? Pengajuan yang dibatalkan akan dihapus permanen.`,
    );
    if (!ok) return;

    setIsDeleting(true);
    setActionError(null);
    try {
      await peminjamanService.remove(peminjaman.id);
      navigate('/peminjaman/saya', {
        replace: true,
        state: { flash: `Pengajuan ${kode} berhasil dibatalkan.` },
      });
    } catch (err: unknown) {
      setActionError(getErrorMessage(err));
      setIsDeleting(false);
    }
  }

  function handleDownloadCsv() {
    if (!peminjaman) return;
    const kode = formatKodePeminjaman(peminjaman);
    downloadTextFile(`BOM-${kode}.csv`, buildBomCsv(peminjaman), 'text/csv;charset=utf-8');
  }

  function handleDownloadMarkdown() {
    if (!peminjaman) return;
    const kode = formatKodePeminjaman(peminjaman);
    downloadTextFile(
      `BOM-${kode}.md`,
      buildBomMarkdown(peminjaman),
      'text/markdown;charset=utf-8',
    );
  }

  async function handleCopyMarkdown() {
    if (!peminjaman) return;
    try {
      await navigator.clipboard.writeText(buildBomMarkdown(peminjaman));
      setCopiedMarkdown(true);
      window.setTimeout(() => setCopiedMarkdown(false), 2000);
    } catch {
      setActionError('Gagal menyalin ke clipboard. Silakan gunakan tombol Unduh Markdown.');
    }
  }

  const tombolKembali = (
    <Button size="sm" variant="secondary" onClick={() => navigate('/peminjaman/saya')}>
      Kembali ke Pengajuan Saya
    </Button>
  );

  const isOwner = Boolean(peminjaman && user && peminjaman.userId === user.id);
  const canModify = Boolean(isOwner && peminjaman?.status === 'DIAJUKAN');
  const totalUnit = peminjaman?.detail.reduce((sum, d) => sum + d.jumlah, 0) ?? 0;

  return (
    <AppShell>
      {isLoading ? (
        <LoadingState label="Memuat detail pengajuan..." />
      ) : error ? (
        <ErrorBanner message={error} action={tombolKembali} />
      ) : !peminjaman ? (
        <EmptyState
          title="Pengajuan tidak ditemukan"
          description="Pengajuan yang Anda cari tidak tersedia atau tidak dapat diakses."
          action={tombolKembali}
        />
      ) : (
        <div className="space-y-6">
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

          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <Typography variant="h2">{formatKodePeminjaman(peminjaman)}</Typography>
                <Badge tone={getDisplayStatus(peminjaman.status, peminjaman.tanggalKembali).tone}>
                  {getDisplayStatus(peminjaman.status, peminjaman.tanggalKembali).label}
                </Badge>
                {peminjaman.diprosesPada && !peminjaman.diprosesOlehId && (
                  <Badge tone="neutral">Auto-Approve</Badge>
                )}
              </div>
              <Typography variant="caption">
                Diajukan pada {formatDateTime(peminjaman.createdAt)} · Kode verifikasi:{' '}
                <span className="font-mono text-slate-600">{peminjaman.kodeVerifikasi}</span>
              </Typography>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {tombolKembali}
              {(peminjaman.status === 'DISETUJUI' || peminjaman.status === 'DIKEMBALIKAN') && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setIsBeritaAcaraOpen(true)}
                >
                  Berita Acara &amp; TTD
                </Button>
              )}
              {canModify && (
                <>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/peminjaman/${peminjaman.id}/edit`)}
                  >
                    Ubah Pengajuan
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    isLoading={isDeleting}
                    onClick={() => void handleBatalkan()}
                  >
                    Batalkan
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Alasan Penolakan (jika DITOLAK) */}
          {peminjaman.status === 'DITOLAK' && peminjaman.alasanTolak && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <div className="font-semibold text-rose-100">Alasan Penolakan Admin</div>
              <p className="mt-1">{peminjaman.alasanTolak}</p>
            </div>
          )}

          {/* Ringkasan Jadwal & Informasi */}
          <section className="grid gap-4 rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-5 sm:grid-cols-2">
            <div>
              <Typography variant="caption" as="div">
                Tanggal Pinjam
              </Typography>
              <div className="mt-1 text-sm font-medium text-slate-800">
                {formatDate(peminjaman.tanggalPinjam)}
              </div>
            </div>
            <div>
              <Typography variant="caption" as="div">
                Tanggal Kembali
              </Typography>
              <div className="mt-1 text-sm font-medium text-slate-800">
                {formatDate(peminjaman.tanggalKembali)}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Typography variant="caption" as="div">
                Keperluan
              </Typography>
              <div className="mt-1 text-sm text-slate-700">
                {peminjaman.keperluan || <span className="italic text-slate-500">Tidak ada catatan</span>}
              </div>
            </div>
            {peminjaman.diprosesPada && (
              <div>
                <Typography variant="caption" as="div">
                  Diproses Admin Pada
                </Typography>
                <div className="mt-1 text-sm text-slate-700">
                  {formatDateTime(peminjaman.diprosesPada)}
                </div>
              </div>
            )}
            {peminjaman.dikembalikanPada && (
              <div>
                <Typography variant="caption" as="div">
                  Dikembalikan Pada
                </Typography>
                <div className="mt-1 text-sm text-slate-700">
                  {formatDateTime(peminjaman.dikembalikanPada)}
                </div>
              </div>
            )}
          </section>

          {/* Tabel Daftar Alat + P1 BOM Exporter */}
          <section className="space-y-4 rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Typography variant="h3">Daftar Alat Dipinjam</Typography>
                <Badge tone="neutral">
                  {peminjaman.detail.length} jenis · {totalUnit} unit
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="secondary" onClick={handleDownloadCsv}>
                  Export BOM (CSV)
                </Button>
                <Button size="sm" variant="secondary" onClick={handleDownloadMarkdown}>
                  Export BOM (Markdown)
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void handleCopyMarkdown()}>
                  {copiedMarkdown ? 'Markdown Tersalin!' : 'Salin Markdown'}
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-sky-100">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-sky-100 bg-[#F8FBFF] text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">No</th>
                    <th className="px-4 py-2.5">Nama Alat</th>
                    <th className="px-4 py-2.5 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {peminjaman.detail.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-[#EBF3FF]/30">
                      <td className="px-4 py-2.5 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-2.5">
                        <Link
                          to={`/alat/${item.alatId}`}
                          className="font-medium text-[#1462D8] hover:text-[#0F4CB8] hover:underline"
                        >
                          {item.alat?.nama ?? item.alatId}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium text-slate-800">
                        {item.jumlah} unit
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <BeritaAcaraModal
            isOpen={isBeritaAcaraOpen}
            onClose={() => setIsBeritaAcaraOpen(false)}
            peminjaman={peminjaman}
          />
        </div>
      )}
    </AppShell>
  );
}
