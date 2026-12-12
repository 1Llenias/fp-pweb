import type { AuditLogItem, PaginatedResponse } from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';
import { buildQueryString } from '@/lib/query';

export type AuditListQuery = {
  search?: string;
  entitas?: string;
  aksi?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
};

export const auditService = {
  list: (query: AuditListQuery = {}) =>
    apiRequest<PaginatedResponse<AuditLogItem>>(`/audit-logs${buildQueryString({ ...query })}`),
};
