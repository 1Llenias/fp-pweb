import type { Request } from 'express';
import { z } from 'zod';
import { AppError } from '../utils/AppError.js';
import { ERR } from '../utils/errors.js';

// Teks opsional: dikosongkan -> null
function teksOpsional(label: string, max: number) {
  return z
    .string({ error: `${label} harus berupa teks` })
    .trim()
    .max(max, `${label} maksimal ${max} karakter`)
    .nullish()
    .transform((nilai) => (nilai ? nilai : null));
}

// Tautan opsional: kosong -> null, selain itu harus diawali http:// atau https://
function urlOpsional(label: string) {
  return z
    .string({ error: `${label} harus berupa teks` })
    .trim()
    .max(500, `${label} maksimal 500 karakter`)
    .refine((nilai) => nilai === '' || /^https?:\/\/\S+$/i.test(nilai), {
      error: `${label} harus berupa tautan http:// atau https://`,
    })
    .nullish()
    .transform((nilai) => (nilai ? nilai : null));
}

// Gambar alat opsional: kosong -> null, mendukung URL http(s), path lokal /images/..., atau data URL gambar.
function imageUrlOpsional() {
  return z
    .string({ error: 'Gambar alat harus berupa teks' })
    .trim()
    .max(600_000, 'Ukuran data gambar terlalu besar (maksimal ~400 KB)')
    .refine(
      (nilai) =>
        nilai === '' ||
        /^https?:\/\/\S+$/i.test(nilai) ||
        /^\/images\/[\w./-]+$/i.test(nilai) ||
        /^data:image\/(?:png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(nilai),
      {
        error: 'Gambar harus berupa tautan http(s)://, path /images/..., atau upload gambar valid',
      },
    )
    .nullish()
    .transform((nilai) => (nilai ? nilai : null));
}

function bilanganBulat(label: string) {
  return z
    .number({ error: `${label} harus berupa angka` })
    .int(`${label} harus berupa bilangan bulat`)
    .min(0, `${label} tidak boleh negatif`);
}

export const alatInputSchema = z
  .object({
    nama: z
      .string({ error: 'Nama wajib diisi' })
      .trim()
      .min(1, 'Nama wajib diisi')
      .max(150, 'Nama maksimal 150 karakter'),
    kategoriId: z.string({ error: 'Kategori wajib dipilih' }).trim().min(1, 'Kategori wajib dipilih'),
    deskripsi: teksOpsional('Deskripsi', 1000),
    stokTotal: bilanganBulat('Stok total').max(1_000_000, 'Stok total terlalu besar').default(0),
    // Hanya dipakai saat membuat alat; saat mengubah, stok tersedia dihitung ulang dari stok total.
    stokTersedia: bilanganBulat('Stok tersedia').max(1_000_000, 'Stok tersedia terlalu besar').optional(),
    lacakUnit: z.boolean({ error: 'Lacak unit harus berupa true atau false' }).default(false),
    lokasi: teksOpsional('Lokasi', 100),
    voltage: z
      .number({ error: 'Voltase harus berupa angka' })
      .positive('Voltase harus lebih dari 0')
      .max(1000, 'Voltase terlalu besar')
      .nullish()
      .transform((nilai) => nilai ?? null),
    hargaGanti: bilanganBulat('Harga ganti')
      .nullish()
      .transform((nilai) => nilai ?? null),
    bolehAutoApprove: z.boolean({ error: 'Auto-approve harus berupa true atau false' }).default(false),
    imageUrl: imageUrlOpsional(),
    pinoutUrl: urlOpsional('Tautan pinout'),
    datasheetUrl: urlOpsional('Tautan datasheet'),
    starterCodeArduino: teksOpsional('Kode Arduino', 20000),
    starterCodePlatformio: teksOpsional('Kode PlatformIO', 20000),
  })
  .refine((nilai) => nilai.stokTersedia === undefined || nilai.stokTersedia <= nilai.stokTotal, {
    path: ['stokTersedia'],
    error: 'Stok tersedia tidak boleh melebihi stok total',
  });

export type AlatInputParsed = z.output<typeof alatInputSchema>;

export interface AlatFilter {
  kategoriId?: string;
  lacakUnit?: boolean;
  tersedia?: boolean; // true = hanya alat dengan stok tersedia > 0
}

function booleanQuery(
  nilai: unknown,
  nama: string,
  details: Record<string, string>,
): boolean | undefined {
  if (typeof nilai !== 'string' || nilai.trim() === '') return undefined;
  const teks = nilai.trim().toLowerCase();
  if (teks === 'true') return true;
  if (teks === 'false') return false;
  details[nama] = 'Harus true atau false';
  return undefined;
}

// Membaca filter dari query string: kategoriId, lacakUnit, tersedia.
export function parseAlatFilter(query: Request['query']): AlatFilter {
  const details: Record<string, string> = {};

  const kategoriId =
    typeof query.kategoriId === 'string' && query.kategoriId.trim() !== ''
      ? query.kategoriId.trim()
      : undefined;
  const lacakUnit = booleanQuery(query.lacakUnit, 'lacakUnit', details);
  const tersedia = booleanQuery(query.tersedia, 'tersedia', details);

  if (Object.keys(details).length > 0) {
    throw new AppError(400, ERR.validasi, 'Parameter query tidak valid', details);
  }

  return {
    ...(kategoriId ? { kategoriId } : {}),
    ...(lacakUnit !== undefined ? { lacakUnit } : {}),
    ...(tersedia !== undefined ? { tersedia } : {}),
  };
}