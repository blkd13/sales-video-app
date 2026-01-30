import {
  CreateSessionRequest,
  CreateSessionResponse,
  Session,
  TokenResponse,
} from '@sales-video/shared-types';

const API_BASE = '/api';

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: 'An error occurred',
    }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return null as T;
  }

  return response.json();
}

export const api = {
  // Token endpoints
  token: {
    create: () =>
      request<TokenResponse & { userId: string }>('/token/create', {
        method: 'POST',
      }),

    refresh: (sessionId: string, userId: string) =>
      request<TokenResponse>('/token/refresh', {
        method: 'POST',
        body: JSON.stringify({ sessionId, userId }),
      }),
  },

  // Session endpoints
  session: {
    create: (data: CreateSessionRequest) =>
      request<CreateSessionResponse>('/session/create', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    get: (id: string) => request<Session>(`/session/${id}`),

    getByCode: (code: string) =>
      request<{ id: string; salesDisplayName: string; status: string }>(
        `/session/code/${code}`
      ),

    getBySalesUser: (salesUserId: string) =>
      request<Session[]>(`/session/user/${salesUserId}`),

    end: (id: string) =>
      request<Session>(`/session/${id}/end`, {
        method: 'PATCH',
      }),

    delete: (id: string) =>
      request<void>(`/session/${id}`, {
        method: 'DELETE',
      }),
  },
};
