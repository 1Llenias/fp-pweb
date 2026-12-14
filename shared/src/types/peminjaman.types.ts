import type { StatusPeminjaman } from '../constants/status.js';
import type { Alat } from './katalog.types.js';
import type { ListQueryParams, User } from './api.types.js';

export interface DetailPeminjaman {
  id: string;
  peminjamanId: string;
  alatId: string;
  jumlah: number;
  alat?: Pick<Alat, 'id' | 'nama'>;
}

export interface Peminjaman {
  id: string;
  kodeVerifikasi: string;
  userId: string;
  user?: Pick<User, 'id' | 'name' | 'email'>;
  status: StatusPeminjaman;
  tanggalPinjam: string;
  tanggalKembali: string;
  keperluan: string | null;
  alasanTolak: string | null;
  diprosesOlehId: string | null;
  diprosesPada: string | null;
  dikembalikanPada: string | null;
  detail: DetailPeminjaman[];
  createdAt: string;
  updatedAt: string;
}

export interface PeminjamanItemInput {
  alatId: string;
  jumlah: number;
}

export interface PeminjamanInput {
  tanggalPinjam: string;
  tanggalKembali: string;
  keperluan?: string | null;
  items: PeminjamanItemInput[];
}

export interface PeminjamanListQuery extends ListQueryParams {
  status?: StatusPeminjaman;
  userId?: string; // hanya dipakai admin (GET /peminjaman)
}

// Body POST /peminjaman/:id/tolak
export interface TolakPeminjamanInput {
  alasanTolak: string;
}

export interface JadwalSlotPeminjaman {
  peminjamanId: string;
  tanggalPinjam: string;
  tanggalKembali: string;
  jumlah: number;
  status: StatusPeminjaman;
}

export interface KetersediaanAlat {
  alatId: string;
  nama: string;
  stokTotal: number;
  stokTersedia: number;
  terpesanDiRentang: number;
  sisaUntukRentang: number;
  jadwalBentrok: JadwalSlotPeminjaman[];
}

export interface VerifikasiBeritaAcara {
  id: string;
  kodeVerifikasi: string;
  status: StatusPeminjaman;
  pemohonNama: string;
  diprosesOlehNama: string | null;
  autoApproved: boolean;
  tanggalPinjam: string;
  tanggalKembali: string;
  keperluan: string | null;
  diprosesPada: string | null;
  dikembalikanPada: string | null;
  createdAt: string;
  detail: Array<{
    alatId: string;
    namaAlat: string;
    jumlah: number;
  }>;
}