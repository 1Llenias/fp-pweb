import type { Request } from 'express';
import { z } from 'zod';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';

const itemSchema = z.object({
  alatId: z.string({ error: 'Alat wajib dipilih' }).trim().min(1, 'Alat wajib dipilih'),
  jumlah: z
    .number({ error: 'Jumlah harus berupa angka' })
    .int('Jumlah harus berupa bilangan bulat')
    .min(1, 'Jumlah minimal 1')
    .max(1000, 'Jumlah terlalu besar'),
});

export const kitInputSchema = z
  .object({
    nama: z
      .string({ error: 'Nama wajib diisi' })
      .trim()
      .min(1, 'Nama wajib diisi')
      .max(150, 'Nama maksimal 150 karakter'),
    deskripsi: z
      .string({ error: 'Deskripsi harus berupa teks' })
      .trim()
      .max(1000, 'Deskripsi maksimal 1000 karakter')
      .nullish()
      .transform((nilai) => (nilai ? nilai : null)),
    items: z
      .array(itemSchema, { error: 'Daftar alat wajib diisi' })
      .min(1, 'Kit minimal berisi 1 alat')
      .max(50, 'Kit maksimal berisi 50 alat'),
  })
  .superRefine((nilai, ctx) => {
    // Satu alat hanya boleh muncul sekali (kunci komposit kitId + alatId di database).
    const terlihat = new Set<string>();
    nilai.items.forEach((item, index) => {
      if (terlihat.has(item.alatId)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Alat tidak boleh duplikat dalam satu kit',
          path: ['items', index, 'alatId'],
        });
      }
      terlihat.add(item.alatId);
    });
  });

export type KitInputParsed = z.output<typeof kitInputSchema>;

// Jumlah paket yang ingin dicek ketersediaannya (?jumlah=2). Default 1.
export function parseJumlahPaket(query: Request['query']): number {
  const mentah = typeof query.jumlah === 'string' ? query.jumlah.trim() : '';
  if (mentah === '') return 1;

  const nilai = Number(mentah);
  if (!Number.isInteger(nilai) || nilai < 1 || nilai > 100) {
    throw new AppError(400, ERR.validasi, 'Parameter query tidak valid', {
      jumlah: 'Harus berupa bilangan bulat 1 sampai 100',
    });
  }
  return nilai;
}