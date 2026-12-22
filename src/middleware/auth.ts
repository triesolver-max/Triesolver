import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import {
  timingSafeStringMatch,
  verifyAdminSessionToken,
} from '../lib/admin-auth.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/queries.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  isAdminViaSecret?: boolean;
  adminEmail?: string;
}

const DEFAULT_ADMIN_EMAILS = ['triesolver@gmail.com'];

function getAllowedAdminEmails(): Set<string> {
  const configured = (process.env['ADMIN_EMAILS'] ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...configured]);
}

export const requireAdminAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const configuredSecret = process.env['ADMIN_SECRET_KEY']?.trim();
  const providedSecret = req.headers['x-admin-secret'];

  if (
    configuredSecret &&
    typeof providedSecret === 'string' &&
    providedSecret.length > 0 &&
    timingSafeStringMatch(providedSecret, configuredSecret)
  ) {
    req.isAdminViaSecret = true;
    req.adminEmail = process.env['ADMIN_LOGIN_EMAIL']?.trim().toLowerCase() || 'admin-key';
    next();
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Please sign in to access the admin panel.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token.' });
    return;
  }

  // Path 1: Server-signed admin email/password session token
  const session = verifyAdminSessionToken(token);
  if (session) {
    req.adminEmail = session.email;
    next();
    return;
  }

  // Path 2: Firebase Google Sign-In ID token restricted to allowlisted founder emails
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email ?? '').toLowerCase();
    const allowed = getAllowedAdminEmails();
    if (!email || !allowed.has(email)) {
      res.status(403).json({
        error: `Access restricted: ${email || 'This account'} is not in the authorized admin list.`,
      });
      return;
    }
    req.user = decoded;
    req.adminEmail = email;
    await getOrCreateUser(decoded.uid, email, decoded.name ?? null);
    next();
    return;
  } catch (error) {
    console.error('Error verifying authentication token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
    return;
  }
};
