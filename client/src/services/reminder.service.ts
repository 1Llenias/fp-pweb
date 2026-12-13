import type { OverdueItem, ReminderHasil } from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';

export const reminderService = {
  terlambat: () => apiRequest<OverdueItem[]>('/reminder/terlambat'),

  jalankan: () =>
    apiRequest<ReminderHasil>('/reminder/jalankan', {
      method: 'POST',
    }),
};
