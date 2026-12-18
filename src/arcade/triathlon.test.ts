import test from 'node:test'
import assert from 'node:assert/strict'
import { results } from '../../public/arcade/triathlon.js'
import { timetable } from '../../public/arcade/last-metro/rules.js'
import { flights } from '../../public/arcade/pocket-pilot/rules.js'
import { buildNight } from '../../public/arcade/cat-from-402/puzzle.js'

test('triathlon distinguishes zero scores from unfinished games and isolates invited days', () => {
  const day = '2026-11-30'
  const data: Record<string, unknown> = {
    ['tabcade.cat402.v2.' + day]: buildNight(day).map(
      r => r.rooms.find(room => room.lit && room.number !== r.target)!.number
    ),
    ['tabcade.metro.v1.' + day]: { round: 2, path: timetable(day, 2).route, hints: [0, 0, 0] },
    ['tabcade.pilot.v1.' + day]: flights(day).map(f => 1 - f.correct)
  }
  const read = (key: string) => data[key]
  assert.deepEqual(results(day, read), [0, 0, 0])
  assert.deepEqual(results('2026-12-01', read), [null, null, null])
  data['tabcade.pilot.v1.' + day] = [0, 1]
  data['tabcade.metro.v1.' + day] = { round: 2, completed: 3, path: [], hints: [0, 0, 0] }
  assert.deepEqual(results(day, read), [0, null, null])
})
