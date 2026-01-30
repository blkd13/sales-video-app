/**
 * Data Channel IDs
 */
export const DATA_CHANNEL_IDS = {
  IMAGE_CONTROL: 1000,
  STATE_SYNC: 1001,
} as const;

/**
 * User roles
 */
export type UserRole = 'sales' | 'customer';

/**
 * Image change message (Sales → Customer)
 */
export interface ImageChangeMessage {
  type: 'IMAGE_CHANGE';
  payload: {
    url: string;
    caption?: string;
  };
}

/**
 * Clear image message (Sales → Customer)
 */
export interface ClearImageMessage {
  type: 'CLEAR_IMAGE';
}

/**
 * Heartbeat message (bidirectional)
 */
export interface HeartbeatMessage {
  type: 'HEARTBEAT';
  payload: {
    role: UserRole;
    timestamp: number;
  };
}

/**
 * Participant joined notification
 */
export interface ParticipantJoinedMessage {
  type: 'PARTICIPANT_JOINED';
  payload: {
    role: UserRole;
    displayName: string;
  };
}

/**
 * Participant left notification
 */
export interface ParticipantLeftMessage {
  type: 'PARTICIPANT_LEFT';
  payload: {
    role: UserRole;
  };
}

/**
 * All data channel message types
 */
export type DataChannelMessage =
  | ImageChangeMessage
  | ClearImageMessage
  | HeartbeatMessage
  | ParticipantJoinedMessage
  | ParticipantLeftMessage;

/**
 * Helper to create typed messages
 */
export function createImageChangeMessage(url: string, caption?: string): ImageChangeMessage {
  return {
    type: 'IMAGE_CHANGE',
    payload: { url, caption },
  };
}

export function createClearImageMessage(): ClearImageMessage {
  return { type: 'CLEAR_IMAGE' };
}

export function createHeartbeatMessage(role: UserRole): HeartbeatMessage {
  return {
    type: 'HEARTBEAT',
    payload: { role, timestamp: Date.now() },
  };
}

export function createParticipantJoinedMessage(role: UserRole, displayName: string): ParticipantJoinedMessage {
  return {
    type: 'PARTICIPANT_JOINED',
    payload: { role, displayName },
  };
}

export function createParticipantLeftMessage(role: UserRole): ParticipantLeftMessage {
  return {
    type: 'PARTICIPANT_LEFT',
    payload: { role },
  };
}

/**
 * Serialize message for sending
 */
export function serializeMessage(message: DataChannelMessage): string {
  return JSON.stringify(message);
}

/**
 * Deserialize received message
 */
export function deserializeMessage(data: string): DataChannelMessage | null {
  try {
    return JSON.parse(data) as DataChannelMessage;
  } catch {
    return null;
  }
}
