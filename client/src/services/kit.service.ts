import type { Kit, KitKetersediaan, PaginatedResponse } from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';

export const kitService = {
  list: (limit = 10) => apiRequest<PaginatedResponse<Kit>>(`/kit?limit=${limit}`),
  get: (id: string) => apiRequest<Kit>(`/kit/${encodeURIComponent(id)}`),
  cekKetersediaan: (id: string) =>
    apiRequest<KitKetersediaan>(`/kit/${encodeURIComponent(id)}/ketersediaan`),
};
