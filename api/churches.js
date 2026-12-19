import { query, dbErrorResponse } from './_lib/db.js';
import { json, error, handleOptions, getInput, clean, toIntOrNull, toFloatOrNull, first } from './_lib/http.js';
import { requireAdmin } from './_lib/auth.js';

const CHURCH_COLUMNS = `
  c.church_id, c.district_id, c.conference_id, c.area_id, c.local_church_name,
  c.local_church_president_name, c.local_church_director_name,
  c.address, c.city, c.province, c.latitude, c.longitude,
  c.pastor_name, c.contact_phone, c.contact_email, c.members, c.status, c.created_at
`;

const JOINS = `
  FROM churches c
  LEFT JOIN areas a ON c.area_id = a.area_id
  LEFT JOIN conferences conf ON c.conference_id = conf.conference_id
`;

const AREA_SORT = `CASE WHEN a.area_name ~ '^[0-9]+$' THEN a.area_name::int END ASC NULLS LAST, a.area_name ASC`;

function latLngFromQuery(q) {
  const lat = toFloatOrNull(first(q.user_lat) ?? first(q.lat));
  const lng = toFloatOrNull(first(q.user_lng) ?? first(q.lng));
  return lat !== null && lng !== null ? { lat, lng } : null;
}

export default async function handler(req, res) {
  if (handleOptions(req, res)) return;

  const method = req.method || 'GET';
  const q = { ...(req.query || {}) };
  // Support query params when req.query is not populated (some runtimes)
  try {
    const url = new URL(req.url, 'http://localhost');
    for (const [k, v] of url.searchParams.entries()) if (q[k] === undefined) q[k] = v;
  } catch { /* ignore */ }

  try {
    if (method !== 'GET' && !(await requireAdmin(req, res))) return;

    if (method === 'GET') {
      const id = toIntOrNull(first(q.id));

      if (id !== null) {
        const { rows } = await query(
          `SELECT ${CHURCH_COLUMNS},
                  a.area_name, a.area_president_name, a.area_director_name,
                  conf.conference_name, conf.conference_president, conf.conference_director
           ${JOINS}
           WHERE c.church_id = $1`,
          [id]
        );
        const church = rows[0];
        if (!church) return error(res, 'Church not found', 404);

        const loc = latLngFromQuery(q);
        if (loc && church.latitude !== null && church.longitude !== null) {
          const { rows: d } = await query(
            `SELECT ROUND((ST_Distance(c.location, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) / 1000.0)::numeric, 1)::float8 AS distance_km
             FROM churches c WHERE c.church_id = $3`,
            [loc.lng, loc.lat, id]
          );
          church.distance_km = d[0]?.distance_km ?? null;
        }
        return json(res, church);
      }

      const where = [];
      const params = [];
      const addParam = (value) => { params.push(value); return `$${params.length}`; };

      const conferenceId = toIntOrNull(first(q.conference_id));
      if (conferenceId !== null) where.push(`c.conference_id = ${addParam(conferenceId)}`);

      const areaId = toIntOrNull(first(q.area_id));
      if (areaId !== null) where.push(`c.area_id = ${addParam(areaId)}`);

      const status = clean(first(q.status));
      if (status) where.push(`c.status = ${addParam(status)}`);

      const city = clean(first(q.city));
      if (city) where.push(`c.city ILIKE ${addParam('%' + city + '%')}`);

      const province = clean(first(q.province));
      if (province) where.push(`c.province ILIKE ${addParam('%' + province + '%')}`);

      const search = clean(first(q.search) ?? first(q.q));
      if (search) {
        const p = addParam('%' + search + '%');
        where.push(`(
          c.local_church_name ILIKE ${p} OR
          c.local_church_president_name ILIKE ${p} OR
          c.local_church_director_name ILIKE ${p} OR
          c.pastor_name ILIKE ${p} OR
          c.city ILIKE ${p} OR
          c.address ILIKE ${p} OR
          a.area_name ILIKE ${p} OR
          conf.conference_name ILIKE ${p}
        )`);
      }

      const loc = latLngFromQuery(q);
      const radius = toFloatOrNull(first(q.radius));

      let distanceSelect = '';
      let orderBy = `conf.conference_name ASC NULLS LAST, ${AREA_SORT}, c.local_church_name ASC`;

      if (loc) {
        const lngP = addParam(loc.lng);
        const latP = addParam(loc.lat);
        const point = `ST_SetSRID(ST_MakePoint(${lngP}, ${latP}), 4326)::geography`;
        distanceSelect = `,
          CASE WHEN c.location IS NOT NULL
               THEN ROUND((ST_Distance(c.location, ${point}) / 1000.0)::numeric, 1)::float8
               ELSE NULL END AS distance_km`;
        if (radius !== null) {
          where.push(`c.location IS NOT NULL AND ST_DWithin(c.location, ${point}, ${addParam(radius)} * 1000)`);
        }
        orderBy = `distance_km ASC NULLS LAST, conf.conference_name ASC NULLS LAST, ${AREA_SORT}, c.local_church_name ASC`;
      }

      const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
      const { rows } = await query(
        `SELECT ${CHURCH_COLUMNS},
                a.area_name, a.area_president_name, a.area_director_name,
                conf.conference_name, conf.conference_president, conf.conference_director
                ${distanceSelect}
         ${JOINS}
         ${whereSql}
         ORDER BY ${orderBy}`,
        params
      );
      return json(res, rows);
    }

    if (method === 'POST') {
      const data = getInput(req);
      const required = ['conference_id', 'area_id', 'local_church_name'];
      for (const field of required) {
        if (!clean(data[field])) return error(res, `Field '${field}' is required`);
      }

      const confId = toIntOrNull(data.conference_id);
      const areaId = toIntOrNull(data.area_id);

      const conf = await query('SELECT conference_id FROM conferences WHERE conference_id = $1', [confId]);
      if (!conf.rows.length) return error(res, 'Conference does not exist', 404);
      const area = await query('SELECT area_id, conference_id FROM areas WHERE area_id = $1', [areaId]);
      if (!area.rows.length) return error(res, 'Area does not exist', 404);
      if (area.rows[0].conference_id !== confId) {
        return error(res, 'The selected area does not belong to the selected conference.');
      }
      const newStatus = clean(data.status) || 'active';
      if (!['active', 'inactive'].includes(newStatus)) {
        return error(res, "Status must be 'active' or 'inactive'.");
      }

      const { rows } = await query(
        `INSERT INTO churches (
          district_id, conference_id, area_id, local_church_name,
          local_church_president_name, local_church_director_name,
          address, city, province, latitude, longitude,
          pastor_name, contact_phone, contact_email, members, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        RETURNING church_id`,
        [
          toIntOrNull(data.district_id) ?? 19,
          confId,
          areaId,
          clean(data.local_church_name),
          clean(data.local_church_president_name),
          clean(data.local_church_director_name),
          clean(data.address),
          clean(data.city),
          clean(data.province),
          toFloatOrNull(data.latitude),
          toFloatOrNull(data.longitude),
          clean(data.pastor_name),
          clean(data.contact_phone),
          clean(data.contact_email),
          toIntOrNull(data.members),
          newStatus,
        ]
      );
      return json(res, { church_id: rows[0].church_id, message: 'Church created successfully' }, 201);
    }

    if (method === 'PUT') {
      const data = getInput(req);
      const id = toIntOrNull(first(q.id) ?? data.church_id);
      if (id === null) return error(res, 'Church ID is required');

      const existingRes = await query('SELECT * FROM churches WHERE church_id = $1', [id]);
      const existing = existingRes.rows[0];
      if (!existing) return error(res, 'Church not found', 404);

      const has = (key) => Object.prototype.hasOwnProperty.call(data, key);
      const confId = clean(data.conference_id) ? toIntOrNull(data.conference_id) : existing.conference_id;
      const areaId = clean(data.area_id) ? toIntOrNull(data.area_id) : existing.area_id;
      const name = clean(data.local_church_name) || existing.local_church_name;
      const president = has('local_church_president_name') ? clean(data.local_church_president_name) : existing.local_church_president_name;
      const director = has('local_church_director_name') ? clean(data.local_church_director_name) : existing.local_church_director_name;
      const address = has('address') ? clean(data.address) : existing.address;
      const city = has('city') ? clean(data.city) : existing.city;
      const province = has('province') ? clean(data.province) : existing.province;
      const lat = has('latitude') ? toFloatOrNull(data.latitude) : existing.latitude;
      const lng = has('longitude') ? toFloatOrNull(data.longitude) : existing.longitude;
      const pastor = has('pastor_name') ? clean(data.pastor_name) : existing.pastor_name;
      const phone = has('contact_phone') ? clean(data.contact_phone) : existing.contact_phone;
      const email = has('contact_email') ? clean(data.contact_email) : existing.contact_email;
      const status = clean(data.status) || existing.status;
      const members = has('members') ? toIntOrNull(data.members) : existing.members;

      if (status !== 'active' && status !== 'inactive') {
        return error(res, "Status must be 'active' or 'inactive'.");
      }
      const conf = await query('SELECT conference_id FROM conferences WHERE conference_id = $1', [confId]);
      if (!conf.rows.length) return error(res, 'Conference does not exist', 404);
      const area = await query('SELECT area_id, conference_id FROM areas WHERE area_id = $1', [areaId]);
      if (!area.rows.length) return error(res, 'Area does not exist', 404);
      if (area.rows[0].conference_id !== confId) {
        return error(res, 'The selected area does not belong to the selected conference.');
      }

      await query(
        `UPDATE churches
         SET conference_id = $1, area_id = $2, local_church_name = $3,
             local_church_president_name = $4, local_church_director_name = $5,
             address = $6, city = $7, province = $8, latitude = $9, longitude = $10,
             pastor_name = $11, contact_phone = $12, contact_email = $13, members = $14, status = $15
         WHERE church_id = $16`,
        [confId, areaId, name, president, director, address, city, province, lat, lng, pastor, phone, email, members, status, id]
      );
      return json(res, { message: 'Church updated successfully' });
    }

    if (method === 'DELETE') {
      const id = toIntOrNull(first(q.id));
      if (id === null) return error(res, 'Church ID is required');
      const check = await query('SELECT church_id FROM churches WHERE church_id = $1', [id]);
      if (!check.rows.length) return error(res, 'Church not found', 404);
      await query('DELETE FROM churches WHERE church_id = $1', [id]);
      return json(res, { message: 'Church deleted successfully' });
    }

    return error(res, 'Method not allowed', 405);
  } catch (err) {
    return dbErrorResponse(err, res);
  }
}
