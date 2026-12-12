import type {
  Kategori,
  KategoriInput,
  ListQueryParams,
  PaginatedResponse,
} from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';
import { buildQueryString } from '@/lib/query';

export type KategoriListQuery = Pick<
  ListQueryParams,
  'search' | 'sortBy' | 'sortOrder' | 'page' | 'limit'
>;

export const kategoriService = {
  list: (query: KategoriListQuery = {}) =>
    apiRequest<PaginatedResponse<Kategori>>(`/kategori${buildQueryString({ ...query })}`),

  get: (id: string) => apiRequest<Kategori>(`/kategori/${encodeURIComponent(id)}`),

  create: (payload: KategoriInput) =>
    apiRequest<Kategori>('/kategori', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: KategoriInput) =>
    apiRequest<Kategori>(`/kategori/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    apiRequest<{ id: string }>(`/kategori/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};