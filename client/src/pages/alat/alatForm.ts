import type { Alat, AlatInput } from '@fp-pweb/shared';

// Semua isian form disimpan sebagai string/boolean (apa adanya dari input),
// lalu diubah ke tipe yang benar hanya saat dikirim ke API (toPayload).
export interface AlatFormState {
  nama: string;
  kategoriId: string;
  deskripsi: string;
  lacakUnit: boolean;
  stokTotal: string;
  stokTersedia: string;
  lokasi: string;
  voltage: string;
  hargaGanti: string;
  bolehAutoApprove: boolean;
  imageUrl: string;
  pinoutUrl: string;
  datasheetUrl: string;
  starterCodeArduino: string;
  starterCodePlatformio: string;
}

export const EMPTY_ALAT_FORM: AlatFormState = {
  nama: '',
  kategoriId: '',
  deskripsi: '',
  lacakUnit: false,
  stokTotal: '0',
  stokTersedia: '',
  lokasi: '',
  voltage: '',
  hargaGanti: '',
  bolehAutoApprove: false,
  imageUrl: '',
  pinoutUrl: '',
  datasheetUrl: '',
  starterCodeArduino: '',
  starterCodePlatformio: '',
};

function kosongKeNull(nilai: string): string | null {
  return nilai.trim() === '' ? null : nilai;
}

function angkaAtauNull(nilai: string): number | null {
  const teks = nilai.trim();
  if (teks === '') return null;
  const angka = Number(teks);
  return Number.isNaN(angka) ? null : angka;
}

// Data dari API -> isian form (mode ubah).
export function dariAlat(alat: Alat): AlatFormState {
  return {
    nama: alat.nama,
    kategoriId: alat.kategoriId,
    deskripsi: alat.deskripsi ?? '',
    lacakUnit: alat.lacakUnit,
    stokTotal: String(alat.stokTotal),
    stokTersedia: '',
    lokasi: alat.lokasi ?? '',
    voltage: alat.voltage === null ? '' : String(alat.voltage),
    hargaGanti: alat.hargaGanti === null ? '' : String(alat.hargaGanti),
    bolehAutoApprove: alat.bolehAutoApprove,
    imageUrl: alat.imageUrl ?? '',
    pinoutUrl: alat.pinoutUrl ?? '',
    datasheetUrl: alat.datasheetUrl ?? '',
    starterCodeArduino: alat.starterCodeArduino ?? '',
    starterCodePlatformio: alat.starterCodePlatformio ?? '',
  };
}

// Isian form -> body request.
// - stokTersedia hanya dikirim saat membuat alat bulk (saat mengubah, server menghitung ulang).
// - Alat berunit: stokTotal dikirim apa adanya (0 saat dibuat, nilai lama saat diubah); server
//   menolak jika berbeda dari data tersimpan.
export function toPayload(form: AlatFormState, isEdit: boolean): AlatInput {
  const stokTersedia = angkaAtauNull(form.stokTersedia);

  return {
    nama: form.nama,
    kategoriId: form.kategoriId,
    deskripsi: kosongKeNull(form.deskripsi),
    lacakUnit: form.lacakUnit,
    stokTotal: angkaAtauNull(form.stokTotal) ?? 0,
    ...(!isEdit && !form.lacakUnit && stokTersedia !== null ? { stokTersedia } : {}),
    lokasi: kosongKeNull(form.lokasi),
    voltage: angkaAtauNull(form.voltage),
    hargaGanti: angkaAtauNull(form.hargaGanti),
    bolehAutoApprove: form.bolehAutoApprove,
    imageUrl: kosongKeNull(form.imageUrl),
    pinoutUrl: kosongKeNull(form.pinoutUrl),
    datasheetUrl: kosongKeNull(form.datasheetUrl),
    starterCodeArduino: kosongKeNull(form.starterCodeArduino),
    starterCodePlatformio: kosongKeNull(form.starterCodePlatformio),
  };
}