import crypto from 'crypto';
import { pool } from '../config/db.js';

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function extractSessionToken(req) {
  const headerToken = req.headers['x-session-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.trim();
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  return null;
}

export function verifyTokenHash(providedToken, storedHash) {
  if (
    typeof providedToken !== 'string' ||
    typeof storedHash !== 'string' ||
    !/^[a-f0-9]{64}$/i.test(storedHash)
  ) {
    return false;
  }

  const providedHash = hashToken(providedToken);
  const bufA = Buffer.from(providedHash, 'hex');
  const bufB = Buffer.from(storedHash, 'hex');

  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function authorizeUser(req, userId) {
  const token = extractSessionToken(req);
  if (!token) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }

  const result = await pool.query(
    `SELECT id, name, email, raw_cv_text, education, past_companies,
            skills, interests, target_roles, created_at, session_token_hash
     FROM user_profiles
     WHERE id = $1`,
    [userId]
  );

  if (result.rows.length === 0) {
    return { ok: false, status: 404, error: 'Profile not found.' };
  }

  const { session_token_hash: storedHash, ...publicProfile } = result.rows[0];
  if (!verifyTokenHash(token, storedHash)) {
    return { ok: false, status: 403, error: 'Forbidden: invalid session token.' };
  }

  return { ok: true, profile: publicProfile };
}
