import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { Alat } from '@fp-pweb/shared';
import { Badge, Button, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/molecules';
import { AppShell } from '@/components/templates/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { getAlatImageSrc } from '@/lib/alatImages';
import { getErrorMessage } from '@/lib/formErrors';
import { formatRupiah, formatVoltase } from '@/lib/format';
import { alatService } from '@/services/alat.service';
import { UnitListSection } from './UnitListSection';

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-right text-sm text-slate-800">{children}</dd>
    </div>
  );
}

// Tautan sudah divalidasi server (hanya http:// atau https://).
function ExternalLink({ href }: { href: string | null }) {
  if (!href) return <span className="text-slate-500">Belum ada</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[#1462D8] underline underline-offset-2 hover:text-[#0F4CB8]"
    >
      Buka tautan
    </a>
  );
}

function CodeBlock({ title, code }: { title: string; code: string }) {
  return (
    <div className="space-y-2">
      <Typography variant="h3">{title}</Typography>
      <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
        {code}
      </pre>
    </div>
  );
}

export function AlatDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addItem, hasItem } = useCart();
  const isAdmin = user?.role === 'ADMIN';
  const [addedToCart, setAddedToCart] = useState(false);

  const [alat, setAlat] = useState<Alat | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);

  // Muat alat berdasarkan parameter :id pada URL.
  useEffect(() => {
    if (!id) return undefined;

    let active = true;
    setIsLoading(true);
    setError(null);

    alatService
      .get(id)
      .then((data) => {
        if (active) setAlat(data);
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

  // Dipanggil setelah unit berubah: stokTersedia di server ikut berubah.
  function refreshAlat() {
    if (!id) return;
    alatService.get(id).then(setAlat).catch(() => undefined);
  }

  const kembali = (
    <Button variant="secondary" size="sm" onClick={() => navigate('/alat')}>
      Kembali ke daftar
    </Button>
  );

  return (
    <AppShell>
      {isLoading ? (
        <LoadingState label="Memuat alat..." />
      ) : error ? (
        <ErrorBanner message={error} action={kembali} />
      ) : !alat ? (
        <EmptyState
          title="Alat tidak ditemukan"
          description="Alat yang Anda cari tidak ada atau sudah dihapus."
          action={kembali}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-2">
              <Typography variant="h2">{alat.nama}</Typography>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">{alat.kategori?.nama ?? 'Tanpa kategori'}</Badge>
                {alat.lacakUnit && <Badge tone="neutral">Berunit</Badge>}
                {alat.bolehAutoApprove && <Badge tone="success">Auto-approve</Badge>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {kembali}
              {alat.stokTersedia > 0 && (
                <Button
                  size="sm"
                  variant={addedToCart || hasItem(alat.id) ? 'secondary' : 'primary'}
                  onClick={() => {
                    if (addedToCart) {
                      navigate('/peminjaman/baru');
                      return;
                    }
                    addItem(alat, 1);
                    setAddedToCart(true);
                  }}
                >
                  {addedToCart
                    ? 'Lihat Keranjang'
                    : hasItem(alat.id)
                      ? '+ Tambah Lagi ke Keranjang'
                      : '+ Keranjang'}
                </Button>
              )}
              {isAdmin && (
                <Button size="sm" onClick={() => navigate(`/alat/${alat.id}/edit`)}>
                  Ubah
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)]">
              {getAlatImageSrc(alat) ? (
                <img
                  src={getAlatImageSrc(alat) ?? undefined}
                  alt={alat.nama}
                  className="h-48 w-full object-cover"
                />
              ) : (
                <div className="flex h-48 items-center justify-center bg-[#F4F8FF] text-sm font-semibold text-[#1462D8]">
                  {alat.kategori?.nama ?? 'Perangkat IoT'}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-sky-100 bg-white p-5 shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)]">
              <Typography variant="h3">Ketersediaan</Typography>
              <div className="flex items-end gap-3">
                <span className="text-4xl font-extrabold tracking-tight text-[#1462D8]">
                  {alat.stokTersedia}
                </span>
                <span className="pb-1 text-sm text-slate-500">dari {alat.stokTotal} unit</span>
              </div>
              <Badge tone={alat.stokTersedia > 0 ? 'success' : 'danger'}>
                {alat.stokTersedia > 0 ? 'Tersedia' : 'Habis'}
              </Badge>
            </div>

            <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)]">
              <Typography variant="h3">Informasi</Typography>
              <dl className="mt-2 divide-y divide-slate-100">
                <InfoRow label="Lokasi">{alat.lokasi ?? '-'}</InfoRow>
                <InfoRow label="Voltase">{formatVoltase(alat.voltage)}</InfoRow>
                <InfoRow label="Harga ganti">{formatRupiah(alat.hargaGanti)}</InfoRow>
              </dl>
            </div>
          </div>

          {alat.lacakUnit && (
            <UnitListSection alatId={alat.id} isAdmin={isAdmin} onChanged={refreshAlat} />
          )}
          
          <div className="space-y-3 rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-5">
            <Typography variant="h3">Deskripsi</Typography>
            <Typography variant="muted">{alat.deskripsi ?? 'Belum ada deskripsi.'}</Typography>
          </div>

          <div className="rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-5">
            <Typography variant="h3">Dokumen</Typography>
            <dl className="mt-2 divide-y divide-slate-100">
              <InfoRow label="Diagram pinout">
                <ExternalLink href={alat.pinoutUrl} />
              </InfoRow>
              <InfoRow label="Datasheet">
                <ExternalLink href={alat.datasheetUrl} />
              </InfoRow>
            </dl>
          </div>

          {(alat.starterCodeArduino || alat.starterCodePlatformio) && (
            <div className="space-y-5 rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-5">
              <Typography variant="h2">Kode awal</Typography>
              {alat.starterCodeArduino && (
                <CodeBlock title="Arduino IDE" code={alat.starterCodeArduino} />
              )}
              {alat.starterCodePlatformio && (
                <CodeBlock title="PlatformIO" code={alat.starterCodePlatformio} />
              )}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}