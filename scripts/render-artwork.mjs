// Offline artist tool. Supply the assets/svg folder from jdecked/twemoji v15.1.0.
// Only the rendered editorial artwork is used at build time.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
const artwork = JSON.parse(readFileSync('editorial/artwork.json'))
const icons = process.argv[2]
if (!icons) throw Error('Pass the Twemoji SVG directory')
const font = readFileSync('public/fonts/bricolage.woff2').toString('base64')
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const page = await browser.newPage()
  await page.setContent(
    '<style>@font-face{font-family:display;src:url(data:font/woff2;base64,' +
      font +
      ') format("woff2");font-weight:200 800}</style><canvas width="800" height="450"></canvas>'
  )
  await page.evaluate(() => document.fonts.load('800 80px display').then(() => true))
  for (const [id, [title, symbols]] of Object.entries(artwork)) {
    if (!/^[\w-]+\/[\w-]+$/.test(id)) throw Error(id)
    const sprites = Array.from(
      symbols,
      s =>
        'data:image/svg+xml;base64,' +
        readFileSync(icons + '/' + s.codePointAt(0).toString(16) + '.svg').toString('base64')
    )
    const result = await page.evaluate(
      async ({ id, title, sprites }) => {
        const canvas = document.querySelector('canvas'),
          c = canvas.getContext('2d')
        let seed = Array.from(id).reduce((n, s) => Math.imul(n ^ s.charCodeAt(0), 16777619), 2166136261) >>> 0
        const pick = n => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return Math.floor((n * seed) / 4294967296)
        }
        const [dark, mid, light, accent] = [
          ['191341', '673fc5', 'ff7b91', 'ffe077'],
          ['072640', '007683', '6fe5a9', 'ffeb80'],
          ['33163f', 'ac275e', 'ff8841', 'ffe8a7'],
          ['0d1a43', '1654b7', '52cfef', '8dffed'],
          ['1d193d', '803176', 'fc647c', 'ffdb57'],
          ['201842', '3939a0', '41d0cf', 'acffdf'],
          ['122433', '2b6952', 'b3d945', 'ffea71'],
          ['371a2a', 'a13f2a', 'ffb332', 'fff0ab'],
          ['231542', '492496', 'cd77fc', '83ffff']
        ][pick(9)].map(x => '#' + x)
        const mode = pick(4),
          center = mode === 2,
          flip = mode === 1
        const x = center ? 400 : flip ? 202 : 601,
          y = center ? 152 : 220
        const sky = c.createRadialGradient(x, y, 18, x, y, center ? 480 : 625)
        sky.addColorStop(0, light)
        sky.addColorStop(0.49, mid)
        sky.addColorStop(1, dark)
        c.fillStyle = sky
        c.fillRect(0, 0, 800, 450)
        const pattern = pick(5)
        c.save()
        c.translate(x, y)
        c.fillStyle = c.strokeStyle = accent
        c.globalAlpha = 0.14
        for (let i = 0; i < 25; i++) {
          if (pattern === 0) {
            c.rotate((Math.PI * 2) / 25)
            c.beginPath()
            c.moveTo(0, 0)
            c.lineTo(960, 0)
            c.lineTo(960, 98)
            c.fill()
          }
          if (pattern === 1) {
            c.lineWidth = 8
            c.beginPath()
            c.arc(0, 0, 95 + i * 42, 0, Math.PI * 2)
            c.stroke()
          }
          if (pattern === 2) {
            c.fillRect(-800, pick(480) - 240, pick(1600), pick(16) + 2)
          }
          if (pattern === 3) {
            c.rotate(0.026)
            c.strokeRect(-95 - i * 25, -95 - i * 25, 190 + i * 50, 190 + i * 50)
          }
          if (pattern === 4) {
            for (let j = -8; j < 9; j++) {
              c.beginPath()
              c.arc((i - 16) * 41, j * 41, pick(7) + 2, 0, Math.PI * 2)
              c.fill()
            }
          }
        }
        c.restore()
        const stars = pick(13) + 10
        for (let i = 0; i < stars; i++) {
          const a = pick(800),
            b = pick(450),
            s = pick(10) + 4
          c.fillStyle = i % 2 ? accent : '#ffffff'
          c.globalAlpha = 0.25 + pick(7) / 10
          c.beginPath()
          c.moveTo(a, b - s)
          c.lineTo(a + s * 0.26, b - s * 0.22)
          c.lineTo(a + s, b)
          c.lineTo(a + s * 0.22, b + s * 0.24)
          c.lineTo(a, b + s)
          c.lineTo(a - s * 0.22, b + s * 0.24)
          c.lineTo(a - s, b)
          c.lineTo(a - s * 0.22, b - s * 0.24)
          c.fill()
        }
        c.globalAlpha = 1
        const [hero, side] = await Promise.all(
          sprites.map(async src => {
            const img = new Image(640, 640)
            img.src = src
            await img.decode()
            return img
          })
        )
        function sticker(img, x, y, size, angle) {
          c.save()
          c.translate(x, y)
          c.rotate(angle)
          c.shadowColor = dark
          c.shadowBlur = 18
          c.shadowOffsetY = 16
          c.drawImage(img, -size / 2, -size / 2, size, size)
          c.restore()
        }
        sticker(hero, x, y, center ? 252 : 303, (pick(28) - 14) / 90)
        const direction = flip ? -1 : 1
        sticker(
          side,
          x + direction * (center ? 135 : 100),
          y + (center ? 52 : pick(2) ? 101 : -90),
          center ? 126 : 143,
          direction * 0.23
        )
        const max = center ? 715 : 395
        const font = size => '800 ' + size + 'px display'
        const words = title.split(' ')
        let lines = []
        for (let size = center ? 88 : 105; size >= 28; size -= 2) {
          c.font = font(size)
          c.letterSpacing = '-2px'
          lines = ['']
          for (const word of words) {
            const last = lines.at(-1),
              next = last ? last + ' ' + word : word
            if (last && c.measureText(next).width > max) lines.push(word)
            else lines[lines.length - 1] = next
          }
          if (
            lines.length <= (center ? 2 : 3) &&
            lines.every(t => c.measureText(t).width <= max) &&
            size * lines.length <= (center ? 143 : 286)
          ) {
            c.textBaseline = 'middle'
            c.textAlign = center ? 'center' : 'left'
            c.lineJoin = 'round'
            for (const [i, line] of lines.entries()) {
              const tx = center ? 400 : flip ? 382 : 34,
                ty = (center ? 359 : 224) + (i - (lines.length - 1) / 2) * size * 0.97
              c.strokeStyle = dark
              c.lineWidth = size * 0.15
              c.strokeText(line, tx, ty + 5)
              c.strokeText(line, tx, ty)
              c.fillStyle = i === lines.length - 1 && i !== 0 ? accent : '#fffbee'
              c.fillText(line, tx, ty)
            }
            return canvas.toDataURL('image/webp', 0.87).split(',')[1]
          }
        }
      },
      { id, title, sprites }
    )
    if (!result) throw Error('Title overflow ' + id)
    mkdirSync('src/assets/indie/' + id.split('/')[0], { recursive: true })
    writeFileSync('src/assets/indie/' + id + '.webp', Buffer.from(result, 'base64'))
  }
} finally {
  await browser.close()
}
