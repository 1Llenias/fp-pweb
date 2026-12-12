import { z } from 'zod';

export const kategoriInputSchema = z.object({
  nama: z
    .string({ error: 'Nama wajib diisi' })
    .trim()
    .min(1, 'Nama wajib diisi')
    .max(100, 'Nama maksimal 100 karakter'),
  deskripsi: z
    .string({ error: 'Deskripsi harus berupa teks' })
    .trim()
    .max(500, 'Deskripsi maksimal 500 karakter')
    .nullish()
    .transform((nilai) => (nilai ? nilai : null)), // kosong -> null
});

export type KategoriInputParsed = z.output<typeof kategoriInputSchema>;