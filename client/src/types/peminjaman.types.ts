import type { PaginationMeta, StatusTone } from '@/types/common.types';
import type { StatusPeminjaman } from '@fp-pweb/shared';

/** Harus identik dengan enum StatusPeminjaman di server/prisma/schema.prisma */
export type PeminjamanStatus = StatusPeminjaman;

export type PeminjamanAction = 'approve' | 'reject' | 'return';

export interface PeminjamanItem {
  id: string;
  alatId: string;
  alatNama: string;
  kodeAlat?: string;
  jumlah: number;
  stokTersedia: number;
}

export interface PeminjamanRiwayat {
  id: string;
  at: string;
  oleh: string;
  aksi: string;
  catatan?: string;
}

export interface PeminjamanListItem {
  id: string;
  /** Kode tampilan manusiawi, diturunkan dari `kodeVerifikasi` bila kolom `kode` belum ada. */
  kode: string;
  peminjamNama: string;
  peminjamEmail: string;
  status: PeminjamanStatus;
  tanggalPinjam: string;
  tanggalKembali: string;
  jumlahItem: number;
  totalUnit: number;
  createdAt: string;
}

export interface PeminjamanDetail extends PeminjamanListItem {
  keperluan?: string;
  alasanTolak?: string;
  diprosesOleh?: string;
  dikembalikanPada?: string;
  items: PeminjamanItem[];
  riwayat: PeminjamanRiwayat[];
}

export type PeminjamanSortBy = 'createdAt' | 'tanggalPinjam' | 'peminjamNama';

export interface PeminjamanListParams {
  search?: string;
  status?: PeminjamanStatus | 'ALL';
  sortBy?: PeminjamanSortBy;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface PeminjamanListResponse {
  items: PeminjamanListItem[];
  pagination: PaginationMeta;
}

export interface PeminjamanDisplayStatus {
  label: string;
  tone: StatusTone;
}
