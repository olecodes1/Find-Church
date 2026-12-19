import { query, dbErrorResponse } from './_lib/db.js';
import { json, error, handleOptions, toIntOrNull, first } from './_lib/http.js';

const AREA_SORT = `CASE WHEN a.area_name ~ '^[0-9]+$' THEN a.area_name::int END ASC NULLS LAST, a.area_name ASC`;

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

  if ((req.method || 'GET') !== 'GET') return error(res, 'Method not allowed', 405);

  const q = { ...(req.query || {}) };
  try {
    const url = new URL(req.url, 'http://localhost');
    for (const [k, v] of url.searchParams.entries()) if (q[k] === undefined) q[k] = v;
  } catch { /* ignore */ }

  const type = first(q.type) || 'overview';

  try {
    if (type === 'overview') {
      const { rows } = await query(`
        SELECT
          (SELECT COUNT(*) FROM conferences)::int AS total_conferences,
          (SELECT COUNT(*) FROM areas)::int AS total_areas,
          (SELECT COUNT(*) FROM churches)::int AS total_churches,
          (SELECT COUNT(*) FROM churches WHERE status = 'active')::int AS active_churches,
          (SELECT COUNT(*) FROM churches WHERE status <> 'active')::int AS inactive_churches
      `);
      return json(res, rows[0]);
    }

    if (type === 'by_conference') {
      const { rows } = await query(`
        SELECT
          conf.conference_id,
          conf.conference_name,
          conf.conference_president,
          conf.conference_director,
          COUNT(DISTINCT a.area_id)::int AS area_count,
          COUNT(DISTINCT ch.church_id)::int AS church_count,
          COUNT(DISTINCT CASE WHEN ch.status = 'active' THEN ch.church_id END)::int AS active_churches
        FROM conferences conf
        LEFT JOIN areas a ON conf.conference_id = a.conference_id
        LEFT JOIN churches ch ON a.area_id = ch.area_id
        GROUP BY conf.conference_id
        ORDER BY conf.conference_name ASC
      `);
      const provinces = await provincesByConference();
      return json(res, rows.map((c) => ({ ...c, provinces: provinces.get(c.conference_id) || [] })));
    }

    if (type === 'by_area') {
      const conferenceId = toIntOrNull(first(q.conference_id));
      const base = `
        SELECT
          a.area_id,
          a.area_name,
          a.area_president_name,
          a.area_director_name,
          conf.conference_id,
          conf.conference_name,
          COUNT(DISTINCT ch.church_id)::int AS church_count,
          COUNT(DISTINCT CASE WHEN ch.status = 'active' THEN ch.church_id END)::int AS active_churches
        FROM areas a
        JOIN conferences conf ON a.conference_id = conf.conference_id
        LEFT JOIN churches ch ON a.area_id = ch.area_id
      `;
      if (conferenceId !== null) {
        const { rows } = await query(
          `${base} WHERE a.conference_id = $1
           GROUP BY a.area_id, conf.conference_id
           ORDER BY ${AREA_SORT}`,
          [conferenceId]
        );
        return json(res, rows);
      }
      const { rows } = await query(
        `${base}
         GROUP BY a.area_id, conf.conference_id
         ORDER BY conf.conference_name ASC, ${AREA_SORT}`
      );
      return json(res, rows);
    }

    if (type === 'conference_tree') {
      const conferences = (await query('SELECT * FROM conferences ORDER BY conference_name ASC')).rows;
      const provinces = await provincesByConference();
      const areas = (await query(`
        SELECT a.* FROM areas a
        ORDER BY a.conference_id, ${AREA_SORT}
      `)).rows;
      const churches = (await query(`
        SELECT church_id, conference_id, area_id, local_church_name,
               local_church_president_name, local_church_director_name, status
        FROM churches
        ORDER BY local_church_name ASC
      `)).rows;

      const churchesByArea = new Map();
      for (const ch of churches) {
        if (!churchesByArea.has(ch.area_id)) churchesByArea.set(ch.area_id, []);
        churchesByArea.get(ch.area_id).push(ch);
      }

      const result = conferences.map((conf) => ({
        conference_id: conf.conference_id,
        conference_name: conf.conference_name,
        conference_president: conf.conference_president,
        conference_director: conf.conference_director,
        provinces: provinces.get(conf.conference_id) || [],
        areas: areas
          .filter((a) => a.conference_id === conf.conference_id)
          .map((area) => ({
            area_id: area.area_id,
            area_name: area.area_name,
            area_president_name: area.area_president_name,
            area_director_name: area.area_director_name,
            churches: churchesByArea.get(area.area_id) || [],
          })),
      }));
      return json(res, result);
    }

    return error(res, 'Invalid statistics type', 400);
  } catch (err) {
    return dbErrorResponse(err, res);
  }
}
