import { Router, type IRouter } from 'express';
import { v4 as uuidv4 } from 'uuid';
import {
  CreateSessionRequest,
  CreateSessionResponse,
  JoinSessionRequest,
  JoinSessionResponse,
  Session,
  generateInviteCode,
  generateSessionId,
} from '@sales-video/shared-types';
import { createUserWithToken } from '../services/acs.js';
import {
  saveSession,
  getSessionById,
  getSessionByCode,
  updateSession,
  deleteSession,
  getSessionsBySalesUser,
} from '../services/redis.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { config } from '../config.js';

export const sessionRouter: IRouter = Router();

/**
 * POST /api/session/create
 * Create a new session (sales user)
 */
sessionRouter.post(
  '/create',
  asyncHandler(async (req, res) => {
    const { salesUserId, salesDisplayName } = req.body as CreateSessionRequest;

    if (!salesUserId || !salesDisplayName) {
      throw new AppError(400, 'salesUserId and salesDisplayName are required');
    }

    // Generate session data
    const sessionId = generateSessionId();
    const code = generateInviteCode();
    const roomId = uuidv4(); // For ACS room (using UUID as placeholder)

    const now = new Date();
    const expiresAt = new Date(now.getTime() + config.sessionTtlSeconds * 1000);

    const session: Session = {
      id: sessionId,
      code,
      salesUserId,
      salesDisplayName,
      roomId,
      status: 'waiting',
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      participants: [],
    };

    await saveSession(session);

    // Build invite URL
    const customerAppUrl = config.corsOrigins[1] || 'http://localhost:5174';
    const inviteUrl = `${customerAppUrl}/join/${code}`;

    const response: CreateSessionResponse = {
      session,
      inviteUrl,
    };

    res.status(201).json(response);
  })
);

/**
 * POST /api/session/join
 * Join an existing session (customer)
 */
sessionRouter.post(
  '/join',
  asyncHandler(async (req, res) => {
    const { code, displayName } = req.body as JoinSessionRequest;

    if (!code || !displayName) {
      throw new AppError(400, 'code and displayName are required');
    }

    // Find session by code
    const session = await getSessionByCode(code);
    if (!session) {
      throw new AppError(404, 'Session not found. Please check the invite code.');
    }

    if (session.status === 'ended') {
      throw new AppError(410, 'This session has ended');
    }

    // Create ACS user for customer
    const { userId, token, expiresOn } = await createUserWithToken();

    // Add customer to participants
    session.participants.push({
      id: userId,
      displayName,
      role: 'customer',
      joinedAt: new Date().toISOString(),
    });

    // Update session status if first customer joins
    if (session.status === 'waiting') {
      session.status = 'active';
    }

    await updateSession(session);

    const response: JoinSessionResponse = {
      session,
      token,
      acsUserId: userId,
    };

    res.json(response);
  })
);

/**
 * GET /api/session/:id
 * Get session by ID
 */
sessionRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const session = await getSessionById(id);
    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    res.json(session);
  })
);

/**
 * GET /api/session/code/:code
 * Get session by invite code (for validation before joining)
 */
sessionRouter.get(
  '/code/:code',
  asyncHandler(async (req, res) => {
    const { code } = req.params;

    const session = await getSessionByCode(code);
    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    // Return limited info for unauthenticated users
    res.json({
      id: session.id,
      salesDisplayName: session.salesDisplayName,
      status: session.status,
    });
  })
);

/**
 * GET /api/session/user/:salesUserId
 * Get all sessions for a sales user
 */
sessionRouter.get(
  '/user/:salesUserId',
  asyncHandler(async (req, res) => {
    const { salesUserId } = req.params;

    const sessions = await getSessionsBySalesUser(salesUserId);
    res.json(sessions);
  })
);

/**
 * PATCH /api/session/:id/end
 * End a session
 */
sessionRouter.patch(
  '/:id/end',
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const session = await getSessionById(id);
    if (!session) {
      throw new AppError(404, 'Session not found');
    }

    session.status = 'ended';
    await updateSession(session);

    res.json(session);
  })
);

/**
 * DELETE /api/session/:id
 * Delete a session
 */
sessionRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    await deleteSession(id);
    res.status(204).send();
  })
);
