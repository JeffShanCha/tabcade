import assert from 'node:assert/strict'
import test from 'node:test'
import { timetable, move, undo, hint, restore } from '../../public/arcade/last-metro/rules.js'

test('a year of three solvable metro lines with reversible moves and atomic tunnel crossings', () => {
  for (let i = 0; i < 365; i++) {
    const day = new Date(Date.UTC(2027, 0, i + 1)).toISOString().slice(0, 10)
    for (const round of [0, 1, 2]) {
      const map = timetable(day, round)
      assert.deepEqual(timetable(day, round), map)
      assert.equal(new Set(map.route).size, [12, 18, 25][round])
      assert.equal(map.tunnel.length, round ? 2 : 0)
      let path = [map.start]
      while (path.at(-1) !== map.end) {
        assert.equal(move(map, path, map.start), null)
        if (path.length < map.route.length - 1) assert.equal(move(map, path, map.end), null)
        const next = move(map, path, map.route[path.length])
        assert.deepEqual(undo(map, next), path)
        path = next
      }
      assert.deepEqual(path, map.route)
    }
  }
})

test('hints find a valid continuation, even off the generated route', () => {
  let alternate = false
  for (let day = 1; day <= 31; day++) {
    const map = timetable('2026-12-' + String(day).padStart(2, '0'), 2)
    let path = [map.start]
    while (path.at(-1) !== map.end) {
      const id = hint(map, path)
      assert.notEqual(id, null)
      if (id !== map.route[path.length]) alternate = true
      path = move(map, path, id)
    }
    assert.equal(path.length, 25)
  }
  assert.ok(alternate)
})

test('reject impossible metro saves and half crossings, allow resuming a trip', () => {
  const maps = [0, 1, 2].map(i => timetable('2026-12-17', i))
  const data = { round: 1, hints: [0, 1, 0], path: maps[1].route.slice(0, 10) }
  assert.deepEqual(restore(maps, data), data)
  for (const path of [[], [0], data.path.slice(0, 9), [maps[1].start, maps[1].end]]) {
    assert.equal(restore(maps, { ...data, path }).round, 0)
  }
  assert.equal(restore(maps, { ...data, round: -1 }).round, 0)
})
