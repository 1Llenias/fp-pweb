import type { VerifikasiBeritaAcara } from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';

export const verifyService = {
  getByKode: (kode: string) =>
    apiRequest<VerifikasiBeritaAcara>(`/verify/${encodeURIComponent(kode)}`),
};
