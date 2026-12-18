import assert from 'node:assert/strict'
import test from 'node:test'
import { cities } from '../../public/arcade/pocket-pilot/cities.js'
import { distance, flights, validGuesses } from '../../public/arcade/pocket-pilot/rules.js'

test('city names, regions and distances work in both languages', () => {
  for (const lang of ['en', 'pt-BR']) {
    const regions = new Intl.DisplayNames([lang], { type: 'region' })
    for (const city of cities) {
      assert.ok(city[0] && city[1] && regions.of(city[2]))
      assert.equal(distance(city, city), 0)
    }
  }
  const city = (name: string) => cities.find(row => row[0] === name)
  assert.ok(Math.abs(distance(city('London'), city('Paris')) - 344) < 5)
  assert.ok(Math.abs(distance(city('Auckland'), city('San Francisco')) - 10500) < 100)
})

test('all daily flights have distinct stops, no ties and a deterministic route independent of guesses', () => {
  const departures = new Set()
  for (let i = 0; i < 365; i++) {
    const day = new Date(Date.UTC(2027, 0, i + 1)).toISOString().slice(0, 10)
    const trip = flights(day)
    if (i < 99) departures.add(trip[0].from)
    const used = new Set([trip[0].from])
    assert.equal(trip.length, 5)
    let gap = Infinity
    for (const [index, { from, choices, correct }] of trip.entries()) {
      assert.ok(choices[correct].km < choices[1 - correct].km)
      const diff = choices[1 - correct].km - choices[correct].km
      assert.ok(diff >= 350 && diff < gap)
      gap = diff
      for (const { city, km } of choices) {
        assert.equal(km, distance(from, city))
        assert.ok(!used.has(city))
        used.add(city)
      }
      if (index < 4) assert.equal(trip[index + 1].from, choices[correct].city)
    }
  }
  assert.equal(departures.size, 99)
  assert.deepEqual(flights('2026-12-17'), flights('2026-12-17'))
  assert.ok(validGuesses([0, 0, 1, 1, 0]))
  for (const data of [null, {}, '010', [2], [0, 1, 1, 1, 0, 0]]) assert.ok(!validGuesses(data))
})
