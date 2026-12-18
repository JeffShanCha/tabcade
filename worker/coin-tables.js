import { verifyShot, layoutKey } from '../public/arcade/grab-that-coin/v2/rules.js'
import { gallery } from '../public/arcade/grab-that-coin/v2/gallery.js'
import { tables } from '../public/arcade/grab-that-coin/v2/tables.js'

const builtIn = new Set([...tables, ...gallery].map(layoutKey))
const reply = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

// A streamed request can omit Content-Length. The wire format is at most 22 ASCII bytes.
async function readProof(request) {
  const reader = request.body?.getReader()
  if (!reader) return null
  let proof = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return proof
    if (proof.length + value.byteLength > 22) {
      await reader.cancel()
      return null
    }
    proof += String.fromCharCode(...value)
  }
}

export async function coinTables(request, db) {
  if (request.method === 'GET') {
    const { results } = await db
      .prepare(
        "SELECT id, proof FROM coin_tables WHERE state='approved' ORDER BY reviewed DESC, id DESC LIMIT 12"
      )
      .all()
    return reply(200, results)
  }
  if (request.method !== 'POST') return reply(405, 'method')
  if (request.headers.get('origin') !== new URL(request.url).origin) return reply(403, 'origin')
  if (request.headers.get('content-type') !== 'application/octet-stream') return reply(415, 'format')
  if (request.headers.has('content-encoding')) return reply(415, 'format')
  const proof = await readProof(request)
  const duel = verifyShot(proof)
  if (!duel) return reply(400, 'shot')
  const layout = layoutKey(duel.table)
  if (builtIn.has(layout)) return reply(409, 'official')

  // One atomic insert, including the limits. Never return a pending or rejected proof.
  const inserted = await db
    .prepare(
      `
    INSERT INTO coin_tables (layout, proof)
    SELECT ?1, ?2
    WHERE (SELECT count(*) FROM coin_tables WHERE state='pending') < 100
      AND (SELECT count(*) FROM coin_tables WHERE submitted >= date('now')) < 50
    ON CONFLICT(layout) DO NOTHING
  `
    )
    .bind(layout, proof)
    .run()
  if (inserted.meta.changes) return reply(201, 'pending')
  const exists = await db.prepare('SELECT 1 FROM coin_tables WHERE layout=?1').bind(layout).first()
  return exists ? reply(409, 'duplicate') : reply(429, 'busy')
}
