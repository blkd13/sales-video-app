import { CommunicationIdentityClient, CommunicationUserToken } from '@azure/communication-identity';
import { config } from '../config.js';

let identityClient: CommunicationIdentityClient | null = null;

function getIdentityClient(): CommunicationIdentityClient {
  if (!identityClient) {
    if (!config.acsConnectionString) {
      throw new Error('ACS_CONNECTION_STRING is not configured');
    }
    identityClient = new CommunicationIdentityClient(config.acsConnectionString);
  }
  return identityClient;
}

export interface AcsUserWithToken {
  userId: string;
  token: string;
  expiresOn: Date;
}

/**
 * Create a new ACS user and get token with video/chat scopes
 */
export async function createUserWithToken(): Promise<AcsUserWithToken> {
  const client = getIdentityClient();
  const userAndToken: CommunicationUserToken = await client.createUserAndToken(['voip', 'chat']);

  return {
    userId: userAndToken.user.communicationUserId,
    token: userAndToken.token,
    expiresOn: userAndToken.expiresOn,
  };
}

/**
 * Get a new token for an existing ACS user
 */
export async function getTokenForUser(userId: string): Promise<AcsUserWithToken> {
  const client = getIdentityClient();
  const tokenResponse = await client.getToken({ communicationUserId: userId }, ['voip', 'chat']);

  return {
    userId,
    token: tokenResponse.token,
    expiresOn: tokenResponse.expiresOn,
  };
}

/**
 * Revoke all tokens for a user
 */
export async function revokeTokens(userId: string): Promise<void> {
  const client = getIdentityClient();
  await client.revokeTokens({ communicationUserId: userId });
}

/**
 * Delete an ACS user
 */
export async function deleteUser(userId: string): Promise<void> {
  const client = getIdentityClient();
  await client.deleteUser({ communicationUserId: userId });
}
