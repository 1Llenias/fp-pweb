import type { SelectOption } from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';
import { buildQueryString } from '@/lib/query';

// Pilihan dropdown selalu diambil dari backend (syarat brief), bukan ditulis di klien.
export const dropdownService = {
  kategori: () => apiRequest<SelectOption[]>('/dropdown/kategori'),

  statusUnit: () => apiRequest<SelectOption[]>('/dropdown/status-unit'),

  statusPeminjaman: () => apiRequest<SelectOption[]>('/dropdown/status-peminjaman'),

  alat: (query: { kategoriId?: string; lacakUnit?: boolean; tersedia?: boolean } = {}) =>
    apiRequest<SelectOption[]>(`/dropdown/alat${buildQueryString({ ...query })}`),
};
