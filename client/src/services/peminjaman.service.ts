import type {
  PaginatedResponse,
  Peminjaman,
  TolakPeminjamanInput,
} from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';
import { buildQueryString } from '@/lib/query';
import type { PeminjamanAdminListParams } from '@/types/peminjaman.types';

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

  get: (id: string) => apiRequest<Peminjaman>(`/peminjaman/${encodeURIComponent(id)}`),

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
