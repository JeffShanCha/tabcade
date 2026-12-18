// #k= links stay the same. New clients send the secret in Authorization,
// never in the request URL. Only its digest is used in D1.
const KEY = /^[A-Za-z0-9_-]{22,64}$/;
const ID = /^[a-z0-9-]{1,60}\/[a-z0-9-]{1,80}$/;
const MAX_IDS = 500;
const MAX_BYTES = 80_000; // 500 changes, including maximum length IDs and JSON framing

const json = (body, status = 200) => Response.json(body, {
  status, headers: { 'cache-control': 'no-store' }
});

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let bytes = 0, text = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > MAX_BYTES) {
      await reader.cancel();
      return undefined;
    }
    text += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(text + decoder.decode()); } catch { return null; }
}

function valid(body) {
  return Number.isSafeInteger(body?.revision) && body.revision >= 0
    && typeof body.token === 'string' && KEY.test(body.token)
    && Array.isArray(body.changes) && body.changes.length > 0 && body.changes.length <= MAX_IDS
    && body.changes.every(pair => Array.isArray(pair) && pair.length === 2
      && typeof pair[0] === 'string' && ID.test(pair[0]) && typeof pair[1] === 'boolean');
}

export async function library(request, db, legacyKey) {
  const key = legacyKey ?? request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!key || !KEY.test(key)) return json({ error: 'bad key' }, 400);
  // Old pages mark a failed PUT as dirty. Never let an unconditional
  // replacement erase other devices' changes, even on the first write.
  if (legacyKey && request.method === 'PUT') return json({ error: 'reload required' }, 428);
  if (request.method !== 'GET' && (legacyKey || request.method !== 'PATCH'))
    return json({ error: 'method not allowed' }, 405);

  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
  const digest = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
  const load = () => db.prepare('SELECT revision, ids, receipts FROM libraries WHERE key_hash = ?')
    .bind(digest).first();
  const snapshot = row => ({ revision: row?.revision ?? 0, ids: row ? JSON.parse(row.ids) : [] });
  if (request.method === 'GET') {
    const state = snapshot(await load());
    return json(legacyKey ? { ids: state.ids } : state);
  }

  const body = await readBody(request);
  if (body === undefined) return json({ error: 'too large' }, 413);
  if (!valid(body)) return json({ error: 'invalid change' }, 400);
  const row = await load();
  const current = snapshot(row);
  const receipts = row ? JSON.parse(row.receipts) : [];
  if (receipts.includes(body.token)) return json(current);
  if (current.revision !== body.revision) return json(current, 409);

  const ids = new Set(current.ids);
  for (const [id, saved] of body.changes) {
    if (saved) ids.add(id);
    else ids.delete(id);
  }
  if (ids.size > MAX_IDS) return json({ ...current, error: 'limit' }, 422);
  const next = { revision: current.revision + 1, ids: [...ids] };
  const values = [JSON.stringify(next.ids), Date.now(), JSON.stringify([...receipts, body.token].slice(-64))];
  // The condition belongs in the write itself. Another request may commit after load().
  const statement = row
    ? db.prepare('UPDATE libraries SET ids = ?, updated_at = ?, receipts = ?, revision = revision + 1 WHERE key_hash = ? AND revision = ?')
        .bind(...values, digest, current.revision)
    : db.prepare('INSERT INTO libraries (ids, updated_at, receipts, key_hash) VALUES (?, ?, ?, ?) ON CONFLICT(key_hash) DO NOTHING')
        .bind(...values, digest);
  const result = await statement.run();
  return result.meta.changes === 1 ? json(next) : json(snapshot(await load()), 409);
}
