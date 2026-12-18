import assert from 'node:assert/strict'
import test from 'node:test'
import sharp from 'sharp'
import { imageURLs, publicIPv4, thumbnail, download } from '../../scripts/cover-source.mjs'

test('cover candidates resolve against the final page, deduplicate and skip unsafe schemes', () => {
  assert.deepEqual(
    imageURLs(
      `<meta property="og:image" content="../game.png?a=1&amp;b=2">
    <meta name="twitter:image" content="https://example.org/game.png?a=1&amp;b=2">
    <meta name="twitter:image:src" content="//cdn.example.org/poster.jpg">
    <meta property="og:image" content="file:///tmp/cover.png">`,
      'https://example.org/game/play'
    ),
    ['https://example.org/game.png?a=1&b=2', 'https://cdn.example.org/poster.jpg']
  )
})

test('cover collection excludes local and private addresses', async () => {
  for (const host of [
    '127.0.0.1',
    '192.168.2.1',
    '169.254.169.254',
    '100.96.0.1',
    '172.16.1.2',
    '10.1.2.3',
    '::1'
  ])
    assert.equal(publicIPv4(host), false)
  assert.equal(publicIPv4('1.1.1.1'), true)
  for (const url of ['file:///etc/hosts', 'https://127.1', 'https://example.org:8080', 'https://[::1]/'])
    await assert.rejects(download(url))
})

test('blank and tiny covers are excluded, approved format is 16:9 WebP', async () => {
  const blank = await sharp({ create: { width: 640, height: 360, channels: 3, background: 'black' } })
    .png()
    .toBuffer()
  await assert.rejects(thumbnail(blank), /low detail/)
  await assert.rejects(thumbnail(await sharp(blank).resize(120).png().toBuffer()), /small/)
  const image = await thumbnail(await sharp('games/vnglst/lumberjack.webp').png().toBuffer())
  const { format, width, height } = await sharp(image).metadata()
  assert.deepEqual([format, width, height], ['webp', 800, 450])
})

test('each editorial design has a matching manifest and a full 16:9 WebP', async () => {
  const { readFileSync, existsSync } = await import('node:fs')
  const designs = JSON.parse(readFileSync('editorial/artwork.json', 'utf8'))
  for (const [id, [title, symbols]] of Object.entries(designs) as [string, [string, string]][]) {
    assert.ok(existsSync('games/' + id + '.yaml'), id)
    assert.ok(title && Array.from(symbols).length === 2, id)
    const { width, height, format } = await sharp('src/assets/indie/' + id + '.webp').metadata()
    assert.deepEqual([width, height, format], [800, 450, 'webp'], id)
  }
})
