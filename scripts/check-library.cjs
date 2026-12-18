const assert = require('node:assert/strict'),
  { chromium } = require('playwright')
// Optional smoke suite. Only run against a temporary local Wrangler D1.
const port = Number(process.env.TABCADE_PORT || 4330)
assert(Number.isInteger(port) && port > 0 && port <= 65535)
const base = 'http://127.0.0.1:' + port,
  api = base + '/api/library',
  delay = ms => new Promise(r => setTimeout(r, ms))
const cat = 'tabcade/cat-from-402',
  wing = 'tabcade/tabwing',
  word = 'tabcade/tabword',
  daily = 'tabcade/2048-daily',
  chess = 'playgama/chess-online-playing',
  coin = 'tabcade/pega-essa-moeda'
const link = k => base + '/library#k=' + k
const shelf = p => p.evaluate(() => JSON.parse(localStorage.getItem('tabcade.library.v2')))
const saved = k => fetch(api, { headers: { Authorization: 'Bearer ' + k } }).then(r => r.json())
const wait = async (k, ids) => {
  for (let i = 0; i < 65; i++) {
    let s = await saved(k)
    if (JSON.stringify(s.ids.sort()) === JSON.stringify(ids.sort())) return
    await delay(100)
  }
  assert.deepEqual((await saved(k)).ids.sort(), ids.sort())
}
const click = (p, id) => p.locator('[data-filter-list] [data-save="' + id + '"]').evaluate(b => b.click())
const quiet = async p => {
  await p.waitForFunction(() => {
    let s = JSON.parse(localStorage.getItem('tabcade.library.v2'))
    return s?.active && !s.books[s.active].queue.length && s.books[s.active].revision > 0
  })
  await delay(150)
}
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
  const errors = []
  let conflicts = 0
  async function page(context) {
    const p = await (context || (await browser.newContext())).newPage()
    p.setDefaultTimeout(5500)
    p.on('response', r => {
      if (r.url() == api && r.status() == 409) conflicts++
    })
    p.on('pageerror', e => errors.push(e.message))
    return p
  }
  try {
    const a = await page(),
      b = await page()
    await a.goto(base)
    await click(a, cat)
    await quiet(a)
    const key = (await shelf(a)).active
    await wait(key, [cat])
    await b.goto(link(key))
    await quiet(b)
    await b.waitForSelector('#link')
    assert.equal(await b.locator('#list>.card:visible').count(), 1)
    await b.goto(base)
    await b.waitForFunction(
      () => document.querySelector('.banner [data-save="tabcade/cat-from-402"]').getAttribute('aria-pressed') === 'true'
    )
    await Promise.all([click(a, wing), click(b, daily)])
    await wait(key, [cat, wing, daily])
    assert(conflicts > 0)
    console.log('independent edits ok, conflicts', conflicts)
    await click(a, cat)
    await wait(key, [wing, daily])
    await b.goto(link(key))
    await b.waitForSelector('#sync-refresh')
    assert.equal(await b.locator('#list>.card:visible').count(), 2)
    await wait(key, [wing, daily])
    console.log('no resurrection ok')
    const c = await page(a.context())
    await c.goto(base)
    await delay(200)
    await Promise.all([click(a, word), click(c, coin)])
    await wait(key, [wing, daily, word, coin])
    await quiet(a)
    await a.evaluate(id => {
      const button = document.querySelector('[data-filter-list] [data-save="' + id + '"]')
      for (let i = 0; i < 7; i++) button.click()
    }, word)
    await wait(key, [wing, daily, coin])
    await quiet(a)
    await wait(key, [wing, daily, coin])
    console.log('two tabs and rapid clicks ok')
    await a.context().setOffline(true)
    await click(a, word)
    await a.waitForSelector('#sync-retry')
    await wait(key, [wing, daily, coin])
    await b.goto(base)
    await b.waitForSelector('[data-filter-list] [data-save="tabcade/tabwing"][aria-pressed=true]')
    await click(b, wing)
    await wait(key, [daily, coin])
    await a.context().setOffline(false)
    await wait(key, [word, daily, coin])
    await quiet(a)
    console.log('offline reconnect ok')
    let captured
    let done = new Promise(r => (captured = r))
    await a.route(
      api,
      async route => {
        if (route.request().method() != 'GET') return route.continue()
        let response = await route.fetch()
        captured()
        await delay(1400)
        await route.fulfill({ response })
      },
      { times: 1 }
    )
    await a.reload()
    await Promise.race([done, delay(5500).then(() => { throw Error('Missing initial GET') })])
    await click(a, cat)
    await a.waitForSelector('[data-filter-list] [data-save="tabcade/cat-from-402"][aria-pressed=true]')
    await wait(key, [word, daily, coin, cat])
    await quiet(a)
    console.log('delayed GET ok')
    const d = await page()
    await d.setViewportSize({ width: 375, height: 812 })
    await d.goto(base + '/pt')
    await click(d, chess)
    await quiet(d)
    const own = (await shelf(d)).active
    const incoming = base + '/pt/library#k=' + key
    await d.goto(incoming)
    await d.waitForSelector('#merge')
    assert(await d.isVisible('#open-only'))
    await d.click('#cancel')
    assert.equal((await shelf(d)).active, own)
    await d.goto(incoming)
    await d.click('#open-only')
    await d.waitForSelector('#link')
    assert.equal((await shelf(d)).active, key)
    assert(await d.isHidden('#url'))
    await wait(key, [word, daily, coin, cat])
    await d.click('#switcher summary')
    await d.click('#others button')
    await d.waitForFunction(() => document.querySelectorAll('#list>.card:not([hidden])').length === 1)
    await d.goto(incoming)
    await d.click('#merge')
    await d.waitForSelector('#link')
    await quiet(d)
    await wait(key, [word, daily, coin, cat, chess])
    await wait(own, [chess])
    console.log('switch/cancel/merge ok')
    for (let mode of ['deny', 'quota', 'bad']) {
      const x = await page()
      let n = 0
      x.on('request', r => {
        if (r.method() == 'PATCH') n++
      })
      await x.addInitScript(m => {
        if (m === 'deny')
          Object.defineProperty(window, 'localStorage', {
            get() {
              throw Error()
            }
          })
        if (m === 'quota')
          Storage.prototype.setItem = () => {
            throw Error()
          }
        if (m === 'bad') localStorage.library = '{'
      }, mode)
      await x.goto(link(key))
      await x.waitForSelector('#list .card:visible')
      await x.click('#list .card:visible button')
      await delay(120)
      assert.equal(n, 0)
      assert(await x.isHidden('#link'))
      assert.equal(x.url(), link(key))
      await x.close()
    }
    console.log('denied storage ok')
    const e = await page()
    await e.goto(base)
    await e.evaluate(
      ({ key, wing }) => {
        localStorage.libraryKey = key
        localStorage.library = JSON.stringify([wing])
        localStorage.libraryDirty = '1'
      },
      { key, wing }
    )
    await e.goto(base + '/library')
    await e.waitForSelector('#recover:enabled')
    await wait(key, [word, daily, coin, cat, chess])
    await e.click('#recover')
    await wait(key, [word, daily, coin, cat, chess, wing])
    console.log('legacy recovery ok')
    // Simulate a response lost after D1 committed. An independent later
    // removal must survive the retry of that same operation.
    const f = await page()
    await f.goto(base)
    await f.route(
      api,
      async r => {
        await r.fetch()
        await r.abort('failed')
      },
      { times: 1 }
    )
    await click(f, cat)
    await f.waitForSelector('#sync-retry')
    const otherKey = (await shelf(f)).active
    await wait(otherKey, [cat])
    const headers = { Authorization: 'Bearer ' + otherKey, 'Content-Type': 'application/json' }
    const change = async (revision, changes) => {
      const response = await fetch(api, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ revision, token: crypto.randomUUID(), changes })
      })
      assert.equal(response.status, 200)
    }
    await change(1, [
      [cat, false],
      [wing, true],
      ['retired/not-listed', true]
    ])
    await f.click('#sync-retry')
    await quiet(f)
    assert.equal((await saved(otherKey)).revision, 2)
    await f.goto(base + '/library')
    await f.waitForSelector('#unlisted')
    assert.equal(await f.locator('#list>.card:visible').count(), 1)
    assert.equal((await f.textContent('[data-lib-count]')).trim(), '(1)')
    await change(2, [[word, true]])
    await f.click('#sync-refresh')
    await f.waitForFunction(() => document.querySelectorAll('#list>.card:not([hidden])').length === 2)
    await f.click('#link > summary')
    assert.equal(await f.inputValue('#url'), link(otherKey))
    for (const width of [320, 375, 768, 1366]) {
      await f.setViewportSize({ width, height: 812 })
      assert.equal(await f.evaluate(() => document.body.scrollWidth), width)
    }
    const beforeDisconnect = await saved(otherKey)
    await f.click('#disconnect-panel summary')
    await f.click('#disconnect')
    await f.waitForSelector('#empty')
    assert.equal((await shelf(f)).active, null)
    assert.equal((await shelf(f)).books[otherKey], undefined)
    assert.deepEqual(await saved(otherKey), beforeDisconnect)
    await f.goto(link(otherKey))
    await f.waitForSelector('#list>.card:visible')
    assert.equal(await f.locator('#list>.card').count(), 2)
    console.log('lost response, unlisted IDs, link layout, disconnect and reopen ok')
    assert.deepEqual(errors, [])
    console.log('passed')
  } finally {
    await browser.close()
  }
})()
