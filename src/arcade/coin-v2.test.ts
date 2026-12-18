import assert from 'node:assert/strict'
import test from 'node:test'
import { decode as decodeClassic, launch, TICK_MS } from '../../public/arcade/grab-that-coin/physics.js'
import { tables } from '../../public/arcade/grab-that-coin/v2/tables.js'
import {
  blocksDirect,
  decode,
  encode,
  layoutError,
  prepare,
  replay,
  step
} from '../../public/arcade/grab-that-coin/v2/rules.js'

// Touch-reachable winning inputs for all six boards. The Vault solution uses three contacts.
const shots = [
  [216, 132],
  [246, -60],
  [-174, -186],
  [174, -186],
  [222, 114],
  [216, -132]
]
test('six separate bank puzzles have reproducible solutions and shareable proofs', () => {
  tables.forEach((table, i) => {
    const [vx, vy] = shots[i],
      shot = { vx, vy }
    assert.equal(layoutError(table), null)
    const expected = replay(prepare(table), shot)
    assert.equal(expected.result, 'won')
    assert(expected.hits > 0)
    if (i === 5) assert.equal(expected.hits, 3)
    for (const fps of [30, 120]) {
      const state = launch(shot),
        world = prepare(table)
      let elapsed = 0
      while (state.result === 'moving') {
        elapsed += 1000 / fps
        while (elapsed >= TICK_MS) {
          step(state, world)
          elapsed -= TICK_MS
        }
      }
      assert.deepEqual(state, expected)
    }
    const hash = encode(table, shot)
    assert(hash.length <= 32)
    assert.deepEqual(decode(hash), { coin: table.coin, spring: table.spring, walls: table.walls })
  })
})

test('wall must cover the edge of the coin as well as its center', () => {
  const table = structuredClone(tables[0])
  table.walls[0].y = 184 // bottom tip crosses the center ray, but leaves the lower edge open
  assert.equal(blocksDirect(table), false)
  assert.equal(layoutError(table), 'straight')
  assert.equal(decode(encode(table, { vx: 216, vy: 132 })), null)
  table.walls = []
  assert.equal(layoutError(table), 'straight')
  table.walls = [{ x: 8, y: 40, angle: 0 }]
  assert.equal(layoutError(table), 'bounds')
  table.walls = [{ x: 324, y: 220, angle: 2 }]
  assert.equal(layoutError(table), 'pieces')
  table.walls = Array(4).fill({ x: 200, y: 220, angle: 2 })
  assert.equal(layoutError(table), 'count')
})

test('valid V1 links keep their original physics; bad V2 proofs and excessive force are rejected', () => {
  assert.deepEqual(decodeClassic('#1.150.99.213.-141'), { x: 150, y: 99 })
  const one = tables[0]
  for (const hash of [
    '#2.',
    'invalid',
    encode(one, { vx: 1, vy: 0 }),
    encode(one, { vx: 256, vy: 256 }),
    encode(one, { vx: 0, vy: 0 })
  ]) {
    assert.equal(decode(hash), null)
  }
})

import { gallery, savedTables } from '../../public/arcade/grab-that-coin/v2/gallery.js'

test('bonus tables have unique layouts with proven invitations and private history is bounded', () => {
  const boards = [...tables,...gallery].map(({coin,spring,walls}) => JSON.stringify({coin,spring,walls}))
  assert.equal(new Set(boards).size,12)
  const invites = gallery.map(({proof,coin,spring,walls}) => {
    assert.deepEqual(decode(proof), {coin,spring,walls})
    return proof
  })
  assert.deepEqual(savedTables([null,0,'#2.invalid',invites[0],invites[0]]), invites.slice(0,1))
  assert.deepEqual(savedTables([...invites,invites[0]]), invites)
})
