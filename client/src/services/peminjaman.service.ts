import type {
  JadwalSlotPeminjaman,
  KetersediaanAlat,
  PaginatedResponse,
  Peminjaman,
  PeminjamanInput,
  StatusPeminjaman,
  TolakPeminjamanInput,
} from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';
import { buildQueryString } from '@/lib/query';
import type { PeminjamanAdminListParams } from '@/types/peminjaman.types';

export interface PeminjamanSayaListParams {
  search?: string;
  status?: StatusPeminjaman | 'ALL';
  sortBy?: 'createdAt' | 'tanggalPinjam' | 'tanggalKembali';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface JadwalAlatResponse {
  alat: { id: string; nama: string; stokTotal: number; stokTersedia: number };
  slots: JadwalSlotPeminjaman[];
}

export const peminjamanService = {
  list: (params: PeminjamanAdminListParams = {}) => {
    const status = params.status && params.status !== 'ALL' ? params.status : undefined;
    return apiRequest<PaginatedResponse<Peminjaman>>(
      `/peminjaman${buildQueryString({
        search: params.search,
        status,
        userId: params.userId,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        page: params.page,
        limit: params.limit,
      })}`,
    );
  },

  listSaya: (params: PeminjamanSayaListParams = {}) => {
    const status = params.status && params.status !== 'ALL' ? params.status : undefined;
    return apiRequest<PaginatedResponse<Peminjaman>>(
      `/peminjaman/saya${buildQueryString({
        search: params.search,
        status,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        page: params.page,
        limit: params.limit,
      })}`,
    );
  },

  get: (id: string) => apiRequest<Peminjaman>(`/peminjaman/${encodeURIComponent(id)}`),

  create: (payload: PeminjamanInput) =>
    apiRequest<Peminjaman>('/peminjaman', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: PeminjamanInput) =>
    apiRequest<Peminjaman>(`/peminjaman/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    apiRequest<{ id: string }>(`/peminjaman/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  cekKetersediaan: (params: {
    alatIds: string[];
    tanggalPinjam: string;
    tanggalKembali: string;
    excludePeminjamanId?: string;
  }) =>
    apiRequest<KetersediaanAlat[]>(
      `/peminjaman/ketersediaan${buildQueryString({
        alatIds: params.alatIds.join(','),
        tanggalPinjam: params.tanggalPinjam,
        tanggalKembali: params.tanggalKembali,
        excludePeminjamanId: params.excludePeminjamanId,
      })}`,
    ),

  listJadwal: (params: { alatId: string; dari?: string; sampai?: string }) =>
    apiRequest<JadwalAlatResponse>(
      `/peminjaman/jadwal${buildQueryString({
        alatId: params.alatId,
        dari: params.dari,
        sampai: params.sampai,
      })}`,
    ),

  setujui: (id: string) =>
    apiRequest<Peminjaman>(`/peminjaman/${encodeURIComponent(id)}/setujui`, {
      method: 'POST',
    }),

  tolak: (id: string, payload: TolakPeminjamanInput) =>
    apiRequest<Peminjaman>(`/peminjaman/${encodeURIComponent(id)}/tolak`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  kembalikan: (id: string) =>
    apiRequest<Peminjaman>(`/peminjaman/${encodeURIComponent(id)}/kembalikan`, {
      method: 'POST',
    }),
};
