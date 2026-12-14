import { useCallback, useEffect, useState } from 'react';
import type { SelectOption, StatusUnit, UnitAlat } from '@fp-pweb/shared';
import { Badge, Button, Select, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, LoadingState } from '@/components/molecules';
import { getErrorMessage } from '@/lib/formErrors';
import { dropdownService } from '@/services/dropdown.service';
import { unitService } from '@/services/unit.service';
import { UnitFormModal } from './UnitFormModal';

const TONE: Record<string, 'neutral' | 'success' | 'warning' | 'danger'> = {
  READY: 'success',
  DIPINJAM: 'warning',
  MAINTENANCE: 'neutral',
  RUSAK: 'danger',
};

interface UnitListSectionProps {
  alatId: string;
  isAdmin: boolean;
  onChanged: () => void; // dipanggil setelah perubahan, agar stok di halaman ikut diperbarui
}

export function UnitListSection({ alatId, isAdmin, onChanged }: UnitListSectionProps) {
  const [units, setUnits] = useState<UnitAlat[]>([]);
  const [opsi, setOpsi] = useState<SelectOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modal, setModal] = useState<{ unit: UnitAlat | null } | null>(null);

  const muat = useCallback(async () => {
    try {
      setUnits(await unitService.list(alatId));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [alatId]);

  useEffect(() => {
    setIsLoading(true);
    void muat();
  }, [muat]);

  useEffect(() => {
    let active = true;
    dropdownService
      .statusUnit()
      .then((data) => active && setOpsi(data))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const labelStatus = (v: string) => opsi.find((o) => o.value === v)?.label ?? v;

  async function jalankan(unitId: string, aksi: () => Promise<unknown>) {
    setBusyId(unitId);
    setError(null);
    try {
      await aksi();
      await muat();
      onChanged();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  function hapus(unit: UnitAlat) {
    if (!window.confirm(`Hapus unit ${unit.kode}?`)) return;
    void jalankan(unit.id, () => unitService.remove(unit.id));
  }

  return (
    <div className="space-y-4 rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-5">
      <div className="flex items-center justify-between gap-3">
        <Typography variant="h3">Unit Fisik</Typography>
        {isAdmin && (
          <Button size="sm" onClick={() => setModal({ unit: null })}>
            + Tambah Unit
          </Button>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      {isLoading ? (
        <LoadingState label="Memuat unit..." />
      ) : units.length === 0 ? (
        <EmptyState title="Belum ada unit" description="Unit fisik untuk alat ini belum ditambahkan." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-slate-500">
              <tr>
                <th className="py-2 pr-3">Kode</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Catatan</th>
                <th className="py-2 pr-3">Peminjam terakhir</th>
                {isAdmin && <th className="py-2 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {units.map((u) => (
                <tr key={u.id} className="text-slate-800">
                  <td className="py-2.5 pr-3 font-mono">{u.kode}</td>
                  <td className="py-2.5 pr-3">
                    {isAdmin && u.status !== 'DIPINJAM' ? (
                      <Select
                        value={u.status}
                        disabled={busyId === u.id}
                        onChange={(e) =>
                          void jalankan(u.id, () =>
                            unitService.setStatus(u.id, { status: e.target.value as StatusUnit }),
                          )
                        }
                      >
                        {opsi
                          .filter((o) => o.value !== 'DIPINJAM')
                          .map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                      </Select>
                    ) : (
                      <Badge tone={TONE[u.status] ?? 'neutral'}>{labelStatus(u.status)}</Badge>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-slate-600">{u.catatanKondisi ?? '-'}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{u.peminjamTerakhir?.name ?? '-'}</td>
                  {isAdmin && (
                    <td className="py-2.5 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busyId === u.id}
                          onClick={() => setModal({ unit: u })}
                        >
                          Ubah
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busyId === u.id}
                          onClick={() => hapus(u)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <UnitFormModal
          alatId={alatId}
          unit={modal.unit}
          statusOptions={opsi}
          onClose={() => setModal(null)}
          onSaved={() => {
            void muat();
            onChanged();
          }}
        />
      )}
    </div>
  );
}