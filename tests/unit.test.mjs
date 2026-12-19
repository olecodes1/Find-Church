import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { clean, toIntOrNull, toFloatOrNull, first } from '../api/_lib/http.js';
import { hashPassword, verifyPassword, validateNewPassword } from '../api/_lib/auth.js';
import { buildDataset } from '../scripts/data.mjs';
import { cookieFrom } from './helpers.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataset = buildDataset();

test('http helpers: clean trims and turns blanks into null', () => {
  assert.equal(clean('  hello  '), 'hello');
  assert.equal(clean('   '), null);
  assert.equal(clean(null), null);
  assert.equal(clean(undefined), null);
  assert.equal(clean(0), '0');
});

test('http helpers: number parsing rejects bad values', () => {
  assert.equal(toIntOrNull('42'), 42);
  assert.equal(toIntOrNull('abc'), null);
  assert.equal(toIntOrNull(''), null);
  assert.equal(toIntOrNull(null), null);
  assert.equal(toFloatOrNull('-26.2'), -26.2);
  assert.equal(toFloatOrNull('x'), null);
  assert.equal(first(['a', 'b']), 'a');
  assert.equal(first('a'), 'a');
  assert.equal(first(undefined), undefined);
});

test('password hashing verifies the right password and rejects the wrong one', () => {
  const stored = hashPassword('CorrectHorse1');
  assert.match(stored, /^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
  assert.equal(verifyPassword('CorrectHorse1', stored), true);
  assert.equal(verifyPassword('wrong-password', stored), false);
  assert.equal(verifyPassword('anything', 'not-a-hash'), false);
  assert.equal(verifyPassword('anything', ''), false);
  const second = hashPassword('CorrectHorse1');
  assert.notEqual(stored, second, 'each hash uses a new salt');
});

test('new password rules', () => {
  assert.ok(validateNewPassword('short', 'admin'));
  assert.ok(validateNewPassword('Admin123', 'admin123'));
  assert.ok(validateNewPassword('adminuser', 'adminuser'));
  assert.ok(validateNewPassword('adminuser', 'ADMINUSER'));
  assert.equal(validateNewPassword('LongEnough1', 'admin'), null);
});

test('cookie parser takes the name=value pair', () => {
  assert.equal(cookieFrom('admin_session=abc123; HttpOnly; Path=/; SameSite=Lax'), 'admin_session=abc123');
  assert.equal(cookieFrom(''), '');
});

test('seed dataset has 5 conferences, 46 areas and the 179 churches from the local list', () => {
  assert.equal(dataset.conferences.length, 5);
  assert.equal(dataset.provinces.length, 9);
  assert.equal(dataset.areas.length, 46);
  assert.equal(dataset.churches.length, 179);

  const perConference = {};
  for (const church of dataset.churches) {
    perConference[church.conference_id] = (perConference[church.conference_id] || 0) + 1;
  }
  assert.deepEqual(perConference, { 1: 14, 2: 32, 3: 26, 4: 59, 5: 48 });

  const areaCounts = {};
  for (const area of dataset.areas) {
    areaCounts[area.conference_id] = (areaCounts[area.conference_id] || 0) + 1;
  }
  assert.deepEqual(areaCounts, { 1: 4, 2: 10, 3: 8, 4: 13, 5: 11 });
  const orangiaAreas = dataset.areas
    .filter((a) => Number(a.conference_id) === 3)
    .map((a) => a.area_name)
    .sort();
  assert.deepEqual(orangiaAreas, ['1', '2', '3', '4', '5', '6', '8', '9']);

  const conferenceNames = dataset.conferences.map((c) => c.conference_name).sort();
  assert.deepEqual(conferenceNames, [
    'East Conference',
    'Mangena Maake Mokone Memorial Conference',
    'Natal Conference',
    'Orangia Conference',
    'West Conference',
  ]);
});

test('every seeded church has an area, location and member count', () => {
  const areaIds = new Set(dataset.areas.map((a) => Number(a.area_id)));
  const conferenceIds = new Set(dataset.conferences.map((c) => Number(c.conference_id)));
  const names = new Set();

  for (const church of dataset.churches) {
    assert.ok(church.local_church_name, 'name is set');
    assert.ok(conferenceIds.has(Number(church.conference_id)), `${church.local_church_name} has a valid conference`);
    assert.ok(areaIds.has(Number(church.area_id)), `${church.local_church_name} has a valid area`);
    assert.equal(typeof church.latitude, 'number');
    assert.equal(typeof church.longitude, 'number');
    assert.ok(church.latitude >= -35 && church.latitude <= -22, 'latitude is in South Africa');
    assert.ok(church.longitude >= 16 && church.longitude <= 33, 'longitude is in South Africa');
    assert.equal(typeof church.members, 'number');
    assert.ok(church.members >= 0);
    const key = `${church.conference_id}:${church.local_church_name.toLowerCase()}`;
    assert.ok(!names.has(key), `duplicate church name in one conference: ${church.local_church_name}`);
    names.add(key);
  }
  assert.equal(dataset.churches.reduce((sum, c) => sum + c.members, 0), 3698);
});

test('local church records file lists every seeded church', () => {
  const raw = readFileSync(resolve(root, 'database/local_church_records.txt'), 'utf8').toLowerCase();
  for (const church of dataset.churches) {
    assert.ok(raw.includes(church.local_church_name.toLowerCase()), `${church.local_church_name} exists in the list`);
  }
});
