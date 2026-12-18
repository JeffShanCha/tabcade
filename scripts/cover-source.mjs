import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import { get } from 'node:https'
import { parse } from 'ultrahtml'
import { querySelectorAll } from 'ultrahtml/selector'
import { decodeHTML } from 'entities'
import sharp from 'sharp'

export function publicIPv4(ip) {
  const [a, b, c] = ip.split('.').map(Number)
  return (
    isIP(ip) === 4 &&
    a > 0 &&
    a < 224 &&
    ![10, 127].includes(a) &&
    !(a === 100 && b >= 64 && b <= 127) &&
    !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && [0, 168, 88].includes(b)) &&
    !(a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) &&
    !(a === 203 && b === 0 && c === 113)
  )
}

// Pin each connection to the checked address, including redirects and browser assets.
export async function download(input, limit = 8000000, hops = 4) {
  const url = new URL(input)
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    url.hostname.startsWith('[') ||
    isIP(url.hostname)
  )
    throw Error('unsupported URL')
  const { address } = await lookup(url.hostname, { family: 4 })
  if (!publicIPv4(address)) throw Error('non-public address')
  const response = await new Promise((resolve, reject) => {
    get(
      url,
      {
        family: 4,
        agent: false,
        signal: AbortSignal.timeout(limit > 10000000 ? 45000 : 10000),
        lookup: (_, opts, cb) => cb(null, address, 4),
        headers: { 'user-agent': 'Tabcade-CoverReview/1.0 (+https://tabcade.app)' }
      },
      resolve
    ).on('error', reject)
  })
  const { headers, statusCode: status } = response
  if (status >= 300 && status < 400 && headers.location && hops) {
    response.destroy()
    return download(new URL(headers.location, url), limit, hops - 1)
  }
  if (status !== 200) {
    response.destroy()
    throw Error('HTTP ' + status)
  }
  const chunks = []
  let size = 0
  for await (const chunk of response) {
    if ((size += chunk.length) > limit) throw Error('size limit')
    chunks.push(chunk)
  }
  return { url: url.href, body: Buffer.concat(chunks), headers }
}

export function imageURLs(html, url) {
  const result = new Set()
  for (const { attributes: a } of querySelectorAll(parse(html), 'meta')) {
    if (!/^(og:image(:url|:secure_url)?|twitter:image(:src)?)$/i.test(a.property || a.name) || !a.content) continue
    try {
      const u = new URL(decodeHTML(a.content), url)
      if (u.protocol === 'https:') result.add(u.href)
    } catch {}
  }
  return [...result].slice(0, 3)
}

export async function thumbnail(data) {
  const image = sharp(data, { limitInputPixels: 24000000 })
  const { width, height, format } = await image.metadata()
  if (!['jpeg', 'png', 'webp', 'gif', 'avif', 'heif'].includes(format) || width < 320 || height < 170)
    throw Error('small or unsupported image')
  const preview = await image
    .rotate()
    .resize(800, 450, { fit: 'contain', background: '#19142e' })
    .webp({ quality: 82 })
    .toBuffer()
  const { entropy } = await sharp(preview).stats()
  if (entropy < 0.7) throw Error('low detail')
  return preview
}
