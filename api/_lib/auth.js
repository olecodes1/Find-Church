import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { query } from './db.js';
import { error } from './http.js';

const COOKIE_NAME = 'admin_session';
const SESSION_DAYS = 7;
const MIN_PASSWORD_LENGTH = 8;

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hash] = parts;
  const expected = Buffer.from(hash, 'hex');
  if (!expected.length) return false;
  const actual = scryptSync(String(password), salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function sha256(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}

export function validateNewPassword(password, username) {
  const value = String(password || '');
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
  }
  if (username && value.toLowerCase() === String(username).toLowerCase()) {
    return 'Password must not be the same as the username.';
  }
  return null;
}

function parseCookies(req) {
  const header = req.headers?.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) cookies[key] = decodeURIComponent(value);
  }
  return cookies;
}

function isSecureRequest(req) {
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') return true;
  return String(req.headers?.['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
}

export function setSessionCookie(req, res, token) {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const secure = isSecureRequest(req) ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure}`
  );
}

export function clearSessionCookie(req, res) {
  const secure = isSecureRequest(req) ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secure}`);
}

export function getSessionToken(req) {
  return parseCookies(req)[COOKIE_NAME] || null;
}

export async function createSession(req, res, adminId) {
  const token = randomBytes(32).toString('hex');
  await query(
    `INSERT INTO admin_sessions (token_hash, admin_id, expires_at)
     VALUES ($1, $2, now() + ($3 || ' days')::interval)`,
    [sha256(token), adminId, String(SESSION_DAYS)]
  );
  setSessionCookie(req, res, token);
  return token;
}

export async function destroySession(req, res) {
  const token = getSessionToken(req);
  if (token) {
    await query('DELETE FROM admin_sessions WHERE token_hash = $1', [sha256(token)]);
  }
  clearSessionCookie(req, res);
}

export async function getSessionAdmin(req) {
  const token = getSessionToken(req);
  if (!token) return null;
  const { rows } = await query(
    `SELECT u.admin_id, u.username, u.must_change_password
     FROM admin_sessions s
     JOIN admin_users u ON u.admin_id = s.admin_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)]
  );
  return rows[0] || null;
}

/** Returns the signed-in admin, or sends a 401 response and returns null. */
export async function requireAdmin(req, res) {
  const admin = await getSessionAdmin(req);
  if (!admin) {
    error(res, 'Please sign in as admin to make changes.', 401);
    return null;
  }
  return admin;
}
