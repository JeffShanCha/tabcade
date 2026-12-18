import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'

function boot(search: string, save?: string) {
  const context = createContext({
    URLSearchParams, location: { search }, document: { addEventListener() {} }, save
  })
  runInContext('window = globalThis', context)
  runInContext(readFileSync(new URL('../../public/arcade/daily.js', import.meta.url), 'utf8'), context)
  for (const name of ['daily', 'tile', 'grid', 'game_manager']) {
    const source = readFileSync(new URL('../../public/arcade/2048/js/' + name + '.js', import.meta.url), 'utf8')
    runInContext(source, context)
  }
  return runInContext(`
    new GameManager(4, class { on() {} }, class { actuate() {} continueGame() {} }, class {
      getGameState() { return save && JSON.parse(save) }
      setGameState(data) { save = JSON.stringify(data) }
      clearGameState() { save = null }
      getBestScore() { return Infinity }
    })
  `, context)
}

test('Daily 2048 restores the next tile sequence and restarts from the daily seed', () => {
  const game = boot('?daily')
  const first = JSON.stringify(game.serialize())
  for (const move of [0,1,2,3,1,2]) game.move(move)
  const resumed = boot('?daily', JSON.stringify(game.serialize()))
  for (const move of [3,2,1,0,2,3,1]) {
    game.move(move)
    resumed.move(move)
    assert.equal(JSON.stringify(resumed.serialize()), JSON.stringify(game.serialize()))
  }
  resumed.restart()
  assert.equal(JSON.stringify(resumed.serialize()), first)
})

test('Classic 2048 has no daily state and old daily saves keep their board', () => {
  const legacy = JSON.stringify(boot('').serialize())
  assert.ok(!legacy.includes('dailyState'))
  const resumed = boot('?daily', legacy)
  assert.equal(JSON.stringify(resumed.serialize().grid), JSON.stringify(JSON.parse(legacy).grid))
})
