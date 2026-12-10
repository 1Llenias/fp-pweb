import type { PaginationMeta, StatusTone } from '@/types/common.types';

export type PeminjamanStatus =
  | 'DIAJUKAN'
  | 'DISETUJUI'
  | 'DIKEMBALIKAN'
  | 'DITOLAK'
  | 'DIBATALKAN';

export type PeminjamanAction = 'approve' | 'reject' | 'return';

export interface PeminjamanItem {
  id: string;
  alatId: string;
  alatNama: string;
  kodeAlat: string;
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
  kode: string;
  peminjamNama: string;
  peminjamEmail: string;
  status: PeminjamanStatus;
  tanggalPinjam: string;
  tanggalKembaliRencana: string;
  jumlahItem: number;
  totalUnit: number;
  createdAt: string;
}

export interface PeminjamanDetail extends PeminjamanListItem {
  catatan?: string;
  alasanPenolakan?: string;
  diprosesOleh?: string;
  tanggalDikembalikan?: string;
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
