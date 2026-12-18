// Run after Astro. Check the actual files users and crawlers will receive.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const read = path => readFileSync('dist/' + path, 'utf8')
const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1])
const indexed = new Set(urls)
assert.ok(indexed.size && indexed.size === urls.length)
const paths = new Set()
let partners = 0,
  ads = 0
for (const file of readdirSync('dist', { recursive: true })) {
  if (!file.endsWith('.html') || file.startsWith('arcade/')) continue
  const html = read(file)
  const path = file === 'index.html' ? '/' : '/' + file.slice(0, -5)
  const canonical = 'https://tabcade.app' + path
  const noindex = html.includes('name="robots" content="noindex"')
  const en = path.replace(/^\/pt(?=\/|$)/, '') || '/'
  const pt = en === '/' ? '/pt' : '/pt' + en
  if (en === '/indies') {
    assert.ok(noindex && html.includes('url=/?indie'))
    continue
  }
  if (en === '/404') assert.ok(noindex)
  assert.ok(html.includes('rel="canonical" href="' + canonical + '"'), file)
  assert.ok(html.includes('<html lang="' + (path === pt ? 'pt-BR' : 'en') + '"'), file)
  for (const [lang, target] of [
    ['en', en],
    ['pt-BR', pt],
    ['x-default', en]
  ]) {
    assert.ok(html.includes('hreflang="' + lang + '" href="https://tabcade.app' + target + '"'), file)
  }
  assert.equal(indexed.delete(canonical), !noindex, file)
  if (en === '/library') {
    assert.ok(noindex)
    const entries = JSON.parse(html.match(/<script[^>]*id="library-index"[^>]*>(.*?)<\/script>/s)[1])
    const ids = entries.map(entry => entry[0])
    assert.deepEqual(ids, html.match(/data-catalog-ids="([^"]+)"/)[1].split(' '))
    assert.equal(new Set(ids).size, ids.length)
    for (const id of ids) assert.match(id, /^[a-z0-9-]{1,60}\/[a-z0-9-]{1,80}$/)
    for (const [, , href, , src] of entries) {
      paths.add(href)
      if (src) paths.add(src)
    }
  }
  const partner = html.match(/<iframe[^>]*src="(https:\/\/playgama.com\/export\/[^"]+)"/)
  if (partner) {
    partners++
    if (process.env.PUBLIC_PLAYGAMA_CLID)
      assert.equal(new URL(partner[1]).searchParams.get('clid'), process.env.PUBLIC_PLAYGAMA_CLID)
  }
  if (html.includes('pagead2.googlesyndication.com')) {
    ads++
    assert.ok(en === '/' || (en.startsWith('/play/') && html.includes('data-local') && !partner), file)
  }
  for (const [, link] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g))
    paths.add(new URL(link, canonical).pathname)
}
assert.equal(indexed.size, 0, 'Unknown sitemap destinations')
for (const path of paths)
  assert.ok(
    ['', '.html', '/index.html'].some(suffix => existsSync('dist' + path + suffix)),
    path
  )
console.log(
  urls.length,
  'sitemap URLs,',
  paths.size,
  'internal paths,',
  partners,
  'Playgama embeds,',
  ads,
  'pages with AdSense'
)
