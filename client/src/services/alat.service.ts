import type { Alat, AlatInput, ListQueryParams, PaginatedResponse } from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';
import { buildQueryString } from '@/lib/query';

export interface AlatListParams
  extends Pick<ListQueryParams, 'search' | 'sortBy' | 'sortOrder' | 'page' | 'limit'> {
  kategoriId?: string;
  lacakUnit?: boolean;
  tersedia?: boolean; // true = hanya alat dengan stok tersedia
}

export const alatService = {
  list: (params: AlatListParams = {}) =>
    apiRequest<PaginatedResponse<Alat>>(`/alat${buildQueryString({ ...params })}`),

  get: (id: string) => apiRequest<Alat>(`/alat/${encodeURIComponent(id)}`),

  create: (payload: AlatInput) =>
    apiRequest<Alat>('/alat', { method: 'POST', body: JSON.stringify(payload) }),

  update: (id: string, payload: AlatInput) =>
    apiRequest<Alat>(`/alat/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    apiRequest<{ id: string }>(`/alat/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};