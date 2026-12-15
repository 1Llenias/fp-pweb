import type { StatusUnit } from '../constants/status.js';
import type { ListQueryParams } from './api.types.js';

// Semua id bertipe string (cuid), tanggal berupa string ISO 8601, mengikuti tipe User milik D.

export interface Kategori {
  id: string;
  nama: string;
  deskripsi: string | null;
  jumlahAlat?: number; // ada di response list
  createdAt: string;
  updatedAt: string;
}

export interface KategoriInput {
  nama: string;
  deskripsi?: string | null;
}

export interface Alat {
  id: string;
  nama: string;
  deskripsi: string | null;
  kategoriId: string;
  kategori?: Pick<Kategori, 'id' | 'nama'>;
  stokTotal: number;
  stokTersedia: number;
  lacakUnit: boolean;
  lokasi: string | null;
  voltage: number | null;
  hargaGanti: number | null;
  bolehAutoApprove: boolean;
  imageUrl: string | null;
  pinoutUrl: string | null;
  datasheetUrl: string | null;
  starterCodeArduino: string | null;
  starterCodePlatformio: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AlatInput {
  nama: string;
  kategoriId: string;
  deskripsi?: string | null;
  stokTotal: number;
  stokTersedia?: number; // default: sama dengan stokTotal saat dibuat
  lacakUnit?: boolean;
  lokasi?: string | null;
  voltage?: number | null;
  hargaGanti?: number | null;
  bolehAutoApprove?: boolean;
  imageUrl?: string | null;
  pinoutUrl?: string | null;
  datasheetUrl?: string | null;
  starterCodeArduino?: string | null;
  starterCodePlatformio?: string | null;
}

export interface AlatListQuery extends ListQueryParams {
  kategoriId?: string;
  lacakUnit?: boolean;
  tersedia?: boolean; // true = hanya alat dengan stok tersedia > 0
}

export interface UnitAlat {
  id: string;
  kode: string;
  alatId: string;
  status: StatusUnit;
  catatanKondisi: string | null;
  peminjamTerakhirId: string | null;
  peminjamTerakhir?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface UnitAlatInput {
  kode: string;
  status?: StatusUnit;
  catatanKondisi?: string | null;
}

export interface KitItem {
  alatId: string;
  jumlah: number;
  alat?: Pick<Alat, 'id' | 'nama' | 'stokTersedia'>;
}

export interface Kit {
  id: string;
  nama: string;
  deskripsi: string | null;
  // Dihitung dari stok tiap komponen: true jika semua alat penyusun cukup untuk satu paket.
  tersedia: boolean;
  items: KitItem[];
  createdAt: string;
  updatedAt: string;
}

export interface KitInput {
  nama: string;
  deskripsi?: string | null;
  items: Array<{ alatId: string; jumlah: number }>;
}

export interface KitKetersediaan {
  kitId: string;
  tersedia: boolean; // true jika SEMUA item cukup
  items: Array<{
    alatId: string;
    nama: string;
    dibutuhkan: number;
    stokTersedia: number;
    cukup: boolean;
  }>;
}