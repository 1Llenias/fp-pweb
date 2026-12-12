import type {
  AutoApproveDecision,
  AutoApproveRequest,
  TrustRingkasan,
  TrustRincian,
} from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';

export const trustService = {
  list: () => apiRequest<TrustRingkasan[]>('/trust'),

  saya: () =>
    apiRequest<{ id: string; name: string; trustScore: number; rincian: TrustRincian }>(
      '/trust/saya',
    ),

  hitungUlang: (userId: string) =>
    apiRequest<TrustRincian>(`/trust/${encodeURIComponent(userId)}/hitung-ulang`, {
      method: 'POST',
    }),

  evaluasi: (payload: AutoApproveRequest) =>
    apiRequest<AutoApproveDecision>('/trust/evaluasi', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
