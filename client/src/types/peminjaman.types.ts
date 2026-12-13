import type {
  PaginatedResponse,
  Peminjaman,
  PeminjamanListQuery,
  StatusPeminjaman,
  TolakPeminjamanInput,
} from '@fp-pweb/shared';
import type { StatusTone } from '@/types/common.types';

export type {
  DetailPeminjaman,
  PaginatedResponse,
  Peminjaman,
  PeminjamanListQuery,
  StatusPeminjaman,
  TolakPeminjamanInput,
} from '@fp-pweb/shared';

export type PeminjamanAction = 'setujui' | 'tolak' | 'kembalikan';
export type PeminjamanSortBy = 'createdAt' | 'tanggalPinjam' | 'tanggalKembali' | 'status';

export type PeminjamanAdminListParams = Omit<PeminjamanListQuery, 'status' | 'sortBy'> & {
  status?: StatusPeminjaman | 'ALL';
  sortBy?: PeminjamanSortBy;
};

export interface PeminjamanDisplayStatus {
  label: string;
  tone: StatusTone;
}
