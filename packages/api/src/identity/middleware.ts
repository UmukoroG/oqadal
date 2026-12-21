import { Request, Response, NextFunction } from 'express';
import { verifyToken, verifyDevToken, TokenPayload } from './jwt.js';
import { UnauthorizedError, ForbiddenError } from '../middleware/errorHandler.js';

declare global {
  namespace Express {
    interface Request {
      auth?: TokenPayload;
      tenantId?: string;
      userId?: string;
    }
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing authorization header');
    }

    const token = authHeader.slice(7);

    let payload: TokenPayload;

    // In development, also accept dev tokens
    if (process.env.NODE_ENV === 'development') {
      try {
        payload = verifyDevToken(token);
      } catch {
        payload = await verifyToken(token);
      }
    } else {
      payload = await verifyToken(token);
    }

    req.auth = payload;
    req.tenantId = payload.tenant_id;
    req.userId = payload.user_id;

    next();
  } catch (error) {
    next(new UnauthorizedError('Invalid or expired token'));
  }
}

export function requireTenant(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  if (!req.tenantId) {
    return next(new ForbiddenError('Tenant context required'));
  }
  next();
}

export function requireAdmin(
  req: Request,
  _res: Response,
  next: NextFunction
) {
  if (!req.auth?.role || req.auth.role !== 'admin') {
    return next(new ForbiddenError('Admin access required'));
  }
  next();
}
