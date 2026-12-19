import { query, dbErrorResponse } from './_lib/db.js';
import { json, error, handleOptions, getInput, clean, toIntOrNull, first } from './_lib/http.js';
import { requireAdmin } from './_lib/auth.js';

const AREA_SORT = `CASE WHEN a.area_name ~ '^[0-9]+$' THEN a.area_name::int END ASC NULLS LAST, a.area_name ASC`;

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
        SELECT a.*, c.conference_name,
               COUNT(DISTINCT ch.church_id)::int AS church_count,
               COUNT(DISTINCT CASE WHEN ch.status = 'active' THEN ch.church_id END)::int AS active_churches
        FROM areas a
        LEFT JOIN conferences c ON a.conference_id = c.conference_id
        LEFT JOIN churches ch ON a.area_id = ch.area_id
      `;

      if (id !== null) {
        const { rows } = await query(`${baseSelect} WHERE a.area_id = $1 GROUP BY a.area_id, c.conference_name`, [id]);
        if (!rows.length) return error(res, 'Area not found', 404);
        return json(res, rows[0]);
      }

      const where = [];
      const params = [];
      const addParam = (value) => { params.push(value); return `$${params.length}`; };

      const conferenceId = toIntOrNull(first(q.conference_id));
      if (conferenceId !== null) where.push(`a.conference_id = ${addParam(conferenceId)}`);

      const search = clean(first(q.search) ?? first(q.q));
      if (search) {
        const p = addParam('%' + search + '%');
        where.push(`(a.area_name ILIKE ${p} OR a.area_president_name ILIKE ${p} OR a.area_director_name ILIKE ${p} OR c.conference_name ILIKE ${p})`);
      }

      const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
      const { rows } = await query(
        `${baseSelect}
         ${whereSql}
         GROUP BY a.area_id, c.conference_name
         ORDER BY c.conference_name ASC NULLS LAST, ${AREA_SORT}`,
        params
      );
      return json(res, rows);
    }

    if (method === 'POST') {
      const data = getInput(req);
      if (!clean(data.conference_id)) return error(res, "Field 'conference_id' is required");
      if (!clean(data.area_name)) return error(res, "Field 'area_name' is required");

      const confId = toIntOrNull(data.conference_id);
      const conf = await query('SELECT conference_id FROM conferences WHERE conference_id = $1', [confId]);
      if (!conf.rows.length) return error(res, 'Specified conference does not exist', 404);

      const { rows } = await query(
        `INSERT INTO areas (district_id, conference_id, area_name, area_president_name, area_director_name)
         VALUES ($1, $2, $3, $4, $5) RETURNING area_id`,
        [
          toIntOrNull(data.district_id) ?? 19,
          confId,
          clean(data.area_name),
          clean(data.area_president_name),
          clean(data.area_director_name),
        ]
      );
      return json(res, { area_id: rows[0].area_id, message: 'Area created successfully' }, 201);
    }

    if (method === 'PUT') {
      const data = getInput(req);
      const id = toIntOrNull(first(q.id) ?? data.area_id);
      if (id === null) return error(res, 'Area ID is required');

      const existingRes = await query('SELECT * FROM areas WHERE area_id = $1', [id]);
      const existing = existingRes.rows[0];
      if (!existing) return error(res, 'Area not found', 404);

      const has = (key) => Object.prototype.hasOwnProperty.call(data, key);
      const confId = clean(data.conference_id) ? toIntOrNull(data.conference_id) : existing.conference_id;
      if (confId === null) return error(res, 'Specified conference does not exist', 404);
      const conf = await query('SELECT conference_id FROM conferences WHERE conference_id = $1', [confId]);
      if (!conf.rows.length) return error(res, 'Specified conference does not exist', 404);
      const areaName = clean(data.area_name) || existing.area_name;
      const president = has('area_president_name') ? clean(data.area_president_name) : existing.area_president_name;
      const director = has('area_director_name') ? clean(data.area_director_name) : existing.area_director_name;

      await query(
        `UPDATE areas SET conference_id = $1, area_name = $2, area_president_name = $3, area_director_name = $4 WHERE area_id = $5`,
        [confId, areaName, president, director, id]
      );
      return json(res, { message: 'Area updated successfully' });
    }

    if (method === 'DELETE') {
      const id = toIntOrNull(first(q.id));
      if (id === null) return error(res, 'Area ID is required');
      const check = await query('SELECT area_id FROM areas WHERE area_id = $1', [id]);
      if (!check.rows.length) return error(res, 'Area not found', 404);
      const churches = await query('SELECT COUNT(*)::int AS n FROM churches WHERE area_id = $1', [id]);
      if (churches.rows[0].n > 0) {
        return error(res, 'This area still has churches. Move or delete them first.', 409);
      }
      await query('DELETE FROM areas WHERE area_id = $1', [id]);
      return json(res, { message: 'Area deleted successfully' });
    }

    return error(res, 'Method not allowed', 405);
  } catch (err) {
    return dbErrorResponse(err, res);
  }
}
