import { Router, type IRouter } from 'express';
import { TokenRequest, TokenResponse } from '@sales-video/shared-types';
import { createUserWithToken, getTokenForUser } from '../services/acs.js';
import { getSessionById } from '../services/redis.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const tokenRouter: IRouter = Router();

/**
 * POST /api/token/create
 * Create a new ACS user and get token
 */
tokenRouter.post(
  '/create',
  asyncHandler(async (_req, res) => {
    const { userId, token, expiresOn } = await createUserWithToken();

    const response: TokenResponse & { userId: string } = {
      token,
      expiresOn: expiresOn.toISOString(),
      userId,
    };

    res.json(response);
  })
);

/**
 * POST /api/token/refresh
 * Refresh token for existing user
 */
tokenRouter.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const { sessionId, userId } = req.body as TokenRequest;

    if (!sessionId || !userId) {
      throw new AppError(400, 'sessionId and userId are required');
    }

    // Verify session exists
    const session = await getSessionById(sessionId);
    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    // Verify user is a participant
    const isParticipant =
      session.salesUserId === userId ||
      session.participants.some((p) => p.id === userId);

    if (!isParticipant) {
      throw new AppError(403, 'User is not a participant in this session');
    }

    const { token, expiresOn } = await getTokenForUser(userId);

    const response: TokenResponse = {
      token,
      expiresOn: expiresOn.toISOString(),
    };

    res.json(response);
  })
);
