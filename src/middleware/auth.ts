import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/queries.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  isAdminViaSecret?: boolean;
}

const DEFAULT_ADMIN_EMAILS = ['babacarrom06@gmail.com', 'triesolver@gmail.com'];

function getAllowedAdminEmails(): Set<string> {
  const configured = (process.env['ADMIN_EMAILS'] ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...configured]);
}

function timingSafeMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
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
    timingSafeMatch(providedSecret, configuredSecret)
  ) {
    req.isAdminViaSecret = true;
    next();
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Please sign in to access the founder dashboard.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email ?? '').toLowerCase();
    const allowed = getAllowedAdminEmails();
    if (!email || !allowed.has(email)) {
      res.status(403).json({
        error: `Access restricted: ${email || 'This account'} is not in the authorized founder list.`,
      });
      return;
    }
    req.user = decoded;
    await getOrCreateUser(decoded.uid, email, decoded.name ?? null);
    next();
    return;
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
    return;
  }
};
