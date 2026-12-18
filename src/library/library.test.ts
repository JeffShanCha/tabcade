import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import worker from '../../worker/index.js'
import { accept, activate, addMissing, blank, empty, enqueue, newKey, readShelf, visible } from './state.ts'

const cat = 'tabcade/cat-from-402', wing = 'tabcade/tabwing', word = 'tabcade/tabword'
const key = newKey()
const api = 'https://example.test/api/library'
const sql = (name: string) => readFileSync(new URL('../../migrations/' + name + '.sql', import.meta.url), 'utf8')

// Exercise the Worker's SQL with a real unique index and pre-migration row.
function fixture() {
  const db = new DatabaseSync(':memory:')
  db.exec(sql('0001_libraries'))
  db.prepare('INSERT INTO libraries VALUES (?, ?, ?)').run(
    createHash('sha256').update(key).digest('hex'), JSON.stringify([cat]), 1)
  db.exec(sql('0003_library_revisions'))
  const DB = {
    prepare(query: string) {
      const stmt = db.prepare(query)
      return { bind: (...args: SQLInputValue[]) => ({
        first: async () => stmt.get(...args),
        run: async () => ({ meta: stmt.run(...args) })
      }) }
    }
  }
  return async (body?: unknown, secret = key, legacy = false) => {
    const response = await worker.fetch(new Request(legacy ? api + '/' + secret : api, {
      method: body === undefined ? 'GET' : legacy ? 'PUT' : 'PATCH',
      headers: legacy ? {} : { Authorization: 'Bearer ' + secret },
      body: body === undefined ? undefined : JSON.stringify(body)
    }), { DB })
    return { status: response.status, data: await response.json() }
  }
}
const batch = (revision: number, id: string, on = true) => ({ revision, token: newKey(), changes: [[id, on]] })

test('old links can read a migrated row but stale legacy clients cannot replace it', async () => {
  const send = fixture()
  assert.deepEqual(await send(undefined, key, true), { status: 200, data: { ids: [cat] } })
  assert.equal((await send({ ids: [] }, key, true)).status, 428)
  assert.deepEqual((await send()).data, { ids: [cat], revision: 1 })
})

test('two writers with one revision must retry independent changes, including first creation', async () => {
  for (const revision of [0, 1]) {
    const send = fixture(), target = revision ? key : newKey()
    const writes = [batch(revision, wing), batch(revision, word)]
    const replies = await Promise.all(writes.map(w => send(w, target)))
    assert.deepEqual(replies.map(r => r.status).sort(), [200, 409])
    const lost = replies.findIndex(r => r.status === 409)
    const retry = await send({ ...writes[lost], revision: replies[lost].data.revision }, target)
    assert.equal(retry.status, 200)
    assert.equal(retry.data.revision, revision + 2)
    assert.deepEqual(new Set(retry.data.ids), new Set(revision ? [cat, word, wing] : [wing, word]))
  }
})

test('last accepted intent wins and replaying an acknowledged batch cannot undo a later edit', async () => {
  const send = fixture()
  const remove = batch(1, cat, false)
  assert.deepEqual((await send(remove)).data.ids, [])
  const save = batch(2, cat)
  assert.equal((await send(save)).status, 200)
  assert.deepEqual((await send(remove)).data, { ids: [cat], revision: 3 })
  assert.equal((await send(batch(2, cat, false))).status, 409)
  assert.deepEqual((await send(batch(3, cat, false))).data.ids, [])
})

test('malformed and oversized changes cannot modify the list', async () => {
  const send = fixture()
  for (const body of [null, { ids: [] }, batch(-1, cat), batch(1, 'bad'), { ...batch(1, cat), changes: [[cat, 1]] }]) {
    assert.equal((await send(body)).status, 400)
  }
  assert.equal((await send('á'.repeat(41000))).status, 413)
  const changes = Array.from({length: 500}, (_, i) => ['dev/g' + i, true])
  assert.equal((await send({ ...batch(1, cat), changes })).status, 422)
  assert.deepEqual((await send()).data, { ids: [cat], revision: 1 })
})

test('delayed reads and repeated confirmations preserve later local actions', () => {
  const book = empty()
  enqueue(book, [[wing, true]])
  const token = book.queue[0].token
  enqueue(book, [[wing, false]])
  enqueue(book, [[word, true]])
  accept(book, { revision: 2, ids: [cat, wing] }, token)
  accept(book, { revision: 1, ids: [] })
  accept(book, { revision: 2, ids: [cat, wing] }, token)
  assert.deepEqual(visible(book), [cat, word])
  assert.equal(book.queue.length, 2)
})

test('opening another link preserves both lists and merging only adds missing IDs', () => {
  const state = blank(), other = newKey()
  activate(state, key, {revision: 1, ids: [cat, wing]}, false)
  activate(state, other, {revision: 3, ids: [cat, word]}, false)
  assert.deepEqual(visible(state.books[key]), [cat, wing])
  assert.equal(state.books[other].queue.length, 0)
  activate(state, key, {revision: 2, ids: [wing]}, false)
  assert.deepEqual(visible(state.books[key]), [wing])
  activate(state, other, {revision: 3, ids: [cat, word]}, true)
  assert.deepEqual(state.books[other].queue[0].changes, [[wing, true]])
  assert.deepEqual(visible(state.books[key]), [wing])
})

test('legacy offline edits stay available for explicit recovery, never inferred as deletions', () => {
  const values = new Map([['libraryKey', key], ['libraryDirty','1'], ['library', JSON.stringify([cat])]])
  const storage = { getItem: (k: string) => values.get(k) ?? null, setItem: values.set.bind(values),
    removeItem: values.delete.bind(values) } as unknown as Storage
  const state = readShelf(storage), book = state.books[key]
  accept(book, {revision: 5, ids: [word]})
  assert.equal(book.queue.length, 0)
  assert.deepEqual(book.recovery, [cat])
  assert.equal(addMissing(book, book.recovery!), true)
  assert.deepEqual(visible(book), [word, cat])
  assert.equal(values.has('libraryDirty'), false)
})

test('API quotas are separate for the library, aggregated events and table submissions', async () => {
  const buckets: string[] = []
  const make = (kind: string) => ({
    async limit({ key }: { key:string }) {
      buckets.push(kind + '/' + key)
      return { success:false }
    }
  })
  const env = { API_LIMIT: make('api'), TABLE_LIMIT:make('submit') }
  for (const [route,method] of [['library','GET'],['coin-events/challenge/open','POST'],['coin-tables','GET'],['coin-tables','POST']]) {
    const response = await worker.fetch(new Request('https://example.test/api/'+route,{
      method,headers:{ 'CF-Connecting-IP':'192.0.2.1', Authorization:'Bearer '+key }
    }),env)
    assert.equal(response.status,429)
    assert.equal(response.headers.get('cache-control'),'no-store')
  }
  assert.deepEqual(buckets,['api/library:192.0.2.1','api/coin:192.0.2.1','api/coin:192.0.2.1','submit/submission:192.0.2.1'])
})
