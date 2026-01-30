import { Session } from '@sales-video/shared-types';

// シンプルなインメモリストレージ（開発用）
const sessions = new Map<string, Session>();
const codeToSessionId = new Map<string, string>();

/**
 * Save session
 */
export async function saveSession(session: Session): Promise<void> {
  sessions.set(session.id, session);
  codeToSessionId.set(session.code, session.id);
}

/**
 * Get session by ID
 */
export async function getSessionById(sessionId: string): Promise<Session | null> {
  return sessions.get(sessionId) || null;
}

/**
 * Get session by invite code
 */
export async function getSessionByCode(code: string): Promise<Session | null> {
  const sessionId = codeToSessionId.get(code);
  if (!sessionId) return null;
  return getSessionById(sessionId);
}

/**
 * Update session
 */
export async function updateSession(session: Session): Promise<void> {
  await saveSession(session);
}

/**
 * Delete session
 */
export async function deleteSession(sessionId: string): Promise<void> {
  const session = sessions.get(sessionId);
  if (session) {
    codeToSessionId.delete(session.code);
    sessions.delete(sessionId);
  }
}

/**
 * Get all active sessions for a sales user
 */
export async function getSessionsBySalesUser(salesUserId: string): Promise<Session[]> {
  const result: Session[] = [];
  for (const session of sessions.values()) {
    if (session.salesUserId === salesUserId && session.status !== 'ended') {
      result.push(session);
    }
  }
  return result;
}

/**
 * No-op for in-memory storage
 */
export async function closeRedis(): Promise<void> {
  // Nothing to close
}
