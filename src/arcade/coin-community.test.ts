import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { coinTables } from '../../worker/coin-tables.js'
import { verifyShot, layoutKey, encode } from '../../public/arcade/grab-that-coin/v2/rules.js'
import { tables } from '../../public/arcade/grab-that-coin/v2/tables.js'

const proof = '#2.UjcsITS2AdgBhA'
const slower = '#2.UjcsITS2AbQBbA'
const origin = 'http://localhost'
function request(body?: string, source = origin) {
  return new Request(
    origin + '/api/coin-tables',
    body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { origin: source, 'content-type': 'application/octet-stream' },
          body
        }
  )
}

test('a duel measures verified flight time, never aiming time or wall order', () => {
  assert.equal(verifyShot(proof).ticks, 38)
  assert.equal(verifyShot(slower).ticks, 47)
  assert.equal(layoutKey(verifyShot(proof).table), layoutKey(verifyShot(slower).table))
  const other = structuredClone(tables[1])
  other.walls.reverse()
  assert.equal(layoutKey(other), layoutKey(tables[1]))
  for (const value of [null, [proof], proof + '1', proof.slice(1), '#2.invalid'])
    assert.equal(verifyShot(value), null)
})

test('gallery accepts only solved original tables, hides pending and retired entries, and limits intake', async () => {
  const sql = new DatabaseSync(':memory:')
  sql.exec(readFileSync(new URL('../../migrations/0004_coin_tables.sql', import.meta.url), 'utf8'))
  const db = {
    prepare(query: string) {
      const stmt = sql.prepare(query)
      return {
        all: () => ({ results: stmt.all() }),
        bind(...args: string[]) {
          const params = Object.fromEntries(args.map((v, i) => ['?' + (i + 1), v]))
          return { run: () => ({ meta: stmt.run(params) }), first: () => stmt.get(params) }
        }
      }
    }
  }
  const submit = async (hash: string) => (await coinTables(request(hash), db)).status
  const list = async () => (await coinTables(request(), db)).json()
  assert.equal((await coinTables(request(proof, 'http://other'), db)).status, 403)
  assert.equal(await submit(encode(tables[0], { vx: 1, vy: 1 })), 400)
  assert.equal(await submit(encode(tables[0], { vx: 216, vy: 132 })), 409)
  assert.equal(await submit(proof.repeat(100)), 400)
  assert.equal(await submit(proof), 201)
  assert.equal(await submit(slower), 409)
  assert.deepEqual(await list(), [])
  sql.exec("UPDATE coin_tables SET state='approved', reviewed=CURRENT_TIMESTAMP")
  assert.deepEqual(await list(), [{ id: 1, proof }])
  sql.exec("UPDATE coin_tables SET state='rejected'")
  assert.deepEqual(await list(), [])
  assert.equal(await submit(slower), 409)
  const insert = sql.prepare('INSERT INTO coin_tables(layout,proof) VALUES (?,?)')
  for (let i = 0; i < 49; i++) insert.run(String(i), proof)
  const next = encode({ ...tables[0], coin: { x: 320, y: 220 } }, { vx: 216, vy: 132 })
  assert.equal(await submit(next), 429)
  sql.exec("UPDATE coin_tables SET submitted=date('now','-1 day')")
  assert.equal(await submit(next), 201)
  sql.close()
})
