import type { Request } from 'express';
import type { z } from 'zod';
import { AppError } from './AppError.js';
import { ERR } from './errors.js';

// Memvalidasi input (body) dengan skema zod. Jika gagal, melempar AppError 400 VALIDATION_ERROR
// dengan `details` berupa peta namaField -> pesan, siap ditampilkan di bawah input formulir.
export function parseWithSchema<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const hasil = schema.safeParse(input);
  if (hasil.success) {
    return hasil.data;
  }

  const details: Record<string, string> = {};
  for (const issue of hasil.error.issues) {
    const field = issue.path.map(String).join('.') || '_';
    if (!(field in details)) {
      details[field] = issue.message;
    }
  }
  throw new AppError(400, ERR.validasi, 'Data tidak valid', details);
}

// Mengambil parameter URL (misalnya /kategori/:id) sebagai string.
export function idParam(req: Request, nama = 'id'): string {
  const nilai = req.params[nama];
  if (typeof nilai !== 'string' || nilai.length === 0) {
    throw new AppError(400, ERR.validasi, `Parameter ${nama} tidak valid`, {
      [nama]: 'Wajib diisi',
    });
  }
  return nilai;
}