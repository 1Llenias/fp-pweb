import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import type { Kit } from '@fp-pweb/shared';
import { Badge, Button, Typography } from '@/components/atoms';
import { useCart } from '@/context/CartContext';
import { kitService } from '@/services/kit.service';

export function SmartKitSection() {
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [kits, setKits] = useState<Kit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [addedKitId, setAddedKitId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    kitService
      .list(6)
      .then((res) => {
        if (active) setKits(res.items);
      })
      .catch(() => {
        if (active) setKits([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading || kits.length === 0) return null;

  function handleAddKit(kit: Kit) {
    for (const item of kit.items) {
      if (!item.alat) continue;
      addItem(
        {
          id: item.alat.id,
          nama: item.alat.nama,
          stokTersedia: item.alat.stokTersedia,
          voltage: null,
        },
        item.jumlah,
      );
    }
    setAddedKitId(kit.id);
    window.setTimeout(() => setAddedKitId(null), 2500);
  }

  return (
    <section className="space-y-3 rounded-2xl border border-sky-100 bg-gradient-to-br from-[#F4F8FF] via-white to-[#EEF5FF] p-5 shadow-[0_12px_28px_-18px_rgba(20,98,216,0.18)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Typography variant="h3">Smart Kit (Bundling Proyek)</Typography>
            <Badge tone="neutral">{kits.length} Paket</Badge>
          </div>
          <p className="mt-0.5 text-xs text-slate-600">
            Pinjam seluruh komponen penyusun proyek IoT dalam satu klik langsung ke keranjang.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => navigate('/peminjaman/baru')}>
          Buka Keranjang
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {kits.map((kit) => {
          const isTersedia = kit.tersedia !== false;
          const isAdded = addedKitId === kit.id;

          return (
            <div
              key={kit.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-sky-100 bg-white p-4 shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">{kit.nama}</h4>
                    {kit.deskripsi && (
                      <p className="mt-0.5 text-xs text-slate-500">{kit.deskripsi}</p>
                    )}
                  </div>
                  <Badge tone={isTersedia ? 'success' : 'danger'}>
                    {isTersedia ? 'Paket Tersedia' : 'Stok Kurang'}
                  </Badge>
                </div>

                <ul className="flex flex-wrap gap-1.5 pt-1">
                  {kit.items.map((item) => (
                    <li
                      key={item.alatId}
                      className="inline-flex items-center gap-1 rounded-full border border-sky-100 bg-[#F4F8FF] px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      <span>{item.alat?.nama ?? item.alatId}</span>
                      <span className="font-bold text-[#1462D8]">×{item.jumlah}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">{kit.items.length} komponen</span>
                <Button
                  size="sm"
                  disabled={!isTersedia}
                  onClick={() => handleAddKit(kit)}
                >
                  {isAdded ? 'Masuk Keranjang ✓' : '+ Pinjam 1 Paket'}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
