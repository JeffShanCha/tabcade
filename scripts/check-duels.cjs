const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const port = Number(process.env.TABCADE_PORT || 4330)
assert(Number.isInteger(port) && port > 0 && port <= 65535)
const base = 'http://127.0.0.1:' + port
const path = '/play/grab-that-coin'
const shots = process.env.TABCADE_SHOTS

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
  const errors = []
  async function open(width, url) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width < 500 })
    page.setDefaultTimeout(8000)
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(() => {
      for (const key of ['share', 'clipboard']) Object.defineProperty(navigator, key, { value: undefined })
    })
    await page.goto(url)
    const game = page.frameLocator('[data-coin-player] iframe')
    const canvas = game.locator('main > canvas')
    await canvas.waitFor()
    const capture = async name => {
      assert.ok(
        await canvas.evaluate(
          el => document.documentElement.scrollWidth <= innerWidth && el.offsetWidth > 100
        )
      )
      if (shots) await page.screenshot({ path: shots + '/' + name + width + '.png' })
    }
    async function hit(dx, dy) {
      // Exercise the same drag distances on tables of different physical sizes.
      const box = await canvas.boundingBox()
      const scale = await canvas.evaluate(el => [el.clientWidth / 400, el.clientHeight / 300])
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + dx * scale[0], y + dy * scale[1])
      await page.mouse.up()
      await game.locator('#share').waitFor()
    }
    const copy = async () => {
      await game.locator('#share').click()
      return game.locator('#link').inputValue()
    }
    return { page, game, canvas, capture, hit, copy }
  }
  try {
    const a = await open(1366, base + path)
    await a.hit(60, 36)
    const url = await a.copy()
    assert.equal(url, base + path + '#2.UTcsITS2AbQBbA')
    const b = await open(390, url.replace(path, '/pt' + path))
    assert.match(await b.game.locator('#rival').innerText(), /383 ms/)
    await b.capture('invite')
    await b.hit(72, 44)
    assert.match(await b.game.locator('#hint').innerText(), /venceu/)
    await b.capture('win')
    const back = await b.copy()
    assert.equal(back, base + '/pt' + path + '#2.UTcsITS2AdgBhA')
    await b.game.locator('#again').tap()
    await b.hit(50, 30)
    assert.match(await b.game.locator('#hint').innerText(), /bater a meta/)
    await b.page.close()
    const c = await open(320, back)
    await c.hit(72, 44)
    assert.match(await c.game.locator('#hint').innerText(), /Empate/)
    await c.capture('tie')
    await c.page.close()
    console.log('Invite, win, rematch, retry and tie passed')
    await a.game.locator('#tables button').first().click()
    await a.game.locator('#edit').click()
    await a.canvas.press('ArrowRight')
    await a.game.locator('#test').click()
    await a.hit(72, 44)
    await a.game.locator('#submit-table summary').click()
    await a.capture('submit')
    assert.equal(await a.copy(), base + path + '#2.UjcsITS2AdgBhA')
    if (process.env.TABCADE_TEST_SUBMIT === '1') {
      const response = a.page.waitForResponse(
        r => r.url() === base + '/api/coin-tables' && r.request().method() === 'POST'
      )
      await a.game.locator('#submit-table button').click()
      const res = await response
      assert.ok([201, 409].includes(res.status()), String(res.status()))
      await a.game
        .locator('#submit-table span')
        .filter({ hasText: /Sent for review|already have/ })
        .waitFor()
      console.log('Local submission', res.status())
    }
    await a.game.locator('#gallery summary').click()
    await a.game.locator('#community p').filter({ hasNotText: 'Loading' }).waitFor()
    await a.game.locator('#gallery').scrollIntoViewIfNeeded()
    await a.capture('gallery')
    if (process.env.TABCADE_TEST_APPROVED === '1') {
      await a.game.locator('#community nav button').first().click()
      await a.hit(72, 44)
      assert.match(await a.game.locator('#hint').innerText(), /Tie/)
      await a.capture('community')
      console.log('Approved table playable')
      const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        locale: 'pt-BR'
      })
      p.setDefaultTimeout(7000)
      await p.addInitScript(() =>
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw Error('no-storage')
          }
        })
      )
      const standalone = base + '/arcade/grab-that-coin'
      await p.goto(standalone + '?lang=pt-BR#2.invalid')
      await p.locator('#hint').filter({ hasText: 'Invalid challenge' }).waitFor()
      await p.route('**/api/coin-tables', route => route.abort())
      await p.locator('#gallery summary').tap()
      await p.locator('#reload-tables').waitFor()
      await p.unroute('**/api/coin-tables')
      await p.locator('#reload-tables').tap()
      await p.locator('#community nav button').first().tap()
      assert.match(await p.locator('#rival').innerText(), /317 ms/)
      const board = p.locator('main > canvas')
      await board.focus()
      for (let i = 0; i < 15; i++) await board.press('ArrowRight')
      for (let i = 0; i < 22; i++) await board.press('ArrowDown')
      for (let i = 0; i < 4; i++) await board.press('Shift+ArrowDown')
      await board.press('Space')
      await p.locator('#share').waitFor()
      assert.match(await p.locator('#hint').innerText(), /Tie/)
      await p.goto(standalone + '?lang=pt#1.150.99.213.-141')
      await p.locator('#hint').filter({ hasText: 'Um amigo' }).waitFor()
      for (const [key, n] of [
        ['ArrowRight', 14],
        ['Shift+ArrowRight', 5],
        ['ArrowUp', 11],
        ['Shift+ArrowUp', 5]
      ]) {
        for (let i = 0; i < n; i++) await board.press(key)
      }
      await board.press('Space')
      await p.locator('#edit').filter({ hasText: 'Criar mesa V2' }).waitFor()
      await p.locator('#edit').tap()
      await p.locator('#tools').waitFor()
      console.log('No storage, failed API, retry, touch, keyboard gameplay and V1 passed.')
      await p.close()
    }
    await a.page.close()
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})()
