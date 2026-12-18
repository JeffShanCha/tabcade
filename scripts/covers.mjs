import { createRequire } from 'node:module'
import { capture } from './cover-browser.mjs'
import { globSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { parse } from 'yaml'
import { download, imageURLs, thumbnail } from './cover-source.mjs'

const reviews = JSON.parse(readFileSync('editorial/reviews.json'))
const items = []
for (const file of globSync('games/*/*.yaml').sort()) {
  const id = file.slice(6, -5)
  if (id.endsWith('/developer') || reviews[id]?.decision === 'unlist') continue
  const game = parse(readFileSync(file, 'utf8'))
  if (!game.cover) items.push({ id, url: game.play_url, title: game.title })
}
const queue = JSON.parse(readFileSync('editorial/queue.json'))
for (const c of queue)
  if (c.game && !c.retry) items.push({ id: 'hn/' + c.id, url: c.game.play_url, title: c.game.title })

async function collect(item) {
  const { id, url } = item
  if (!/^[\w-]+\/[\w-]+$/.test(id)) throw Error('invalid ID ' + id)
  const file = '.cover-review/' + id
  mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true })
  if (existsSync(file + '.webp') && existsSync(file + '.json')) {
    const cached = JSON.parse(readFileSync(file + '.json'))
    if (cached.kind && cached.url === url) return
  }
  let error = 'no metadata'
  const save = async (bytes, source, kind) => {
    writeFileSync(file + '.webp', await thumbnail(bytes))
    writeFileSync(file + '.json', JSON.stringify({ ...item, kind, source }))
    console.log(kind, id)
  }
  try {
    const page = await download(url, 18000000)
    for (const src of imageURLs(page.body.toString(), page.url)) {
      try {
        const img = await download(src)
        return await save(img.body, img.url, 'metadata')
      } catch (e) {
        error = e.message
      }
    }
    if (browser) return await save(await capture(browser, page), page.url, 'screenshot')
  } catch (e) {
    error = e.message
  }
  writeFileSync(file + '.json', JSON.stringify({ ...item, error }))
  console.log('missing', id, error)
}

const browser = process.argv.includes('--screenshots')
  ? await createRequire(import.meta.url)('playwright').chromium.launch({
      chromiumSandbox: true,
      executablePath: process.env.CHROME_PATH,
      args: [
        '--disable-background-networking',
        '--disable-quic',
        '--force-webrtc-ip-handling-policy=disable_non_proxied_udp'
      ]
    })
  : null
try {
  await Promise.all(
    Array.from({ length: browser ? 2 : 6 }, async () => {
      while (items.length) {
        const item = items.shift()
        if (!process.argv.includes('--only') || process.argv.includes(item.id)) await collect(item)
      }
    })
  )
} finally {
  await browser?.close()
}
