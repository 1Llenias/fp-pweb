import { useEffect, useState } from 'react';
import type { SelectOption, StatusUnit, UnitAlat } from '@fp-pweb/shared';
import { Button, Input, Select, Typography } from '@/components/atoms';
import { ErrorBanner, FormField } from '@/components/molecules';
import { getErrorMessage, getFieldErrors } from '@/lib/formErrors';
import { unitService } from '@/services/unit.service';

interface UnitFormModalProps {
  alatId: string;
  unit: UnitAlat | null; // null = tambah, ada = ubah
  statusOptions: SelectOption[]; // dari dropdownService.statusUnit()
  onClose: () => void;
  onSaved: () => void;
}

export function UnitFormModal({ alatId, unit, statusOptions, onClose, onSaved }: UnitFormModalProps) {
  const isEdit = unit !== null;
  const [kode, setKode] = useState(unit?.kode ?? '');
  const [status, setStatus] = useState<string>('READY');
  const [catatan, setCatatan] = useState(unit?.catatanKondisi ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Status awal tidak boleh DIPINJAM (aturan backend).
  const opsiAwal = statusOptions.filter((o) => o.value !== 'DIPINJAM');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      if (isEdit) {
        await unitService.update(unit.id, { kode, catatanKondisi: catatan });
      } else {
        await unitService.create(alatId, {
          kode,
          status: status as StatusUnit,
          catatanKondisi: catatan,
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-4 rounded-xl border border-sky-100 bg-white shadow-xl p-5"
      >
        <Typography variant="h3">{isEdit ? 'Ubah Unit' : 'Tambah Unit'}</Typography>
        {error && <ErrorBanner message={error} />}

        <FormField label="Kode unit" htmlFor="unit-kode" error={fieldErrors.kode}>
          <Input
            id="unit-kode"
            value={kode}
            hasError={Boolean(fieldErrors.kode)}
            placeholder="ESP32-03"
            onChange={(e) => setKode(e.target.value)}
          />
        </FormField>

        {!isEdit && (
          <FormField label="Status awal" htmlFor="unit-status" error={fieldErrors.status}>
            <Select id="unit-status" value={status} onChange={(e) => setStatus(e.target.value)}>
              {opsiAwal.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </FormField>
        )}

        <FormField label="Catatan kondisi" htmlFor="unit-catatan" error={fieldErrors.catatanKondisi}>
          <Input
            id="unit-catatan"
            value={catatan}
            hasError={Boolean(fieldErrors.catatanKondisi)}
            onChange={(e) => setCatatan(e.target.value)}
          />
        </FormField>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" size="sm" disabled={isSaving}>
            {isSaving ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </div>
      </form>
    </div>
  );
}