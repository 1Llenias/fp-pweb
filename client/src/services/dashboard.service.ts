import type { DashboardRingkasan } from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';

export const dashboardService = {
  ringkasan: () => apiRequest<DashboardRingkasan>('/dashboard/ringkasan'),
};
