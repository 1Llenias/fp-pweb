import { z } from 'zod';

// Kode unit disimpan HURUF BESAR agar konsisten (esp32-04 -> ESP32-04).
const kodeSchema = z
  .string({ error: 'Kode unit wajib diisi' })
  .trim()
  .min(1, 'Kode unit wajib diisi')
  .max(50, 'Kode unit maksimal 50 karakter')
  .regex(
    /^[A-Za-z0-9][A-Za-z0-9_-]*$/,
    'Kode unit hanya boleh berisi huruf, angka, tanda hubung, dan garis bawah',
  )
  .transform((nilai) => nilai.toUpperCase());

const catatanSchema = z
  .string({ error: 'Catatan harus berupa teks' })
  .trim()
  .max(500, 'Catatan maksimal 500 karakter')
  .nullish()
  .transform((nilai) => (nilai ? nilai : null));

// Status awal saat menambah unit. DIPINJAM tidak boleh: status itu hanya diatur proses peminjaman.
export const unitCreateSchema = z.object({
  kode: kodeSchema,
  status: z
    .enum(['READY', 'MAINTENANCE', 'RUSAK'], {
      error: 'Status harus READY, MAINTENANCE, atau RUSAK',
    })
    .default('READY'),
  catatanKondisi: catatanSchema,
});

// Mengubah kode dan catatan kondisi (status lewat endpoint tersendiri).
export const unitUpdateSchema = z.object({
  kode: kodeSchema,
  catatanKondisi: catatanSchema,
});

// DIPINJAM sengaja ikut diterima di sini agar service memberi pesan bisnis yang jelas.
// catatanKondisi: tidak dikirim = tidak diubah, kosong/null = dihapus.
export const unitStatusSchema = z.object({
  status: z.enum(['READY', 'DIPINJAM', 'MAINTENANCE', 'RUSAK'], {
    error: 'Status harus READY, DIPINJAM, MAINTENANCE, atau RUSAK',
  }),
  catatanKondisi: z
    .string({ error: 'Catatan harus berupa teks' })
    .trim()
    .max(500, 'Catatan maksimal 500 karakter')
    .nullish()
    .transform((nilai) => (nilai === undefined ? undefined : nilai ? nilai : null)),
});

export type UnitCreateParsed = z.output<typeof unitCreateSchema>;
export type UnitUpdateParsed = z.output<typeof unitUpdateSchema>;
export type UnitStatusParsed = z.output<typeof unitStatusSchema>;