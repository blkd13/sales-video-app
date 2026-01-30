import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Session, JoinSessionResponse } from '@sales-video/shared-types';
import { api } from '../api/client';

interface CallContextValue {
  session: Session | null;
  acsToken: string | null;
  acsUserId: string | null;
  displayName: string;
  isLoading: boolean;
  error: string | null;
  setDisplayName: (name: string) => void;
  validateCode: (code: string) => Promise<{ salesDisplayName: string } | null>;
  joinSession: (code: string) => Promise<void>;
  leaveSession: () => void;
  clearError: () => void;
}

const CallContext = createContext<CallContextValue | null>(null);

export function CallProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [acsToken, setAcsToken] = useState<string | null>(null);
  const [acsUserId, setAcsUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateCode = useCallback(async (code: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const info = await api.session.getByCode(code);
      if (info.status === 'ended') {
        throw new Error('このセッションは終了しています');
      }
      return { salesDisplayName: info.salesDisplayName };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'セッションが見つかりません';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const joinSession = useCallback(async (code: string) => {
    if (!displayName.trim()) {
      setError('お名前を入力してください');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response: JoinSessionResponse = await api.session.join({
        code,
        displayName: displayName.trim(),
      });

      setSession(response.session);
      setAcsToken(response.token);
      setAcsUserId(response.acsUserId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'セッションへの参加に失敗しました';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [displayName]);

  const leaveSession = useCallback(() => {
    setSession(null);
    setAcsToken(null);
    setAcsUserId(null);
    setDisplayName('');
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return (
    <CallContext.Provider
      value={{
        session,
        acsToken,
        acsUserId,
        displayName,
        isLoading,
        error,
        setDisplayName,
        validateCode,
        joinSession,
        leaveSession,
        clearError,
      }}
    >
      {children}
    </CallContext.Provider>
  );
}

export function useCall() {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within a CallProvider');
  }
  return context;
}
