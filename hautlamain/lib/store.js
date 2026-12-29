// Where players and scores are kept: a private Vercel Blob store online, a folder or the memory on a computer.
import fs from 'node:fs'; import path from 'node:path';
const taken = () => Object.assign(new Error('exists'), { code: 'exists' });

export async function blobStore() {
  const { put, get, list, del, BlobNotFoundError, BlobError } = await import('@vercel/blob'), access = 'private';
  const read = async (p) => { try { const r = await get(p, { access, useCache: false }); return r && r.stream ? await new Response(r.stream).json() : null; } catch (e) { if (e instanceof BlobNotFoundError) return null; throw e; } };
  return {
    get: read,
    async put(p, value, { once = false, days } = {}) {
      try { await put(p, JSON.stringify(value), { access, contentType: 'application/json', allowOverwrite: !once, cacheControlMaxAge: 60, ...(days ? { ttlDays: days } : {}) }); }
      catch (e) { if (!once || !(e instanceof BlobError)) throw e; const there = await read(p); if (!there) throw e; if (JSON.stringify(there) !== JSON.stringify(value)) throw taken(); } // same content: our own first try had gone through
    },
    async list(prefix) { const out = []; let cursor; do { const r = await list({ prefix, cursor, limit: 1000 }); out.push(...r.blobs.map((b) => b.pathname)); cursor = r.hasMore ? r.cursor : null; } while (cursor); return out; },
    async del(paths) { for (let i = 0; i < paths.length; i += 500) await del(paths.slice(i, i + 500)); },
  };
}

export function memoryStore(dir) {
  const m = new Map(), file = dir && path.join(dir, 'store.json'); if (file && fs.existsSync(file)) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(file, 'utf8')))) m.set(k, v);
  const save = () => { if (file) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify(Object.fromEntries(m))); } };
  return {
    m, async put(p, v, { once } = {}) { if (once && m.has(p)) throw taken(); m.set(p, JSON.parse(JSON.stringify(v))); save(); },
    async get(p) { return m.has(p) ? structuredClone(m.get(p)) : null; }, async list(prefix) { return [...m.keys()].filter((k) => k.startsWith(prefix)).sort(); }, async del(ps) { ps.forEach((p) => m.delete(p)); save(); },
  };
}
