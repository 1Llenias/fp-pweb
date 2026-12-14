import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { Peminjaman } from '@fp-pweb/shared';
import { Badge, Button, Typography } from '@/components/atoms';
import { SignaturePad } from '@/components/molecules/SignaturePad';
import { formatDate, formatDateTime } from '@/lib/format';
import { formatKodePeminjaman, getDisplayStatus } from '@/lib/peminjamanStatus';

interface StoredSignatures {
  peminjam: string | null;
  admin: string | null;
}

function storageKey(kodeVerifikasi: string) {
  return `iotlab_berita_acara_ttd:${kodeVerifikasi}`;
}

function readStoredSignatures(kodeVerifikasi: string): StoredSignatures {
  try {
    const raw = window.localStorage.getItem(storageKey(kodeVerifikasi));
    if (!raw) return { peminjam: null, admin: null };
    const parsed = JSON.parse(raw) as Partial<StoredSignatures>;
    return {
      peminjam: typeof parsed.peminjam === 'string' ? parsed.peminjam : null,
      admin: typeof parsed.admin === 'string' ? parsed.admin : null,
    };
  } catch {
    return { peminjam: null, admin: null };
  }
}

export interface BeritaAcaraModalProps {
  isOpen: boolean;
  onClose: () => void;
  peminjaman: Peminjaman;
  adminName?: string;
}

export function BeritaAcaraModal({
  isOpen,
  onClose,
  peminjaman,
  adminName = 'Admin Laboratorium IoT ITS',
}: BeritaAcaraModalProps) {
  const [signatures, setSignatures] = useState<StoredSignatures>(() =>
    readStoredSignatures(peminjaman.kodeVerifikasi),
  );

  useEffect(() => {
    if (!isOpen) return;
    setSignatures(readStoredSignatures(peminjaman.kodeVerifikasi));

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, peminjaman.kodeVerifikasi]);

  if (!isOpen) return null;

  const display = getDisplayStatus(peminjaman.status, peminjaman.tanggalKembali);
  const totalUnit = peminjaman.detail.reduce((sum, item) => sum + item.jumlah, 0);
  const verifyPath = `/verify/${peminjaman.kodeVerifikasi}`;
  const verifyFullUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${verifyPath}` : verifyPath;

  function updateSignature(role: 'peminjam' | 'admin', dataUrl: string | null) {
    const next: StoredSignatures = { ...signatures, [role]: dataUrl };
    setSignatures(next);
    try {
      window.localStorage.setItem(storageKey(peminjaman.kodeVerifikasi), JSON.stringify(next));
    } catch {
      // Abaikan jika storage penuh
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Berita Acara Serah Terima"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs print:static print:block print:bg-white print:p-0"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-sky-100 bg-white p-6 shadow-2xl print:max-h-none print:overflow-visible print:rounded-none print:border-0 print:p-0 print:shadow-none">
        {/* Top Action Bar (hidden when printing) */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 print:hidden">
          <div>
            <Typography variant="h3">Berita Acara & Tanda Tangan Digital</Typography>
            <p className="text-xs text-slate-500">
              Bubuhkan tanda tangan pada canvas lalu klik Cetak / Simpan PDF.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={verifyPath} target="_blank" rel="noreferrer">
              <Button size="sm" variant="secondary">
                Buka /verify
              </Button>
            </Link>
            <Button size="sm" onClick={() => window.print()}>
              Cetak / Simpan PDF
            </Button>
            <Button size="sm" variant="ghost" onClick={onClose}>
              Tutup
            </Button>
          </div>
        </div>

        {/* Formal Printable Document */}
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0F5BD8] pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#0F5BD8]">
                Laboratorium IoT · Departemen Teknologi Informasi ITS
              </p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900">
                BERITA ACARA SERAH TERIMA ALAT LABORATORIUM
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Nomor Dokumen: <span className="font-mono font-semibold">{formatKodePeminjaman(peminjaman)}</span>
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge tone={display.tone}>{display.label}</Badge>
              {peminjaman.diprosesPada && !peminjaman.diprosesOlehId && (
                <Badge tone="neutral">Auto-Approve</Badge>
              )}
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid gap-3 rounded-xl border border-sky-100 bg-[#F8FBFF] p-4 text-sm sm:grid-cols-2">
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400">Peminjam</span>
              <p className="font-semibold text-slate-900">
                {peminjaman.user?.name ?? peminjaman.userId}
              </p>
              {peminjaman.user?.email && (
                <p className="text-xs text-slate-500">{peminjaman.user.email}</p>
              )}
            </div>
            <div>
              <span className="text-xs font-semibold uppercase text-slate-400">
                Jadwal Peminjaman
              </span>
              <p className="font-medium text-slate-900">
                {formatDate(peminjaman.tanggalPinjam)} s/d {formatDate(peminjaman.tanggalKembali)}
              </p>
              <p className="text-xs text-slate-500">
                Diproses: {formatDateTime(peminjaman.diprosesPada)}
              </p>
            </div>
            <div className="sm:col-span-2">
              <span className="text-xs font-semibold uppercase text-slate-400">Keperluan</span>
              <p className="text-slate-800">{peminjaman.keperluan ?? '—'}</p>
            </div>
          </div>

          {/* Item Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F4F8FF] text-xs uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">No</th>
                  <th className="px-4 py-2.5">Nama Perangkat / Komponen</th>
                  <th className="px-4 py-2.5 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {peminjaman.detail.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="px-4 py-2.5 text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {item.alat?.nama ?? item.alatId}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-800">
                      {item.jumlah} unit
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-semibold text-slate-900">
                <tr>
                  <td colSpan={2} className="px-4 py-2.5 text-right text-xs uppercase text-slate-500">
                    Total Unit Dipinjam
                  </td>
                  <td className="px-4 py-2.5 text-right">{totalUnit} unit</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Digital Signature Pads */}
          <div className="grid gap-6 pt-2 sm:grid-cols-2">
            <SignaturePad
              label="Tanda Tangan Peminjam"
              signerName={peminjaman.user?.name ?? 'Peminjam'}
              initialDataUrl={signatures.peminjam}
              onChange={(url) => updateSignature('peminjam', url)}
            />
            <SignaturePad
              label="Tanda Tangan Admin / Asisten Lab"
              signerName={adminName}
              initialDataUrl={signatures.admin}
              onChange={(url) => updateSignature('admin', url)}
            />
          </div>

          {/* Verification Footer */}
          <div className="rounded-xl border border-sky-100 bg-[#F4F8FF] px-4 py-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Verifikasi Keaslian Dokumen</p>
            <p className="mt-0.5 break-all">
              Kode Verifikasi:{' '}
              <span className="font-mono font-semibold text-[#0F5BD8]">
                {peminjaman.kodeVerifikasi}
              </span>
            </p>
            <p className="mt-0.5 break-all">
              Tautan Publik:{' '}
              <Link to={verifyPath} className="font-mono text-[#1462D8] underline">
                {verifyFullUrl}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
