import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Button, Input, Textarea, Typography } from '@/components/atoms';
import { AlatImageField, EmptyState, ErrorBanner, FormField, LoadingState } from '@/components/molecules';
import { AppShell } from '@/components/templates/AppShell';
import { useAuth } from '@/context/AuthContext';
import { useKategoriOptions } from '@/hooks/useKategoriOptions';
import { getErrorMessage, getFieldErrors } from '@/lib/formErrors';
import { selectClassName } from '@/lib/styles';
import { alatService } from '@/services/alat.service';
import { EMPTY_ALAT_FORM, dariAlat, toPayload, type AlatFormState } from './alatForm';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-5">
      <Typography variant="h3">{title}</Typography>
      {children}
    </section>
  );
}

interface CheckboxFieldProps {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

function CheckboxField({ id, label, hint, checked, disabled, onChange }: CheckboxFieldProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          className="h-4 w-4 rounded border-slate-300 bg-white accent-indigo-500"
        />
        {label}
      </label>
      {hint && (
        <Typography variant="caption" as="p">
          {hint}
        </Typography>
      )}
    </div>
  );
}

// Satu halaman untuk dua rute:
//   /alat/baru          -> tambah
//   /alat/:id/edit      -> ubah (data lama dimuat lewat parameter :id)
export function AlatFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const kategori = useKategoriOptions();

  const [form, setForm] = useState<AlatFormState>(EMPTY_ALAT_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isLoadingData, setIsLoadingData] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  function ubah<K extends keyof AlatFormState>(key: K, nilai: AlatFormState[K]) {
    setForm((current) => ({ ...current, [key]: nilai }));
  }

  // Alat berunit: stok dihitung dari daftar unit, jadi isian stok dikunci (0 saat dibuat).
  function ubahLacakUnit(aktif: boolean) {
    setForm((current) => ({
      ...current,
      lacakUnit: aktif,
      stokTotal: aktif ? '0' : current.stokTotal,
      stokTersedia: aktif ? '' : current.stokTersedia,
    }));
  }

  // Mode ubah: muat data alat yang dipilih.
  useEffect(() => {
    if (!id) return undefined;

    let active = true;
    setIsLoadingData(true);
    setLoadError(null);

    alatService
      .get(id)
      .then((alat) => {
        if (active) setForm(dariAlat(alat));
      })
      .catch((err: unknown) => {
        if (active) setLoadError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setIsLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    const payload = toPayload(form, isEdit);

    try {
      if (id) await alatService.update(id, payload);
      else await alatService.create(payload);

      navigate('/alat', {
        state: { flash: id ? 'Alat berhasil diperbarui' : 'Alat berhasil dibuat' },
      });
    } catch (err) {
      // Pesan validasi dari API ditampilkan di bawah input terkait.
      const fields = getFieldErrors(err);
      setFieldErrors(fields);
      setFormError(fields._ ?? (Object.keys(fields).length > 0 ? null : getErrorMessage(err)));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isAdmin) {
    return (
      <AppShell>
        <EmptyState
          title="Akses terbatas"
          description="Hanya admin yang dapat menambah atau mengubah alat."
          action={
            <Button variant="secondary" onClick={() => navigate('/alat')}>
              Kembali ke daftar
            </Button>
          }
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="space-y-1">
          <Typography variant="h2">{isEdit ? 'Ubah Alat' : 'Tambah Alat'}</Typography>
          <Typography variant="muted">
            {isEdit ? 'Perbarui data alat.' : 'Isi data alat yang akan dimasukkan ke katalog.'}
          </Typography>
        </div>

        {isLoadingData ? (
          <LoadingState label="Memuat alat..." />
        ) : loadError ? (
          <ErrorBanner
            message={loadError}
            action={
              <Button variant="secondary" size="sm" onClick={() => navigate('/alat')}>
                Kembali
              </Button>
            }
          />
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-5">
            {formError && <ErrorBanner message={formError} onDismiss={() => setFormError(null)} />}
            {kategori.error && (
              <ErrorBanner message={`Pilihan kategori gagal dimuat: ${kategori.error}`} />
            )}

            <Section title="Informasi dasar">
              <FormField label="Nama alat" htmlFor="nama" error={fieldErrors.nama}>
                <Input
                  id="nama"
                  name="nama"
                  value={form.nama}
                  onChange={(event) => ubah('nama', event.target.value)}
                  hasError={Boolean(fieldErrors.nama)}
                  maxLength={150}
                  placeholder="Contoh: ESP32 DevKit V1"
                  autoFocus
                />
              </FormField>

              <FormField label="Kategori" htmlFor="kategoriId" error={fieldErrors.kategoriId}>
                <select
                  id="kategoriId"
                  value={form.kategoriId}
                  onChange={(event) => ubah('kategoriId', event.target.value)}
                  disabled={kategori.isLoading}
                  className={selectClassName(Boolean(fieldErrors.kategoriId))}
                >
                  <option value="">{kategori.isLoading ? 'Memuat kategori...' : 'Pilih kategori'}</option>
                  {kategori.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                label="Deskripsi"
                htmlFor="deskripsi"
                hint="Opsional, maksimal 1000 karakter."
                error={fieldErrors.deskripsi}
              >
                <Textarea
                  id="deskripsi"
                  name="deskripsi"
                  rows={3}
                  value={form.deskripsi}
                  onChange={(event) => ubah('deskripsi', event.target.value)}
                  hasError={Boolean(fieldErrors.deskripsi)}
                  maxLength={1000}
                />
              </FormField>
            </Section>

            <Section title="Gambar / Foto Alat">
              <AlatImageField
                value={form.imageUrl}
                onChange={(nextUrl) => ubah('imageUrl', nextUrl)}
                error={fieldErrors.imageUrl}
              />
            </Section>

            <Section title="Stok">
              <CheckboxField
                id="lacakUnit"
                label="Lacak per unit (kode unik, kondisi, status)"
                hint={
                  isEdit
                    ? 'Tidak dapat diubah setelah alat dibuat.'
                    : 'Untuk alat bernilai tinggi seperti ESP32. Stok dihitung dari daftar unit.'
                }
                checked={form.lacakUnit}
                disabled={isEdit}
                onChange={ubahLacakUnit}
              />
              {fieldErrors.lacakUnit && (
                <Typography variant="caption" as="p" className="text-rose-600">
                  {fieldErrors.lacakUnit}
                </Typography>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Stok total"
                  htmlFor="stokTotal"
                  hint={form.lacakUnit ? 'Dihitung otomatis dari unit.' : undefined}
                  error={fieldErrors.stokTotal}
                >
                  <Input
                    id="stokTotal"
                    name="stokTotal"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={form.stokTotal}
                    onChange={(event) => ubah('stokTotal', event.target.value)}
                    hasError={Boolean(fieldErrors.stokTotal)}
                    disabled={form.lacakUnit}
                  />
                </FormField>

                {!isEdit && !form.lacakUnit && (
                  <FormField
                    label="Stok tersedia"
                    htmlFor="stokTersedia"
                    hint="Kosongkan jika sama dengan stok total."
                    error={fieldErrors.stokTersedia}
                  >
                    <Input
                      id="stokTersedia"
                      name="stokTersedia"
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      value={form.stokTersedia}
                      onChange={(event) => ubah('stokTersedia', event.target.value)}
                      hasError={Boolean(fieldErrors.stokTersedia)}
                    />
                  </FormField>
                )}
              </div>
            </Section>

            <Section title="Informasi teknis">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Lokasi" htmlFor="lokasi" hint="Rak atau laci." error={fieldErrors.lokasi}>
                  <Input
                    id="lokasi"
                    name="lokasi"
                    value={form.lokasi}
                    onChange={(event) => ubah('lokasi', event.target.value)}
                    hasError={Boolean(fieldErrors.lokasi)}
                    maxLength={100}
                    placeholder="Contoh: Rak A1"
                  />
                </FormField>

                <FormField label="Voltase (V)" htmlFor="voltage" error={fieldErrors.voltage}>
                  <Input
                    id="voltage"
                    name="voltage"
                    type="number"
                    min={0}
                    step="any"
                    inputMode="decimal"
                    value={form.voltage}
                    onChange={(event) => ubah('voltage', event.target.value)}
                    hasError={Boolean(fieldErrors.voltage)}
                    placeholder="3.3"
                  />
                </FormField>

                <FormField label="Harga ganti (Rp)" htmlFor="hargaGanti" error={fieldErrors.hargaGanti}>
                  <Input
                    id="hargaGanti"
                    name="hargaGanti"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    value={form.hargaGanti}
                    onChange={(event) => ubah('hargaGanti', event.target.value)}
                    hasError={Boolean(fieldErrors.hargaGanti)}
                  />
                </FormField>
              </div>

              <CheckboxField
                id="bolehAutoApprove"
                label="Boleh disetujui otomatis"
                hint="Untuk komponen murah (kabel jumper, resistor, LED)."
                checked={form.bolehAutoApprove}
                onChange={(aktif) => ubah('bolehAutoApprove', aktif)}
              />
            </Section>

            <Section title="Dokumen dan kode awal">
              <FormField
                label="Tautan diagram pinout"
                htmlFor="pinoutUrl"
                hint="Diawali http:// atau https://"
                error={fieldErrors.pinoutUrl}
              >
                <Input
                  id="pinoutUrl"
                  name="pinoutUrl"
                  value={form.pinoutUrl}
                  onChange={(event) => ubah('pinoutUrl', event.target.value)}
                  hasError={Boolean(fieldErrors.pinoutUrl)}
                  maxLength={500}
                />
              </FormField>

              <FormField
                label="Tautan datasheet"
                htmlFor="datasheetUrl"
                hint="Diawali http:// atau https://"
                error={fieldErrors.datasheetUrl}
              >
                <Input
                  id="datasheetUrl"
                  name="datasheetUrl"
                  value={form.datasheetUrl}
                  onChange={(event) => ubah('datasheetUrl', event.target.value)}
                  hasError={Boolean(fieldErrors.datasheetUrl)}
                  maxLength={500}
                />
              </FormField>

              <FormField
                label="Kode awal (Arduino IDE)"
                htmlFor="starterCodeArduino"
                error={fieldErrors.starterCodeArduino}
              >
                <Textarea
                  id="starterCodeArduino"
                  name="starterCodeArduino"
                  rows={6}
                  value={form.starterCodeArduino}
                  onChange={(event) => ubah('starterCodeArduino', event.target.value)}
                  hasError={Boolean(fieldErrors.starterCodeArduino)}
                  className="font-mono text-xs"
                />
              </FormField>

              <FormField
                label="Kode awal (PlatformIO)"
                htmlFor="starterCodePlatformio"
                error={fieldErrors.starterCodePlatformio}
              >
                <Textarea
                  id="starterCodePlatformio"
                  name="starterCodePlatformio"
                  rows={6}
                  value={form.starterCodePlatformio}
                  onChange={(event) => ubah('starterCodePlatformio', event.target.value)}
                  hasError={Boolean(fieldErrors.starterCodePlatformio)}
                  className="font-mono text-xs"
                />
              </FormField>
            </Section>

            <div className="flex justify-end gap-2">
              <Button variant="secondary" disabled={isSubmitting} onClick={() => navigate('/alat')}>
                Batal
              </Button>
              <Button type="submit" isLoading={isSubmitting}>
                {isEdit ? 'Simpan Perubahan' : 'Tambah Alat'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}