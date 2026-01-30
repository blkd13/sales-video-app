import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Session, CreateSessionResponse } from '@sales-video/shared-types';
import { api } from '../api/client';

interface SessionContextValue {
  session: Session | null;
  inviteUrl: string | null;
  acsToken: string | null;
  acsUserId: string | null;
  isLoading: boolean;
  error: string | null;
  createSession: (displayName: string) => Promise<void>;
  endSession: () => Promise<void>;
  refreshToken: () => Promise<void>;
  clearError: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

// Mock sales user ID for now (will be replaced with actual auth)
const MOCK_SALES_USER_ID = 'sales_user_001';

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [acsToken, setAcsToken] = useState<string | null>(null);
  const [acsUserId, setAcsUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createSession = useCallback(async (displayName: string) => {
    setIsLoading(true);
    setError(null);

    try {
      // First, get ACS token for sales user
      const tokenData = await api.token.create();
      setAcsToken(tokenData.token);
      setAcsUserId(tokenData.userId);

      // Create session
      const response: CreateSessionResponse = await api.session.create({
        salesUserId: MOCK_SALES_USER_ID,
        salesDisplayName: displayName,
      });

      setSession(response.session);
      setInviteUrl(response.inviteUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create session';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const endSession = useCallback(async () => {
    if (!session) return;

    setIsLoading(true);
    setError(null);

    try {
      await api.session.end(session.id);
      setSession(null);
      setInviteUrl(null);
      setAcsToken(null);
      setAcsUserId(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to end session';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [session]);

  const refreshToken = useCallback(async () => {
    if (!session || !acsUserId) return;

    try {
      const tokenData = await api.token.refresh(session.id, acsUserId);
      setAcsToken(tokenData.token);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to refresh token';
      setError(message);
      throw err;
    }
  }, [session, acsUserId]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return (
    <SessionContext.Provider
      value={{
        session,
        inviteUrl,
        acsToken,
        acsUserId,
        isLoading,
        error,
        createSession,
        endSession,
        refreshToken,
        clearError,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}
