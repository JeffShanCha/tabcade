import { download } from './cover-source.mjs'

export async function capture(browser, document) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    serviceWorkers: 'block',
    acceptDownloads: false
  })
  try {
    const page = await context.newPage()
    let requests = 0,
      total = 0
    await context.routeWebSocket(/.*/, ws => ws.close())
    await context.route('**/*', async route => {
      const req = route.request()
      try {
        if (
          req.method() !== 'GET' ||
          ++requests > 90 ||
          total > 25000000 ||
          !['document', 'script', 'stylesheet', 'font', 'image', 'fetch', 'xhr'].includes(req.resourceType())
        )
          throw Error('blocked')
        const file = req.url() === document.url ? document : await download(req.url())
        total += file.body.length
        const headers = {}
        for (const k of ['content-type', 'access-control-allow-origin', 'content-security-policy'])
          if (file.headers[k]) headers[k] = file.headers[k]
        await route.fulfill({ headers, body: file.body })
      } catch {
        await route.abort().catch(() => {})
      }
    })
    await page.goto(document.url, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForLoadState('load', { timeout: 5000 }).catch(() => {})
    await page.waitForTimeout(process.argv.includes('--slow') ? 12000 : 3800)
    const text = await page.locator('body').innerText({ timeout: 15000 })
    if (
      /verify you are human|checking your browser|access denied|^loading[.…\s%\d]*$|404 not found|domain registration has expired|something went wrong. please try again|enable javascript to run/i.test(
        text.trim()
      )
    )
      throw Error('loading or blocked')
    return await page.screenshot({ timeout: 20000 })
  } finally {
    await context.close()
  }
}
