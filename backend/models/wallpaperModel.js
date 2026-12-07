const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

let sql;
let schemaReady;

function database() {
  if (!process.env.DATABASE_URL) {
    const error = new Error('DATABASE_URL is not configured');
    error.statusCode = 503;
    throw error;
  }
  if (!sql) sql = neon(process.env.DATABASE_URL);
  return sql;
}

async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const query = database();
      await query`CREATE TABLE IF NOT EXISTS wallpapers (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('image', 'video')),
        url TEXT NOT NULL UNIQUE,
        download_url TEXT NOT NULL,
        pathname TEXT NOT NULL UNIQUE,
        size BIGINT NOT NULL,
        created_at BIGINT NOT NULL
      )`;
      await query`ALTER TABLE wallpapers ADD COLUMN IF NOT EXISTS download_url TEXT`;
      await query`CREATE TABLE IF NOT EXISTS wallpaper_upload_limits (
        ip_hash TEXT NOT NULL,
        upload_day DATE NOT NULL DEFAULT CURRENT_DATE,
        uploads INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (ip_hash, upload_day)
      )`;
    })().catch((error) => {
      schemaReady = null;
      throw error;
    });
  }
  await schemaReady;
}

function mapRow(row) {
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    url: row.url,
    downloadUrl: row.download_url || row.url,
    pathname: row.pathname,
    size: Number(row.size),
    createdAt: Number(row.created_at)
  };
}

module.exports = {
  async getAll(type) {
    await ensureSchema();
    const query = database();
    const rows = type && type !== 'all'
      ? await query`SELECT * FROM wallpapers WHERE type = ${type} ORDER BY created_at DESC`
      : await query`SELECT * FROM wallpapers ORDER BY created_at DESC`;
    return rows.map(mapRow);
  },

  async getById(id) {
    await ensureSchema();
    const rows = await database()`SELECT * FROM wallpapers WHERE id = ${id} LIMIT 1`;
    return rows[0] ? mapRow(rows[0]) : null;
  },

  async getByUrl(url) {
    await ensureSchema();
    const rows = await database()`SELECT * FROM wallpapers WHERE url = ${url} LIMIT 1`;
    return rows[0] ? mapRow(rows[0]) : null;
  },

  async create(data) {
    await ensureSchema();
    const item = {
      id: crypto.randomUUID(),
      ...data,
      createdAt: Date.now()
    };
    const rows = await database()`INSERT INTO wallpapers
      (id, title, type, url, download_url, pathname, size, created_at)
      VALUES (${item.id}, ${item.title}, ${item.type}, ${item.url}, ${item.downloadUrl}, ${item.pathname}, ${item.size}, ${item.createdAt})
      ON CONFLICT (url) DO UPDATE SET title = EXCLUDED.title, download_url = EXCLUDED.download_url
      RETURNING *`;
    return mapRow(rows[0]);
  },

  async remove(id) {
    await ensureSchema();
    const rows = await database()`DELETE FROM wallpapers WHERE id = ${id} RETURNING *`;
    return rows[0] ? mapRow(rows[0]) : null;
  },

  async consumeUploadQuota(ipHash) {
    await ensureSchema();
    const query = database();
    const rows = await query`INSERT INTO wallpaper_upload_limits (ip_hash, upload_day, uploads)
      VALUES (${ipHash}, CURRENT_DATE, 1)
      ON CONFLICT (ip_hash, upload_day)
      DO UPDATE SET uploads = wallpaper_upload_limits.uploads + 1
      WHERE wallpaper_upload_limits.uploads < 5
      RETURNING uploads`;
    return rows.length > 0;
  },

  hashUploadIdentity(identity) {
    return crypto.createHash('sha256').update(identity).digest('hex');
  }
};
