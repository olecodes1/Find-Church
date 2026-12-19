import { query, dbErrorResponse } from './_lib/db.js';
import { json, error, handleOptions, getInput, clean, toIntOrNull, first } from './_lib/http.js';
import { requireAdmin } from './_lib/auth.js';

async function provincesByConference() {
  const { rows } = await query('SELECT conference_id, province FROM conference_provinces ORDER BY province ASC');
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.conference_id)) map.set(row.conference_id, []);
    map.get(row.conference_id).push(row.province);
  }
  return map;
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
    if (method !== 'GET' && !(await requireAdmin(req, res))) return;

    if (method === 'GET') {
      const id = toIntOrNull(first(q.id));
      const baseSelect = `
        SELECT conf.*,
               COUNT(DISTINCT a.area_id)::int AS area_count,
               COUNT(DISTINCT ch.church_id)::int AS church_count
        FROM conferences conf
        LEFT JOIN areas a ON conf.conference_id = a.conference_id
        LEFT JOIN churches ch ON a.area_id = ch.area_id
      `;

      if (id !== null) {
        const { rows } = await query(`${baseSelect} WHERE conf.conference_id = $1 GROUP BY conf.conference_id`, [id]);
        if (!rows.length) return error(res, 'Conference not found', 404);
        const provinces = await provincesByConference();
        return json(res, { ...rows[0], provinces: provinces.get(rows[0].conference_id) || [] });
      }

      const { rows } = await query(`${baseSelect} GROUP BY conf.conference_id ORDER BY conf.conference_name ASC`);
      const provinces = await provincesByConference();
      return json(res, rows.map((c) => ({ ...c, provinces: provinces.get(c.conference_id) || [] })));
    }

    if (method === 'POST') {
      const data = getInput(req);
      if (!clean(data.conference_name)) return error(res, "Field 'conference_name' is required");

      const inserted = await query(
        `INSERT INTO conferences (conference_name, conference_president, conference_director)
         VALUES ($1, $2, $3) RETURNING conference_id`,
        [clean(data.conference_name), clean(data.conference_president), clean(data.conference_director)]
      );
      const newId = inserted.rows[0].conference_id;

      if (Array.isArray(data.provinces)) {
        for (const prov of data.provinces) {
          const p = clean(prov);
          if (p) await query('INSERT INTO conference_provinces (conference_id, province) VALUES ($1, $2) ON CONFLICT DO NOTHING', [newId, p]);
        }
      }
      return json(res, { conference_id: newId, message: 'Conference created successfully' }, 201);
    }

    if (method === 'PUT') {
      const data = getInput(req);
      const id = toIntOrNull(first(q.id) ?? data.conference_id);
      if (id === null) return error(res, 'Conference ID is required');

      const existingRes = await query('SELECT * FROM conferences WHERE conference_id = $1', [id]);
      const existing = existingRes.rows[0];
      if (!existing) return error(res, 'Conference not found', 404);

      const has = (key) => Object.prototype.hasOwnProperty.call(data, key);
      const name = clean(data.conference_name) || existing.conference_name;
      const president = has('conference_president') ? clean(data.conference_president) : existing.conference_president;
      const director = has('conference_director') ? clean(data.conference_director) : existing.conference_director;

      await query(
        'UPDATE conferences SET conference_name = $1, conference_president = $2, conference_director = $3 WHERE conference_id = $4',
        [name, president, director, id]
      );

      if (Array.isArray(data.provinces)) {
        await query('DELETE FROM conference_provinces WHERE conference_id = $1', [id]);
        for (const prov of data.provinces) {
          const p = clean(prov);
          if (p) await query('INSERT INTO conference_provinces (conference_id, province) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, p]);
        }
      }
      return json(res, { message: 'Conference updated successfully' });
    }

    if (method === 'DELETE') {
      const id = toIntOrNull(first(q.id));
      if (id === null) return error(res, 'Conference ID is required');
      const check = await query('SELECT conference_id FROM conferences WHERE conference_id = $1', [id]);
      if (!check.rows.length) return error(res, 'Conference not found', 404);

      const areas = await query('SELECT COUNT(*)::int AS n FROM areas WHERE conference_id = $1', [id]);
      if (areas.rows[0].n > 0) {
        return error(res, 'This conference still has areas. Move or delete them first.', 409);
      }
      await query('DELETE FROM conference_provinces WHERE conference_id = $1', [id]);
      await query('DELETE FROM conferences WHERE conference_id = $1', [id]);
      return json(res, { message: 'Conference deleted successfully' });
    }

    return error(res, 'Method not allowed', 405);
  } catch (err) {
    return dbErrorResponse(err, res);
  }
}
