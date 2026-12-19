import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { query } from '../api/_lib/db.js';
import { hashPassword } from '../api/_lib/auth.js';
import authHandler from '../api/auth.js';
import conferencesHandler from '../api/conferences.js';
import areasHandler from '../api/areas.js';
import churchesHandler from '../api/churches.js';
import statisticsHandler from '../api/statistics.js';
import { callHandler, cookieFrom } from './helpers.mjs';

const hasDbUrl = Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL);
let dbReady = false;
if (hasDbUrl) {
  try {
    await query('SELECT 1 FROM admin_users LIMIT 1');
    dbReady = true;
  } catch (error) {
    console.log('Database is not ready; integration tests will be skipped:', error.message);
  }
}

const skip = !dbReady;

const testUsername = `__test_admin_${Date.now()}`;
const testPassword = 'InitialPass123';
const changedPassword = 'ChangedPass456';
let sessionCookie = '';
let confId = null;
let areaId = null;
let churchId = null;

after(async () => {
  if (!dbReady) return;
  await query("DELETE FROM admin_sessions WHERE admin_id IN (SELECT admin_id FROM admin_users WHERE username LIKE '__test_%')");
  await query("DELETE FROM admin_users WHERE username LIKE '__test_%'");
  await query("DELETE FROM churches WHERE local_church_name LIKE '__Test%'");
  await query("DELETE FROM areas WHERE area_name LIKE '__Test%'");
  await query("DELETE FROM conferences WHERE conference_name LIKE '__Test%'");
});

test('auth status is readable and reports whether an admin exists', { skip }, async () => {
  const res = await callHandler(authHandler, {});
  assert.equal(res.status, 200);
  assert.equal(typeof res.body.adminExists, 'boolean');
  assert.equal(res.body.authenticated, false);
  assert.equal(res.body.user, null);
});

test('sign up works only when no admin exists, and the first account must change its password', { skip }, async () => {
  const state = await callHandler(authHandler, {});
  const payload = { username: '__test_signup', password: 'FirstSignup123' };

  if (state.body.adminExists) {
    const res = await callHandler(authHandler, { method: 'POST', query: { action: 'signup' }, body: payload });
    assert.equal(res.status, 403, 'a second admin must be blocked');
    return;
  }

  const res = await callHandler(authHandler, { method: 'POST', query: { action: 'signup' }, body: payload });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.username, '__test_signup');
  assert.equal(res.body.user.must_change_password, true);

  const cookie = cookieFrom(res.setCookie);
  assert.match(cookie, /^admin_session=/);
  const me = await callHandler(authHandler, { cookie });
  assert.equal(me.body.authenticated, true);

  // Remove the test account so the real superuser sign-up still works.
  await query("DELETE FROM admin_sessions WHERE admin_id IN (SELECT admin_id FROM admin_users WHERE username LIKE '__test_%')");
  await query("DELETE FROM admin_users WHERE username LIKE '__test_%'");
});

test('sign up rejects weak passwords and bad usernames', { skip }, async () => {
  const weak = await callHandler(authHandler, {
    method: 'POST',
    query: { action: 'signup' },
    body: { username: '__test_weak', password: 'short' },
  });
  assert.equal(weak.status, 400);

  const badName = await callHandler(authHandler, {
    method: 'POST',
    query: { action: 'signup' },
    body: { username: 'a b', password: 'LongEnough123' },
  });
  assert.equal(badName.status, 400);
});

test('login rejects a wrong password and creates a session for the right one', { skip }, async () => {
  await query("DELETE FROM admin_users WHERE username LIKE '__test_%'");
  const inserted = await query(
    'INSERT INTO admin_users (username, password_hash, must_change_password) VALUES ($1, $2, true) RETURNING admin_id',
    [testUsername, hashPassword(testPassword)]
  );
  assert.ok(inserted.rows[0].admin_id);

  const bad = await callHandler(authHandler, {
    method: 'POST',
    query: { action: 'login' },
    body: { username: testUsername, password: 'wrong-password' },
  });
  assert.equal(bad.status, 401);

  const good = await callHandler(authHandler, {
    method: 'POST',
    query: { action: 'login' },
    body: { username: testUsername, password: testPassword },
  });
  assert.equal(good.status, 200);
  assert.equal(good.body.user.must_change_password, true);
  sessionCookie = cookieFrom(good.setCookie);
  assert.match(sessionCookie, /^admin_session=/);

  const me = await callHandler(authHandler, { cookie: sessionCookie });
  assert.equal(me.body.authenticated, true);
  assert.equal(me.body.user.username, testUsername);
});

test('mutations are blocked without a session', { skip }, async () => {
  const res = await callHandler(conferencesHandler, {
    method: 'POST',
    body: { conference_name: '__Test Unauthorized' },
  });
  assert.equal(res.status, 401);

  const areaRes = await callHandler(areasHandler, {
    method: 'POST',
    body: { conference_id: 1, area_name: '__Test Unauthorized' },
  });
  assert.equal(areaRes.status, 401);

  const churchRes = await callHandler(churchesHandler, {
    method: 'DELETE',
    query: { id: '1' },
  });
  assert.equal(churchRes.status, 401);
});

test('the first sign-in requires a password change', { skip }, async () => {
  const wrongSession = await callHandler(authHandler, {
    method: 'POST',
    query: { action: 'change-password' },
    body: { current_password: testPassword, new_password: changedPassword },
  });
  assert.equal(wrongSession.status, 401);

  const wrongCurrent = await callHandler(authHandler, {
    method: 'POST',
    query: { action: 'change-password' },
    cookie: sessionCookie,
    body: { current_password: 'not-the-password', new_password: changedPassword },
  });
  assert.equal(wrongCurrent.status, 400);

  const tooShort = await callHandler(authHandler, {
    method: 'POST',
    query: { action: 'change-password' },
    cookie: sessionCookie,
    body: { current_password: testPassword, new_password: 'short' },
  });
  assert.equal(tooShort.status, 400);

  const changed = await callHandler(authHandler, {
    method: 'POST',
    query: { action: 'change-password' },
    cookie: sessionCookie,
    body: { current_password: testPassword, new_password: changedPassword },
  });
  assert.equal(changed.status, 200);

  const me = await callHandler(authHandler, { cookie: sessionCookie });
  assert.equal(me.body.user.must_change_password, false);

  const oldLogin = await callHandler(authHandler, {
    method: 'POST',
    query: { action: 'login' },
    body: { username: testUsername, password: testPassword },
  });
  assert.equal(oldLogin.status, 401);

  const newLogin = await callHandler(authHandler, {
    method: 'POST',
    query: { action: 'login' },
    body: { username: testUsername, password: changedPassword },
  });
  assert.equal(newLogin.status, 200);
  assert.equal(newLogin.body.user.must_change_password, false);
});

test('conference create, read, update', { skip }, async () => {
  const created = await callHandler(conferencesHandler, {
    method: 'POST',
    cookie: sessionCookie,
    body: { conference_name: '__Test Conference', provinces: ['Gauteng', 'Free State'] },
  });
  assert.equal(created.status, 201);
  confId = created.body.conference_id;

  const got = await callHandler(conferencesHandler, { query: { id: String(confId) } });
  assert.equal(got.status, 200);
  assert.equal(got.body.conference_name, '__Test Conference');
  assert.deepEqual([...got.body.provinces].sort(), ['Free State', 'Gauteng']);

  const updated = await callHandler(conferencesHandler, {
    method: 'PUT',
    query: { id: String(confId) },
    cookie: sessionCookie,
    body: { conference_name: '__Test Conference', conference_president: 'Test President' },
  });
  assert.equal(updated.status, 200);

  const gotAgain = await callHandler(conferencesHandler, { query: { id: String(confId) } });
  assert.equal(gotAgain.body.conference_president, 'Test President');
});

test('area and church create, update, and validation', { skip }, async () => {
  const area = await callHandler(areasHandler, {
    method: 'POST',
    cookie: sessionCookie,
    body: { conference_id: confId, area_name: '__Test Area' },
  });
  assert.equal(area.status, 201);
  areaId = area.body.area_id;

  const allAreas = await callHandler(areasHandler, { query: {} });
  const foreignArea = allAreas.body.find((a) => Number(a.conference_id) !== Number(confId));
  assert.ok(foreignArea, 'an area from another conference exists');

  const mismatch = await callHandler(churchesHandler, {
    method: 'POST',
    cookie: sessionCookie,
    body: { conference_id: confId, area_id: foreignArea.area_id, local_church_name: '__Test Church' },
  });
  assert.equal(mismatch.status, 400);

  const missing = await callHandler(churchesHandler, {
    method: 'POST',
    cookie: sessionCookie,
    body: { conference_id: confId, area_id: areaId },
  });
  assert.equal(missing.status, 400);

  const created = await callHandler(churchesHandler, {
    method: 'POST',
    cookie: sessionCookie,
    body: {
      conference_id: confId,
      area_id: areaId,
      local_church_name: '__Test Church',
      latitude: -26.2041,
      longitude: 28.0473,
      members: 42,
    },
  });
  assert.equal(created.status, 201);
  churchId = created.body.church_id;

  const got = await callHandler(churchesHandler, { query: { id: String(churchId) } });
  assert.equal(got.status, 200);
  assert.equal(got.body.members, 42);
  assert.equal(got.body.area_name, '__Test Area');
  assert.equal(got.body.conference_name, '__Test Conference');

  const badStatus = await callHandler(churchesHandler, {
    method: 'PUT',
    query: { id: String(churchId) },
    cookie: sessionCookie,
    body: { status: 'broken' },
  });
  assert.equal(badStatus.status, 400);

  const updated = await callHandler(churchesHandler, {
    method: 'PUT',
    query: { id: String(churchId) },
    cookie: sessionCookie,
    body: { members: 50, status: 'inactive' },
  });
  assert.equal(updated.status, 200);

  const gotAgain = await callHandler(churchesHandler, { query: { id: String(churchId) } });
  assert.equal(gotAgain.body.members, 50);
  assert.equal(gotAgain.body.status, 'inactive');
});

test('PostGIS radius search and distance sorting', { skip }, async () => {
  const near = await callHandler(churchesHandler, {
    query: { user_lat: '-26.2041', user_lng: '28.0473', radius: '10' },
  });
  assert.equal(near.status, 200);
  assert.ok(Array.isArray(near.body));
  const found = near.body.find((c) => c.church_id === churchId);
  assert.ok(found, 'the created church is inside the 10 km radius');
  assert.equal(found.distance_km, 0);

  for (let i = 1; i < near.body.length; i++) {
    assert.ok(near.body[i - 1].distance_km <= near.body[i].distance_km, 'results are sorted nearest first');
  }

  const single = await callHandler(churchesHandler, {
    query: { id: String(churchId), user_lat: '-26.2041', user_lng: '28.0473' },
  });
  assert.equal(single.body.distance_km, 0);
});

test('delete rules protect parents and clean up test rows', { skip }, async () => {
  const blockedConf = await callHandler(conferencesHandler, {
    method: 'DELETE', query: { id: String(confId) }, cookie: sessionCookie,
  });
  assert.equal(blockedConf.status, 409);

  const blockedArea = await callHandler(areasHandler, {
    method: 'DELETE', query: { id: String(areaId) }, cookie: sessionCookie,
  });
  assert.equal(blockedArea.status, 409);

  assert.equal((await callHandler(churchesHandler, {
    method: 'DELETE', query: { id: String(churchId) }, cookie: sessionCookie,
  })).status, 200);

  assert.equal((await callHandler(areasHandler, {
    method: 'DELETE', query: { id: String(areaId) }, cookie: sessionCookie,
  })).status, 200);

  assert.equal((await callHandler(conferencesHandler, {
    method: 'DELETE', query: { id: String(confId) }, cookie: sessionCookie,
  })).status, 200);

  assert.equal((await callHandler(churchesHandler, {
    method: 'DELETE', query: { id: String(churchId) }, cookie: sessionCookie,
  })).status, 404);
});

test('statistics and seeded data counts', { skip }, async () => {
  const overview = await callHandler(statisticsHandler, { query: { type: 'overview' } });
  assert.equal(overview.status, 200);
  assert.equal(overview.body.total_conferences, 5);
  assert.equal(overview.body.total_areas, 46);
  assert.equal(overview.body.total_churches, 179);
  assert.equal(overview.body.inactive_churches, 0);

  const byConference = await callHandler(statisticsHandler, { query: { type: 'by_conference' } });
  assert.equal(byConference.body.length, 5);
  assert.equal(byConference.body.reduce((sum, c) => sum + c.church_count, 0), 179);

  const tree = await callHandler(statisticsHandler, { query: { type: 'conference_tree' } });
  assert.equal(tree.body.length, 5);
  for (const conf of tree.body) {
    assert.ok(conf.areas.length > 0, `${conf.conference_name} has areas`);
    for (const area of conf.areas) {
      for (const church of area.churches) {
        assert.ok(church.local_church_name);
      }
    }
  }

  const orangia = await callHandler(churchesHandler, { query: { conference_id: '3' } });
  assert.equal(orangia.body.length, 26);

  const inactive = await callHandler(churchesHandler, { query: { status: 'inactive' } });
  assert.equal(inactive.body.length, 0);
});

test('logout ends the session', { skip }, async () => {
  const out = await callHandler(authHandler, {
    method: 'POST', query: { action: 'logout' }, cookie: sessionCookie, body: {},
  });
  assert.equal(out.status, 200);

  const me = await callHandler(authHandler, { cookie: sessionCookie });
  assert.equal(me.body.authenticated, false);

  const afterLogout = await callHandler(conferencesHandler, {
    method: 'POST', cookie: sessionCookie, body: { conference_name: '__Test After Logout' },
  });
  assert.equal(afterLogout.status, 401);
});
