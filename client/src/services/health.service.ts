import type { HealthStatus } from '@fp-pweb/shared';
import { apiHealthRequest } from '@/lib/apiClient';

export const healthService = {
  getStatus: () => apiHealthRequest<HealthStatus>('/health'),
};
