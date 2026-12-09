import type { AuthResponse, LoginRequest, RegisterRequest, User } from '@fp-pweb/shared';
import { apiRequest } from '@/lib/apiClient';

export const authService = {
  login: (payload: LoginRequest) =>
    apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (payload: RegisterRequest) =>
    apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => apiRequest<User>('/auth/me'),
};
