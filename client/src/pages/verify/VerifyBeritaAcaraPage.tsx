import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { VerifikasiBeritaAcara } from '@fp-pweb/shared';
import { Badge, Button, Typography } from '@/components/atoms';
import { IotOrigamiBrandMark } from '@/components/atoms/IotOrigamiArt';
import { ErrorBanner, LoadingState } from '@/components/molecules';
import { formatDate, formatDateTime } from '@/lib/format';
import { getDisplayStatus } from '@/lib/peminjamanStatus';
import { ApiClientError } from '@/lib/apiClient';
import { getErrorMessage } from '@/lib/formErrors';
import { verifyService } from '@/services/verify.service';

export function VerifyBeritaAcaraPage() {
  const { kode } = useParams<{ kode: string }>();
  const [data, setData] = useState<VerifikasiBeritaAcara | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!kode) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);
    setNotFound(false);
    setError(null);

    verifyService
      .getByKode(kode)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 404) {
          setNotFound(true);
          return;
        }
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [kode]);

  const totalUnit = data?.detail.reduce((sum, item) => sum + item.jumlah, 0) ?? 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#F2F7FD] text-slate-800">
      <header className="bg-gradient-to-r from-[#0B53C8] via-[#1C77E6] to-[#3B9BF8] text-white shadow-md">
        <div className="mx-auto flex h-20 max-w-4xl items-center justify-between px-6">
          <Link to="/" className="flex items-center gap-3 text-white hover:opacity-95">
            <IotOrigamiBrandMark />
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-wider">IOTLAB ITS</span>
              <span className="block text-[11px] font-medium text-sky-100/90">
                Verifikasi Berita Acara Peminjaman
              </span>
            </div>
          </Link>
          <Link to="/login">
            <Button
              size="sm"
              variant="secondary"
              className="border-white/40 bg-white/15 text-white hover:bg-white hover:text-[#0F5BD8]"
            >
              Masuk Aplikasi
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
        {isLoading ? (
          <LoadingState label="Memverifikasi kode dokumen di database..." />
        ) : notFound ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
            <Badge tone="danger">Tidak Terverifikasi</Badge>
            <Typography variant="h2" className="mt-3">
              Kode Verifikasi Tidak Ditemukan
            </Typography>
            <p className="mt-2 text-sm text-slate-600">
              Kode <span className="font-mono font-semibold">{kode ?? '—'}</span> tidak terdaftar
              dalam catatan Peminjaman Alat Laboratorium IoT ITS.
            </p>
            <div className="mt-6">
              <Link to="/">
                <Button size="sm">Kembali ke Beranda</Button>
              </Link>
            </div>
          </div>
        ) : error ? (
          <ErrorBanner message={error} />
        ) : data ? (
          <div className="space-y-6 rounded-2xl border border-sky-100 bg-white p-6 shadow-[0_18px_40px_-24px_rgba(20,98,216,0.22)] sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sky-100 pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="success">Dokumen Terverifikasi</Badge>
                  <Badge tone={getDisplayStatus(data.status, data.tanggalKembali).tone}>
                    {getDisplayStatus(data.status, data.tanggalKembali).label}
                  </Badge>
                  {data.autoApproved && <Badge tone="neutral">Auto-Approve</Badge>}
                </div>
                <Typography variant="h2" className="mt-3">
                  Berita Acara Peminjaman Alat Lab IoT
                </Typography>
                <p className="mt-1 text-xs text-slate-500">
                  Kode Verifikasi:{' '}
                  <span className="font-mono font-semibold text-[#0F5BD8]">
                    {data.kodeVerifikasi}
                  </span>
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => window.print()} className="print:hidden">
                Cetak Bukti
              </Button>
            </div>

            <div className="grid gap-4 rounded-xl border border-sky-100 bg-[#F8FBFF] p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <span className="text-xs font-semibold uppercase text-slate-400">Peminjam</span>
                <p className="mt-0.5 font-semibold text-slate-900">{data.pemohonNama}</p>
              </div>
              <div>
                <span className="text-xs font-semibold uppercase text-slate-400">
                  Jadwal Peminjaman
                </span>
                <p className="mt-0.5 font-medium text-slate-900">
                  {formatDate(data.tanggalPinjam)} s/d {formatDate(data.tanggalKembali)}
                </p>
              </div>
              <div>
                <span className="text-xs font-semibold uppercase text-slate-400">
                  Disetujui / Diproses Oleh
                </span>
                <p className="mt-0.5 font-medium text-slate-900">
                  {data.autoApproved
                    ? 'Sistem (Auto-Approve)'
                    : data.diprosesOlehNama ?? 'Menunggu Admin'}
                </p>
              </div>
              <div>
                <span className="text-xs font-semibold uppercase text-slate-400">Diproses Pada</span>
                <p className="mt-0.5 text-slate-800">{formatDateTime(data.diprosesPada)}</p>
              </div>
              <div>
                <span className="text-xs font-semibold uppercase text-slate-400">
                  Dikembalikan Pada
                </span>
                <p className="mt-0.5 text-slate-800">{formatDateTime(data.dikembalikanPada)}</p>
              </div>
              <div>
                <span className="text-xs font-semibold uppercase text-slate-400">Keperluan</span>
                <p className="mt-0.5 text-slate-800">{data.keperluan ?? '—'}</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <Typography variant="h3">Daftar Perangkat ({totalUnit} unit)</Typography>
              <div className="overflow-hidden rounded-xl border border-sky-100">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F4F8FF] text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">No</th>
                      <th className="px-4 py-3">Nama Alat</th>
                      <th className="px-4 py-3 text-right">Jumlah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.detail.map((item, idx) => (
                      <tr key={item.alatId}>
                        <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{item.namaAlat}</td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-800">
                          {item.jumlah} unit
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}
      </main>

      <footer className="mt-auto bg-gradient-to-r from-[#0F5BD8] via-[#1C77E6] to-[#3B9BF8] py-5 text-white print:hidden">
        <div className="mx-auto max-w-4xl px-6 text-center text-xs text-sky-100">
          ET234305 Pemrograman Web · Verifikasi Resmi Laboratorium IoT ITS
        </div>
      </footer>
    </div>
  );
}
