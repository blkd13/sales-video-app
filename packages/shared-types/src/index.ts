// Data Channel types and utilities
export {
  DATA_CHANNEL_IDS,
  type UserRole,
  type ImageChangeMessage,
  type ClearImageMessage,
  type HeartbeatMessage,
  type ParticipantJoinedMessage,
  type ParticipantLeftMessage,
  type DataChannelMessage,
  createImageChangeMessage,
  createClearImageMessage,
  createHeartbeatMessage,
  createParticipantJoinedMessage,
  createParticipantLeftMessage,
  serializeMessage,
  deserializeMessage,
} from './dataChannel.js';

// Session types and utilities
export {
  type SessionStatus,
  type SessionParticipant,
  type Session,
  type CreateSessionRequest,
  type CreateSessionResponse,
  type JoinSessionRequest,
  type JoinSessionResponse,
  type TokenRequest,
  type TokenResponse,
  type ApiError,
  generateInviteCode,
  generateSessionId,
} from './session.js';
