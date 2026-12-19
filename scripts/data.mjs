/**
 * Builds the seed dataset from the original MySQL dump
 * (database/full_setup.sql) and applies the same deterministic
 * location enrichment the old PHP location script did.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

const REGION_COORDS = {
  // Gauteng
  soweto: { lat: -26.2485, lng: 27.854, city: 'Soweto', prov: 'Gauteng' },
  johannesburg: { lat: -26.2041, lng: 28.0473, city: 'Johannesburg', prov: 'Gauteng' },
  pretoria: { lat: -25.7479, lng: 28.2293, city: 'Pretoria', prov: 'Gauteng' },
  tembisa: { lat: -25.9967, lng: 28.2294, city: 'Tembisa', prov: 'Gauteng' },
  benoni: { lat: -26.1885, lng: 28.3208, city: 'Benoni', prov: 'Gauteng' },
  vosloorus: { lat: -26.3667, lng: 28.1833, city: 'Vosloorus', prov: 'Gauteng' },
  krugersdorp: { lat: -26.0861, lng: 27.7752, city: 'Mogale City', prov: 'Gauteng' },
  diepsloot: { lat: -25.9333, lng: 28.0167, city: 'Diepsloot', prov: 'Gauteng' },
  duduza: { lat: -26.3475, lng: 28.418, city: 'Duduza', prov: 'Gauteng' },
  tsakane: { lat: -26.3533, lng: 28.3733, city: 'Tsakane', prov: 'Gauteng' },
  alexandra: { lat: -26.1042, lng: 28.095, city: 'Alexandra', prov: 'Gauteng' },
  vereeniging: { lat: -26.6736, lng: 27.9319, city: 'Vereeniging', prov: 'Gauteng' },
  nellmapius: { lat: -25.7333, lng: 28.35, city: 'Pretoria East', prov: 'Gauteng' },
  // Limpopo
  polokwane: { lat: -23.9045, lng: 29.4689, city: 'Polokwane', prov: 'Limpopo' },
  seshego: { lat: -23.85, lng: 29.4, city: 'Seshego', prov: 'Limpopo' },
  thohoyandou: { lat: -22.95, lng: 30.4833, city: 'Thohoyandou', prov: 'Limpopo' },
  makhado: { lat: -23.0441, lng: 29.9078, city: 'Makhado', prov: 'Limpopo' },
  thabazimbi: { lat: -24.5917, lng: 27.4117, city: 'Thabazimbi', prov: 'Limpopo' },
  solomondale: { lat: -23.7833, lng: 29.7167, city: 'Solomondale', prov: 'Limpopo' },
  aganang: { lat: -23.6833, lng: 29.05, city: 'Aganang', prov: 'Limpopo' },
  // North West
  mahikeng: { lat: -25.856, lng: 25.6403, city: 'Mahikeng', prov: 'North West' },
  rustenburg: { lat: -25.6672, lng: 27.2424, city: 'Rustenburg', prov: 'North West' },
  potchefstroom: { lat: -26.7145, lng: 27.097, city: 'Potchefstroom', prov: 'North West' },
  klerksdorp: { lat: -26.8667, lng: 26.6667, city: 'Klerksdorp', prov: 'North West' },
  mogwase: { lat: -25.2667, lng: 27.2333, city: 'Mogwase', prov: 'North West' },
  // Free State
  bloemfontein: { lat: -29.0852, lng: 26.1596, city: 'Bloemfontein', prov: 'Free State' },
  welkom: { lat: -27.9767, lng: 26.7317, city: 'Welkom', prov: 'Free State' },
  bothaville: { lat: -27.3833, lng: 26.6167, city: 'Bothaville', prov: 'Free State' },
  bultfontein: { lat: -28.2833, lng: 26.15, city: 'Bultfontein', prov: 'Free State' },
  frankfort: { lat: -27.2667, lng: 28.4833, city: 'Frankfort', prov: 'Free State' },
  deneysville: { lat: -26.8833, lng: 28.1, city: 'Deneysville', prov: 'Free State' },
  viljoenskroon: { lat: -27.2, lng: 26.95, city: 'Viljoenskroon', prov: 'Free State' },
  harrismith: { lat: -28.2728, lng: 29.1294, city: 'Harrismith', prov: 'Free State' },
  bethlehem: { lat: -28.2308, lng: 28.3075, city: 'Bethlehem', prov: 'Free State' },
  hoopstad: { lat: -27.8333, lng: 25.9167, city: 'Hoopstad', prov: 'Free State' },
  lindley: { lat: -27.8833, lng: 27.9167, city: 'Lindley', prov: 'Free State' },
  vredefort: { lat: -27.0, lng: 27.3667, city: 'Vredefort', prov: 'Free State' },
  parys: { lat: -26.9, lng: 27.45, city: 'Parys', prov: 'Free State' },
  sasolburg: { lat: -26.8167, lng: 27.8167, city: 'Sasolburg', prov: 'Free State' },
  reitz: { lat: -27.8, lng: 28.4333, city: 'Reitz', prov: 'Free State' },
  heilbron: { lat: -27.2833, lng: 27.9667, city: 'Heilbron', prov: 'Free State' },
  wesselsbron: { lat: -27.85, lng: 26.3667, city: 'Wesselsbron', prov: 'Free State' },
  // KwaZulu-Natal
  durban: { lat: -29.8587, lng: 31.0218, city: 'Durban', prov: 'KwaZulu-Natal' },
  pmb: { lat: -29.6006, lng: 30.3794, city: 'Pietermaritzburg', prov: 'KwaZulu-Natal' },
  umlazi: { lat: -29.9667, lng: 30.8833, city: 'Umlazi', prov: 'KwaZulu-Natal' },
  kwamashu: { lat: -29.75, lng: 30.9833, city: 'KwaMashu', prov: 'KwaZulu-Natal' },
  newcastle: { lat: -27.7578, lng: 29.9318, city: 'Newcastle', prov: 'KwaZulu-Natal' },
  // Mpumalanga
  mbombela: { lat: -25.4753, lng: 30.9694, city: 'Mbombela', prov: 'Mpumalanga' },
  kabokweni: { lat: -25.3333, lng: 31.1333, city: 'Kabokweni', prov: 'Mpumalanga' },
  emalahleni: { lat: -25.8728, lng: 29.2242, city: 'eMalahleni', prov: 'Mpumalanga' },
  kwamhlanga: { lat: -25.4333, lng: 28.7167, city: 'KwaMhlanga', prov: 'Mpumalanga' },
};

const CONFERENCE_FALLBACK = {
  1: ['durban', 'pmb', 'umlazi', 'kwamashu', 'newcastle'],
  2: ['soweto', 'krugersdorp', 'mahikeng', 'rustenburg', 'potchefstroom', 'klerksdorp'],
  3: ['bloemfontein', 'welkom', 'bothaville', 'bultfontein', 'frankfort', 'bethlehem', 'sasolburg'],
  4: ['polokwane', 'seshego', 'thohoyandou', 'makhado', 'thabazimbi', 'solomondale', 'aganang', 'nellmapius', 'mogwase'],
  5: ['johannesburg', 'tembisa', 'benoni', 'vosloorus', 'diepsloot', 'duduza', 'tsakane', 'alexandra', 'mbombela', 'kabokweni', 'emalahleni'],
};

const STREETS = ['Church St', 'Main Rd', 'Hospital Rd', 'Section B', 'Section C', 'Extension 4', 'Market St', 'Mandela Ave', 'Oliver Tambo St', 'Allen St', 'Mokone Rd', 'Bethel St'];
const PASTORS = ['Rev. T. Mokoena', 'Rev. P. Radebe', 'Rev. S. Ndlovu', 'Rev. K. Nkosi', 'Rev. M. Dlamini', 'Rev. E. Baloyi', 'Rev. A. Setshedi', 'Rev. L. Khoza', 'Rev. N. Buthelezi', 'Rev. J. Khumalo', 'Rev. F. Diale'];
const PHONE_PREFIXES = ['011', '012', '015', '018', '051', '031', '033', '013'];

/** Parse one VALUES tuple starting at `start` (just after '('). */
function parseTuple(text, start) {
  const values = [];
  let i = start;
  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i++;
    if (text[i] === ')') return { values, end: i + 1 };
    if (text[i] === "'") {
      i++;
      let s = '';
      while (i < text.length) {
        if (text[i] === '\\') { s += text[i + 1]; i += 2; continue; }
        if (text[i] === "'") {
          if (text[i + 1] === "'") { s += "'"; i += 2; continue; }
          i++;
          break;
        }
        s += text[i++];
      }
      values.push(s);
    } else {
      let token = '';
      while (i < text.length && text[i] !== ',' && text[i] !== ')') token += text[i++];
      token = token.trim();
      values.push(token.toUpperCase() === 'NULL' ? null : /^-?\d+(\.\d+)?$/.test(token) ? Number(token) : token);
    }
    while (i < text.length && /\s/.test(text[i])) i++;
    if (text[i] === ',') i++;
  }
  throw new Error('Unterminated tuple');
}

/** Extract rows for `INSERT INTO `table` (cols) VALUES (...),(...);` */
function parseTable(sql, table) {
  const rows = [];
  let columns = null;
  const re = new RegExp('INSERT INTO `?' + table + '`?\\s*\\(([^)]*)\\)\\s*VALUES', 'g');
  let m;
  while ((m = re.exec(sql))) {
    columns = m[1].split(',').map((c) => c.trim().replace(/`/g, ''));
    let i = re.lastIndex;
    for (;;) {
      while (i < sql.length && /[\s,]/.test(sql[i])) i++;
      if (sql[i] !== '(') break;
      const { values, end } = parseTuple(sql, i + 1);
      const row = {};
      columns.forEach((col, idx) => { row[col] = values[idx] ?? null; });
      rows.push(row);
      i = end;
      while (i < sql.length && /\s/.test(sql[i])) i++;
      if (sql[i] === ',') { i++; continue; }
      if (sql[i] === ';') { i++; break; }
      break;
    }
    re.lastIndex = i;
  }
  return rows;
}

function enrichChurch(c) {
  const id = Number(c.church_id);
  const areaId = Number(c.area_id ?? 0);
  const confId = Number(c.conference_id);
  const nameLower = String(c.local_church_name).toLowerCase();

  let matched = null;
  for (const [key, data] of Object.entries(REGION_COORDS)) {
    if (nameLower.includes(key)) { matched = data; break; }
  }
  if (!matched) {
    const keys = CONFERENCE_FALLBACK[confId] || ['johannesburg'];
    matched = REGION_COORDS[keys[(id + areaId) % keys.length]];
  }

  const jitterLat = ((id * 17) % 30 - 15) * 0.0015;
  const jitterLng = ((id * 23) % 30 - 15) * 0.0015;
  const latitude = Math.round((matched.lat + jitterLat) * 1e6) / 1e6;
  const longitude = Math.round((matched.lng + jitterLng) * 1e6) / 1e6;
  const city = matched.city;
  const province = matched.prov;
  const streetNum = ((id * 7) % 90) + 1;
  const street = STREETS[id % STREETS.length];
  const address = `${streetNum} ${street}, ${city}, ${province}`;
  const pastor = PASTORS[id % PASTORS.length];
  const phone = `${PHONE_PREFIXES[id % PHONE_PREFIXES.length]} ${String(((id * 43) % 900) + 100).padStart(3, '0')} ${String(((id * 79) % 9000) + 1000).padStart(4, '0')}`;
  const slug = nameLower.replace(/[^a-z0-9]/g, '').slice(0, 12);
  const email = `${slug}@ame19.org`;

  return {
    ...c,
    address,
    city,
    province,
    latitude,
    longitude,
    pastor_name: c.pastor_name ?? pastor,
    contact_phone: c.contact_phone ?? phone,
    contact_email: c.contact_email ?? email,
  };
}

const LOCAL_RECORDS_FILE = 'database/local_church_records.txt';
const LOCAL_CONFERENCE_HEADS = {
  'Orangia Conference': 'Orangia Conference',
  'East Conference': 'East Conference',
  'Natal Conference': 'Natal Conference',
  'West Conference': 'West Conference',
  'Mokone': 'Mangena Maake Mokone Memorial Conference',
};

function parseLocalRecords() {
  let txt;
  try {
    txt = readFileSync(resolve(root, LOCAL_RECORDS_FILE), 'utf8');
  } catch {
    return null;
  }
  const recs = {};
  let current = null;
  for (const line of txt.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (LOCAL_CONFERENCE_HEADS[trimmed]) {
      current = LOCAL_CONFERENCE_HEADS[trimmed];
      recs[current] = [];
      continue;
    }
    if (!current || !trimmed) continue;
    const cells = line.split('\t').map((c) => c.trim());
    for (let i = 0; i < cells.length; i++) {
      if (!cells[i] || /^\d+$/.test(cells[i]) || /^[^A-Za-z0-9]+$/.test(cells[i])) continue;
      const name = cells[i].replace(/\uFFFD/g, '').trim();
      const next = cells[i + 1];
      if (name && next !== undefined && /^\d+$/.test(next.trim())) {
        recs[current].push({ name, members: Number(next.trim()) });
        i++;
      }
    }
  }
  return recs;
}

const normName = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '');

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return prev[n];
}

/**
 * Merge the local church records list (the current truth) into the parsed
 * dump rows. Names, member counts and the set of churches come from the list.
 * Areas and location details are kept from the best matching old row.
 */
function mergeLocalRecords(conferences, churches) {
  const local = parseLocalRecords();
  if (!local) return churches;

  const confByName = new Map(conferences.map((c) => [c.conference_name, c]));
  const merged = [];
  let nextId = 1;

  for (const [confName, records] of Object.entries(local)) {
    const conf = confByName.get(confName);
    if (!conf) continue;
    const confId = Number(conf.conference_id);
    const pool = churches.filter((c) => Number(c.conference_id) === confId);
    const used = new Set();
    const seen = new Set();

    for (const rec of records) {
      const key = normName(rec.name);
      // Drop exact repeats from the sheet (same name and count), e.g. Mount Zion.
      const uniqueKey = `${key}:${rec.members}`;
      if (seen.has(uniqueKey)) continue;
      seen.add(uniqueKey);
      let match = pool.find((c) => !used.has(c) && normName(c.local_church_name) === key);
      let bestScore = match ? 0 : Infinity;
      if (!match) {
        for (const c of pool) {
          const score = levenshtein(key, normName(c.local_church_name));
          if (score < bestScore) { bestScore = score; match = c; }
        }
        // Only reuse an old row's area when the names are close enough.
        if (bestScore > 6) match = null;
      }
      if (match) {
        used.add(match);
        merged.push({ ...match, local_church_name: rec.name, members: rec.members });
      } else {
        const near = pool.find((c) => !used.has(c)) || pool[0];
        const base = near
          ? { ...near, local_church_name: rec.name }
          : buildEmptyChurch(confId, rec.name);
        if (base.area_id == null && pool[0]) base.area_id = pool[0].area_id;
        merged.push(enrichChurch({ ...base, members: rec.members }));
      }
    }
  }

  return merged.map((c) => ({ ...c, church_id: nextId++ }));
}

function buildEmptyChurch(confId, name) {
  return {
    church_id: 0,
    district_id: 19,
    conference_id: confId,
    area_id: null,
    local_church_name: name,
    local_church_president_name: null,
    local_church_director_name: null,
    status: 'active',
    created_at: new Date().toISOString(),
  };
}

export function buildDataset() {
  const sql = readFileSync(resolve(root, 'database/full_setup.sql'), 'utf8');
  const conferences = parseTable(sql, 'conferences');
  const provinces = parseTable(sql, 'conference_provinces');
  const areas = parseTable(sql, 'areas');
  const churches = mergeLocalRecords(conferences, parseTable(sql, 'churches').map(enrichChurch));
  return { conferences, provinces, areas, churches };
}
