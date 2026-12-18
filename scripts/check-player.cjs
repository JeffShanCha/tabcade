const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  try {
    const port = Number(process.env.TABCADE_PORT || 4330)
    assert(Number.isInteger(port) && port > 0 && port <= 65535)
    const base = 'http://127.0.0.1:' + port
    const errors = []
    const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true })
    p.setDefaultTimeout(9000)
    let partner = 0
    p.on('pageerror', e => errors.push(e.message))
    await p.route('**/*', r => {
      if (new URL(r.request().url()).origin === base) return r.continue()
      if (r.request().isNavigationRequest()) partner++
      return r.abort()
    })
    for (let name of ['tabword', '2048-daily', 'grab-that-coin#2.UTcsITS2AbQBbA', 'moto-x3m']) {
      await p.goto(base + '/pt/play/' + name)
      const frame = p.frameLocator('.stage iframe')
      if (name === 'moto-x3m') {
        assert.equal(partner, 0)
        await p.locator('[data-start]').tap()
        await p.waitForTimeout(500)
        assert.equal(partner, 1)
      }
      await p.locator('#expand').tap()
      const sel =
        name === 'tabword'
          ? '.keys'
          : name === '2048-daily'
            ? '.tile-inner'
            : name.startsWith('grab')
              ? '#rival'
              : null
      if (sel) await frame.locator(sel).first().waitFor()
      await p.waitForTimeout(400)
      if (sel)
        assert.ok(
          await frame
            .locator('html')
            .evaluate(e => e.scrollWidth <= innerWidth && e.scrollHeight <= innerHeight + 1),
          name
        )
      if (process.env.TABCADE_SHOTS)
        await p.screenshot({ path: process.env.TABCADE_SHOTS + '/' + name.split('#')[0] + '-landscape.png' })
      await p.locator('#retry').tap()
      if (sel) await frame.locator(sel).first().waitFor()
      else {
        await p.waitForTimeout(500)
        assert.equal(partner, 2)
      }
      await p.locator('#expand').tap()
    }
    console.log('Landscape, partner click-to-start and reload OK')
    await p.goto(base + '/pt/')
    for (const id of [
      'tabcade/cat-from-402',
      'makes/lava-puzzle',
      'classics/pairs',
      'tabcade/pega-essa-moeda'
    ])
      await p.locator('[data-filter-list] [data-save="' + id + '"]').evaluate(b => b.click())
    await p.waitForFunction(() => document.querySelector('[data-lib-count]').innerText === '4')
    await p.setViewportSize({ width: 360, height: 740 })
    await p.goto(base + '/pt/library')
    await p.locator('#list>.card').first().waitFor()
    await p.waitForTimeout(400)
    if (process.env.TABCADE_SHOTS)
      await p.screenshot({ path: process.env.TABCADE_SHOTS + '/library-saved.png', fullPage: true })
    assert.equal(await p.locator('#list>.card').count(), 4)
    await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    assert.deepEqual(
      await p.evaluate(async () =>
        (
          await axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
          })
        ).violations.map(v => [v.id, v.nodes[0].target])
      ),
      []
    )
    assert.deepEqual(errors, [])
    console.log('Saved library and accessibility scan OK')
  } finally {
    await b.close()
  }
})()
