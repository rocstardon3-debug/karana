import type { AuthUser } from '../auth';

/* requireAuth attaches the authenticated user to the request. */
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
