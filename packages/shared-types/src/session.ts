/**
 * Session status
 */
export type SessionStatus = 'waiting' | 'active' | 'ended';

/**
 * Session participant info
 */
export interface SessionParticipant {
  id: string;
  displayName: string;
  role: 'sales' | 'customer';
  joinedAt: string;
}

/**
 * Session data stored in Redis
 */
export interface Session {
  id: string;
  code: string; // 6-digit invite code
  salesUserId: string;
  salesDisplayName: string;
  roomId: string; // ACS room ID
  status: SessionStatus;
  createdAt: string;
  expiresAt: string;
  participants: SessionParticipant[];
}

/**
 * Session creation request
 */
export interface CreateSessionRequest {
  salesUserId: string;
  salesDisplayName: string;
}

/**
 * Session creation response
 */
export interface CreateSessionResponse {
  session: Session;
  inviteUrl: string;
}

/**
 * Join session request (customer)
 */
export interface JoinSessionRequest {
  code: string;
  displayName: string;
}

/**
 * Join session response
 */
export interface JoinSessionResponse {
  session: Session;
  token: string;
  acsUserId: string;
}

/**
 * Token request for existing participants
 */
export interface TokenRequest {
  sessionId: string;
  userId: string;
}

/**
 * Token response
 */
export interface TokenResponse {
  token: string;
  expiresOn: string;
}

/**
 * API error response
 */
export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
}

/**
 * Generate a 6-digit invite code
 */
export function generateInviteCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Generate session ID
 */
export function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}
