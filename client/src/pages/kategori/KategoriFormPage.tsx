import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { KategoriInput } from '@fp-pweb/shared';
import { Button, Input, Textarea, Typography } from '@/components/atoms';
import { EmptyState, ErrorBanner, FormField, LoadingState } from '@/components/molecules';
import { AppShell } from '@/components/templates/AppShell';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage, getFieldErrors } from '@/lib/formErrors';
import { kategoriService } from '@/services/kategori.service';

// Satu halaman untuk dua rute:
//   /kategori/baru          -> tambah
//   /kategori/:id/edit      -> ubah (data lama dimuat lewat parameter :id)
export function KategoriFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [nama, setNama] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isLoadingData, setIsLoadingData] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Mode ubah: muat data kategori yang dipilih.
  useEffect(() => {
    if (!id) return undefined;

    let active = true;
    setIsLoadingData(true);
    setLoadError(null);

    kategoriService
      .get(id)
      .then((kategori) => {
        if (!active) return;
        setNama(kategori.nama);
        setDeskripsi(kategori.deskripsi ?? '');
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

    const payload: KategoriInput = {
      nama,
      deskripsi: deskripsi.trim() === '' ? null : deskripsi,
    };

    try {
      if (id) await kategoriService.update(id, payload);
      else await kategoriService.create(payload);

      navigate('/kategori', {
        state: { flash: id ? 'Kategori berhasil diperbarui' : 'Kategori berhasil dibuat' },
      });
    } catch (err) {
      // Pesan validasi dari API ditampilkan di bawah input terkait.
      const fields = getFieldErrors(err);
      setFieldErrors(fields);
      setFormError(Object.keys(fields).length > 0 ? null : getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isAdmin) {
    return (
      <AppShell>
        <EmptyState
          title="Akses terbatas"
          description="Hanya admin yang dapat menambah atau mengubah kategori."
          action={
            <Button variant="secondary" onClick={() => navigate('/kategori')}>
              Kembali ke daftar
            </Button>
          }
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-xl space-y-6">
        <div className="space-y-1">
          <Typography variant="h2">{isEdit ? 'Ubah Kategori' : 'Tambah Kategori'}</Typography>
          <Typography variant="muted">
            {isEdit
              ? 'Perbarui nama atau deskripsi kategori.'
              : 'Kategori digunakan untuk mengelompokkan alat laboratorium.'}
          </Typography>
        </div>

        {isLoadingData ? (
          <LoadingState label="Memuat kategori..." />
        ) : loadError ? (
          <ErrorBanner
            message={loadError}
            action={
              <Button variant="secondary" size="sm" onClick={() => navigate('/kategori')}>
                Kembali
              </Button>
            }
          />
        ) : (
          <form
            onSubmit={(event) => void handleSubmit(event)}
            noValidate
            className="space-y-5 rounded-xl border border-sky-100 bg-white shadow-[0_12px_28px_-14px_rgba(20,98,216,0.16)] p-5"
          >
            {formError && <ErrorBanner message={formError} onDismiss={() => setFormError(null)} />}

            <FormField label="Nama kategori" htmlFor="nama" error={fieldErrors.nama}>
              <Input
                id="nama"
                name="nama"
                value={nama}
                onChange={(event) => setNama(event.target.value)}
                hasError={Boolean(fieldErrors.nama)}
                maxLength={100}
                placeholder="Contoh: Sensor"
                autoFocus
              />
            </FormField>

            <FormField
              label="Deskripsi"
              htmlFor="deskripsi"
              hint="Opsional, maksimal 500 karakter."
              error={fieldErrors.deskripsi}
            >
              <Textarea
                id="deskripsi"
                name="deskripsi"
                rows={4}
                value={deskripsi}
                onChange={(event) => setDeskripsi(event.target.value)}
                hasError={Boolean(fieldErrors.deskripsi)}
                maxLength={500}
              />
            </FormField>

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                disabled={isSubmitting}
                onClick={() => navigate('/kategori')}
              >
                Batal
              </Button>
              <Button type="submit" isLoading={isSubmitting}>
                {isEdit ? 'Simpan Perubahan' : 'Tambah Kategori'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}