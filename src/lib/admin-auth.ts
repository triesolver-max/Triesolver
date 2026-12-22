import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);
const KEY_LENGTH = 64;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// Session signing key read from process.env with in-memory random fallback
const SESSION_SECRET =
  process.env['SESSION_SECRET']?.trim() || crypto.randomBytes(32).toString('hex');

export interface AdminSessionPayload {
  sub: 'admin';
  email: string;
  role: 'admin';
  iat: number;
  exp: number;
}

export function timingSafeStringMatch(provided: string, expected: string): boolean {
  const hashA = crypto.createHash('sha256').update(provided, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex || !/^[0-9a-f]+$/i.test(keyHex)) return false;

  const expected = Buffer.from(keyHex, 'hex');
  const derived = (await scryptAsync(password, salt, expected.length)) as Buffer;
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function getEnvAdminConfig(): {
  active: boolean;
  email: string;
  passwordPlain: string;
  passwordHash: string;
} {
  const email = (process.env['ADMIN_LOGIN_EMAIL']?.trim() || 'triesolver@gmail.com').toLowerCase();
  const passwordPlain = process.env['ADMIN_LOGIN_PASSWORD']?.trim() || '';
  const passwordHash = process.env['ADMIN_LOGIN_PASSWORD_HASH']?.trim() || '';
  return {
    active: Boolean(passwordPlain || passwordHash),
    email,
    passwordPlain,
    passwordHash,
  };
}

export async function verifyEnvAdminCredentials(
  email: string,
  password: string,
): Promise<boolean> {
  const envCfg = getEnvAdminConfig();
  if (!envCfg.active) return false;
  const emailOk = timingSafeStringMatch(email.trim().toLowerCase(), envCfg.email);
  if (!emailOk) return false;
  if (envCfg.passwordHash) {
    return verifyPassword(password, envCfg.passwordHash);
  }
  return timingSafeStringMatch(password, envCfg.passwordPlain);
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload, 'utf8')
    .digest('base64url');
}

export function createAdminSessionToken(email: string): string {
  const now = Date.now();
  const payload: AdminSessionPayload = {
    sub: 'admin',
    email: email.trim().toLowerCase(),
    role: 'admin',
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(encoded);
  return `${encoded}.${signature}`;
}

export function verifyAdminSessionToken(token: string): AdminSessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSig = signPayload(encoded);
  if (!timingSafeStringMatch(signature, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as Partial<AdminSessionPayload>;
    if (
      parsed.sub !== 'admin' ||
      parsed.role !== 'admin' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed as AdminSessionPayload;
  } catch {
    return null;
  }
}
