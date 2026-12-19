import { neon } from '@neondatabase/serverless';

/**
 * Returns a Neon query function. Uses DATABASE_URL (or POSTGRES_URL, which the
 * Vercel Neon integration also sets). Queries go over HTTPS, which suits
 * Vercel serverless functions.
 */
export function getSql() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not set. Add your Neon connection string to the environment.');
  }
  return neon(url);
}

export async function query(text, params = []) {
  const rows = await getSql().query(text, params);
  return { rows };
}

/** Map common Postgres error codes to clear messages. */
export function dbErrorResponse(error, res) {
  console.error('Database error:', error);
  if (error.code === '23503') {
    return res.status(409).json({ error: 'This item is still used by other records and cannot be changed or deleted.' });
  }
  if (error.code === '23505') {
    return res.status(409).json({ error: 'A record with these details already exists.' });
  }
  if (error.code === '23514') {
    return res.status(400).json({ error: 'One of the values is not allowed.' });
  }
  if (error.code === '42P01') {
    return res.status(500).json({ error: 'The database tables do not exist yet. Run `npm run seed` to create them and load the data.' });
  }
  return res.status(500).json({ error: error.message || 'Database error' });
}
