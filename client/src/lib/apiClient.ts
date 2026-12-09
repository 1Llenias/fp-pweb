import type { ApiResponse } from '@fp-pweb/shared';
import { getToken } from '@/lib/token';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.name = 'ApiClientError';
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!payload) {
    throw new ApiClientError(
      response.status,
      'INVALID_RESPONSE',
      `Server returned ${response.status} with an unreadable response`,
    );
  }

  if (!payload.success) {
    throw new ApiClientError(
      response.status,
      payload.error.code,
      payload.error.message,
      payload.error.details,
    );
  }

  if (!response.ok) {
    throw new ApiClientError(response.status, 'HTTP_ERROR', `Request failed (${response.status})`);
  }

  return payload.data;
}

export async function apiHealthRequest<T>(path: string): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`);
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!payload || !payload.success) {
    throw new ApiClientError(
      response.status,
      payload && !payload.success ? payload.error.code : 'HEALTH_CHECK_FAILED',
      payload && !payload.success ? payload.error.message : 'Unable to reach API health endpoint',
    );
  }

  return payload.data;
}
