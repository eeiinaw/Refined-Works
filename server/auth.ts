import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  return process.env.SESSION_SECRET?.trim() || EPHEMERAL_SESSION_SECRET;
}

export function getEnvPasscode(): string {
  return process.env.ADMIN_PASSCODE?.trim() || '';
}

export function hasClaimedPassword(): boolean {
  const row = db.prepare('SELECT id FROM admin_auth WHERE id = ?').get('primary') as { id: string } | undefined;
  return Boolean(row);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

export function claimInitialAdminPassword(password: string): boolean {
  if (getEnvPasscode()) {
    return false;
  }
  if (hasClaimedPassword()) {
    return false;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  db.prepare('INSERT INTO admin_auth (id, password_hash, password_salt, updated_at) VALUES (?, ?, ?, ?)').run(
    'primary',
    hash,
    salt,
    new Date().toISOString()
  );
  return true;
}

export function updateClaimedAdminPassword(currentPassword: string, newPassword: string): boolean {
  if (!verifyAdminPassword(currentPassword)) {
    return false;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(newPassword, salt);
  db.prepare(
    'INSERT INTO admin_auth (id, password_hash, password_salt, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET password_hash = excluded.password_hash, password_salt = excluded.password_salt, updated_at = excluded.updated_at'
  ).run('primary', hash, salt, new Date().toISOString());
  return true;
}

export function verifyAdminPassword(candidate: string): boolean {
  const envPasscode = getEnvPasscode();
  if (envPasscode) {
    const a = Buffer.from(candidate);
    const b = Buffer.from(envPasscode);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  const row = db.prepare('SELECT password_hash, password_salt FROM admin_auth WHERE id = ?').get('primary') as
    | { password_hash: string; password_salt: string }
    | undefined;
  if (!row) return false;
  const computed = Buffer.from(hashPassword(candidate, row.password_salt), 'hex');
  const stored = Buffer.from(row.password_hash, 'hex');
  if (computed.length !== stored.length) return false;
  return crypto.timingSafeEqual(computed, stored);
}

export function issueAdminToken(): string {
  const payload = {
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 12 * 60 * 60 * 1000,
    jti: crypto.randomUUID(),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as { exp?: number; role?: string };
    return payload.role === 'admin' && typeof payload.exp === 'number' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }
  next();
}
