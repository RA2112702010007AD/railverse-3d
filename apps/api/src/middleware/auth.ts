import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRole } from '@railverse/shared';
import { env } from '../config/env.js';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js';
import { authService } from '../modules/auth/auth.service.js';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      requestId?: string;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(new UnauthorizedError('Missing or invalid Authorization header'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as {
      sub: string;
      email: string;
      role: UserRole;
    };
    const authoritative = authService.getAuthoritativeUser(payload.sub);
    if (authoritative && !authoritative.isActive) {
      next(new UnauthorizedError('Account deactivated'));
      return;
    }
    req.user = {
      userId: payload.sub,
      email: payload.email,
      role: authoritative ? authoritative.role : payload.role,
    };
    next();
  } catch {
    next(new UnauthorizedError('Access token is invalid or expired'));
  }
}

export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next();
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as {
      sub: string;
      email: string;
      role: UserRole;
    };
    const authoritative = authService.getAuthoritativeUser(payload.sub);
    if (!authoritative || authoritative.isActive) {
      req.user = {
        userId: payload.sub,
        email: payload.email,
        role: authoritative ? authoritative.role : payload.role,
      };
    }
  } catch {
    // Ignore expired optional tokens and proceed as guest
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError(`Requires role: ${roles.join(' or ')}`));
      return;
    }
    next();
  };
}
