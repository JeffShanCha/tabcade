const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const port = Number(process.env.TABCADE_PORT || 4330)
assert(Number.isInteger(port) && port > 0 && port <= 65535)
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
  const root = __dirname + '/../public/arcade/'
  const { timetable } = await import(root + 'last-metro/rules.js')

  const errors = []
  try {
    for (const [width, height, lang] of [
      [390, 844, '/pt'],
      [1366, 900, ''],
      [320, 568, '/pt']
    ]) {
      const p = await b.newPage({
        viewport: { width, height },
        locale: lang ? 'pt-BR' : 'en-US',
        hasTouch: width < 500,
        timezoneId: 'Asia/Tokyo'
      })
      p.setDefaultTimeout(4500)
      p.on('pageerror', e => errors.push(e.message))
      const path = 'http://127.0.0.1:' + port + lang
      const day = '2026-03-01'
      const f = p.frameLocator('iframe').first()
      await p.goto(path + '/')
      await p.locator('[data-tour]').waitFor()
      await p.goto(path + '/play/cat-from-402?day=' + day)
      await p.locator('#today').waitFor()
      assert.equal(await p.locator('[data-triathlon] output').textContent(), '0/3')
      await f.locator('#action').click()
      for (let i = 0; i < 3; i++) {
        await f.locator('#action').click()
        await f.locator('.window[aria-disabled=false]').first().click()
        await f.locator('#action').click()
      }
      await p.locator('[data-next-leg]').click()
      await f.locator('#stops button').first().waitFor()
      assert.equal(p.url(), path + '/play/last-metro?day=' + day)
      for (let i = 0; i < 3; i++) {
        const map = timetable(day, i)
        for (let n = 1; n < map.route.length; n++) {
          const id = map.route[n]
          await f.locator('[data-id="' + id + '"]').click()
          if (map.tunnel.includes(id)) n++
        }
        if (i < 2) await f.locator('#next').click()
      }
      await p.locator('[data-next-leg]').click()
      assert.equal(p.url(), path + '/play/pocket-pilot?day=' + day)
      for (let i = 0; i < 5; i++) {
        await f.locator('#choices button').first().click()
        if (i !== 4) await f.locator('#next').click()
      }
      await p.locator('[data-triathlon] button').waitFor()
      assert.equal(await p.locator('[data-triathlon] output').textContent(), '3/3')
      await p.evaluate(() => {
        Object.defineProperty(navigator, 'share', { value: undefined })
        Object.defineProperty(navigator, 'clipboard', { value: undefined })
      })
      await p.locator('[data-triathlon] button').click()
      const content = await p.locator('[data-triathlon] textarea').inputValue()
      console.log(width, lang || 'en', 'completed all three games')
      assert.ok(content.includes(path + '/play/cat-from-402?day=' + day))
      await p.locator('[data-triathlon]').scrollIntoViewIfNeeded()
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
      await p.goto(path + '/')
      assert.equal(await p.locator('[data-tour] span').innerText(), '0/3')
      await p.close()
    }
  } finally {
    await b.close()
  }
  assert.deepEqual(errors, [])
})()
