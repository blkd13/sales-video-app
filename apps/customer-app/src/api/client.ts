import {
  JoinSessionRequest,
  JoinSessionResponse,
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

  return response.json();
}

export const api = {
  // Session endpoints
  session: {
    getByCode: (code: string) =>
      request<{ id: string; salesDisplayName: string; status: string }>(
        `/session/code/${code}`
      ),

    join: (data: JoinSessionRequest) =>
      request<JoinSessionResponse>('/session/join', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },

  // Token endpoints
  token: {
    refresh: (sessionId: string, userId: string) =>
      request<TokenResponse>('/token/refresh', {
        method: 'POST',
        body: JSON.stringify({ sessionId, userId }),
      }),
  },
};
