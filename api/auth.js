import { query, dbErrorResponse } from './_lib/db.js';
import { json, error, handleOptions, getInput, clean, first } from './_lib/http.js';
import {
  hashPassword,
  verifyPassword,
  validateNewPassword,
  createSession,
  destroySession,
  getSessionAdmin,
} from './_lib/auth.js';

function publicUser(admin) {
  return { username: admin.username, must_change_password: Boolean(admin.must_change_password) };
}

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;

  const method = req.method || 'GET';
  const q = { ...(req.query || {}) };
  try {
    const url = new URL(req.url, 'http://localhost');
    for (const [k, v] of url.searchParams.entries()) if (q[k] === undefined) q[k] = v;
  } catch { /* ignore */ }

  try {
    if (method === 'GET') {
      const count = await query('SELECT COUNT(*)::int AS n FROM admin_users');
      const admin = await getSessionAdmin(req);
      return json(res, {
        adminExists: count.rows[0].n > 0,
        authenticated: Boolean(admin),
        user: admin ? publicUser(admin) : null,
      });
    }

    if (method !== 'POST') return error(res, 'Method not allowed', 405);

    const data = getInput(req);
    const action = clean(first(q.action)) || clean(data.action);

    if (action === 'signup') {
      const username = clean(data.username);
      const password = String(data.password || '');
      if (!username) return error(res, 'Username is required.');
      if (username.length < 3 || username.length > 50) return error(res, 'Username must be 3 to 50 characters long.');
      if (!/^[A-Za-z0-9._@-]+$/.test(username)) return error(res, 'Username may only use letters, numbers, dots, dashes, underscores and @.');
      const passwordProblem = validateNewPassword(password, username);
      if (passwordProblem) return error(res, passwordProblem);

      const count = await query('SELECT COUNT(*)::int AS n FROM admin_users');
      if (count.rows[0].n > 0) {
        return error(res, 'An admin account already exists. Please sign in instead.', 403);
      }

      // First account created is the only superuser. It must change this password after first sign-in.
      const inserted = await query(
        `INSERT INTO admin_users (username, password_hash, must_change_password)
         VALUES ($1, $2, true)
         RETURNING admin_id, username, must_change_password`,
        [username, hashPassword(password)]
      );
      const admin = inserted.rows[0];
      await createSession(req, res, admin.admin_id);
      return json(res, { user: publicUser(admin), message: 'Admin account created. Please set your own password.' }, 201);
    }

    if (action === 'login') {
      const username = clean(data.username);
      const password = String(data.password || '');
      if (!username || !password) return error(res, 'Username and password are required.');

      const found = await query(
        'SELECT admin_id, username, password_hash, must_change_password FROM admin_users WHERE lower(username) = lower($1)',
        [username]
      );
      const admin = found.rows[0];
      if (!admin || !verifyPassword(password, admin.password_hash)) {
        return error(res, 'Wrong username or password.', 401);
      }
      await createSession(req, res, admin.admin_id);
      return json(res, { user: publicUser(admin), message: 'Signed in.' });
    }

    if (action === 'change-password') {
      const admin = await getSessionAdmin(req);
      if (!admin) return error(res, 'Please sign in first.', 401);

      const currentPassword = String(data.current_password || '');
      const newPassword = String(data.new_password || '');
      const found = await query('SELECT password_hash FROM admin_users WHERE admin_id = $1', [admin.admin_id]);
      if (!found.rows.length || !verifyPassword(currentPassword, found.rows[0].password_hash)) {
        return error(res, 'Current password is wrong.', 400);
      }
      if (currentPassword === newPassword) {
        return error(res, 'Choose a new password that is different from the current one.', 400);
      }
      const passwordProblem = validateNewPassword(newPassword, admin.username);
      if (passwordProblem) return error(res, passwordProblem);

      await query(
        `UPDATE admin_users
         SET password_hash = $1, must_change_password = false, updated_at = now()
         WHERE admin_id = $2`,
        [hashPassword(newPassword), admin.admin_id]
      );
      return json(res, { message: 'Password changed successfully.' });
    }

    if (action === 'logout') {
      await destroySession(req, res);
      return json(res, { message: 'Signed out.' });
    }

    return error(res, 'Unknown auth action.', 400);
  } catch (err) {
    return dbErrorResponse(err, res);
  }
}
