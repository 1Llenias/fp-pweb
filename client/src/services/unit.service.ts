import type { StatusUnit, UnitAlat, UnitAlatInput } from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';

export interface UnitUpdatePayload {
  kode: string;
  catatanKondisi?: string | null;
}

export interface UnitStatusPayload {
  status: StatusUnit;
  catatanKondisi?: string | null;
}

export const unitService = {
  list: (alatId: string) => apiRequest<UnitAlat[]>(`/alat/${encodeURIComponent(alatId)}/unit`),

  create: (alatId: string, payload: UnitAlatInput) =>
    apiRequest<UnitAlat>(`/alat/${encodeURIComponent(alatId)}/unit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (unitId: string, payload: UnitUpdatePayload) =>
    apiRequest<UnitAlat>(`/unit/${encodeURIComponent(unitId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  setStatus: (unitId: string, payload: UnitStatusPayload) =>
    apiRequest<UnitAlat>(`/unit/${encodeURIComponent(unitId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  remove: (unitId: string) =>
    apiRequest<{ id: string }>(`/unit/${encodeURIComponent(unitId)}`, { method: 'DELETE' }),
};