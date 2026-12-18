// Local-only editorial tool. Nothing under editorial/ is served by Astro.
import { createServer } from 'node:http'
import { mkdirSync, copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync, renameSync } from 'node:fs'
import { parse } from 'yaml'
import { manifest, reviewReason } from './curation.mjs'

const host = '127.0.0.1:4491'
const read = name => JSON.parse(readFileSync('editorial/' + name + '.json', 'utf8'))
function write(name, data) {
  const file = 'editorial/' + name + '.json'
  writeFileSync(file + '.tmp', JSON.stringify(data, null, 2) + '\n')
  renameSync(file + '.tmp', file)
}
function cover(item) {
  if (!/^[\w-]+\/[\w-]+$/.test(item.id)) return
  const path = '.cover-review/' + item.id
  if (item.installed) return { kind: 'installed', source: item.credit }
  if (!existsSync(path + '.json')) return
  try {
    const record = JSON.parse(readFileSync(path + '.json'))
    if (record.url !== item.url) return
    if (record.kind && existsSync(path + '.webp'))
      return { kind: record.kind, source: record.source, hidden: !!record.hidden }
    return { error: record.error?.split('\n')[0] }
  } catch {
    return
  }
}
function items() {
  const list = read('queue')
    .filter(c => !c.retry)
    .map(c => ({
      id: 'hn/' + c.id,
      title: c.game?.title || c.title,
      url: c.game?.play_url || c.url,
      reason: c.reason,
      detail: c.game?.description || '',
      approve: !!c.game,
      pending: true
    }))
  for (const dev of readdirSync('games')) {
    for (const file of readdirSync('games/' + dev).filter(f => f.endsWith('.yaml') && f !== 'developer.yaml')) {
      const g = parse(readFileSync('games/' + dev + '/' + file, 'utf8'))
      const reason = reviewReason(g.title, g.description)
      list.push({
        id: dev + '/' + file.slice(0, -5),
        title: g.title,
        installed: g.cover === file.slice(0, -5) + '.webp',
        credit: g.coverSource,
        url: g.play_url,
        detail: g.description,
        reason: reason.startsWith('Possível') ? reason : '',
        approve: true
      })
    }
  }
  const reviews = read('reviews')
  return list
    .map(i => ({ ...i, cover: cover(i), review: reviews[i.id] }))
    .sort(
      (a, b) =>
        Number(!!a.review) - Number(!!b.review) ||
        Number(!!b.pending) - Number(!!a.pending) ||
        Number(!!b.reason) - Number(!!a.reason)
    )
}

createServer(async (req, res) => {
  const send = (code, body) => {
    res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify(body))
  }
  if (req.headers.host !== host) return send(403, 'local only')
  if (req.url === '/' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer'
    })
    return res.end(readFileSync('scripts/curate.html'))
  }
  if (req.method === 'GET' && req.url === '/capas') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer'
    })
    return res.end(readFileSync('scripts/covers.html'))
  }
  const match = /^\/covers\/([\w-]+\/[\w-]+)\.webp$/.exec(req.url)
  if (req.method === 'GET' && match) {
    const dir = existsSync('games/' + match[1] + '.webp') ? 'games' : '.cover-review'
    const path = dir + '/' + match[1] + '.webp'
    if (!existsSync(path)) return send(404, 'Sem capa')
    res.writeHead(200, {
      'Content-Type': 'image/webp',
      'Cache-Control': 'no-store',
      'Cross-Origin-Resource-Policy': 'same-origin'
    })
    return res.end(readFileSync(path))
  }
  const toggle = /^\/covers\/([\w-]+\/[\w-]+)\/(hide|restore)$/.exec(req.url)
  if (toggle && req.method === 'POST' && req.headers.origin === 'http://' + host) {
    const record = '.cover-review/' + toggle[1] + '.json'
    if (!existsSync(record)) return send(404, 'Sem coleta')
    const data = JSON.parse(readFileSync(record))
    data.hidden = toggle[2] === 'hide'
    writeFileSync(record, JSON.stringify(data))
    return send(200, 'Seleção atualizada')
  }
  if (req.url === '/items' && req.method === 'GET') return send(200, items())
  if (
    req.url !== '/review' ||
    req.method !== 'POST' ||
    req.headers.origin !== 'http://' + host ||
    req.headers['content-type'] !== 'application/json'
  )
    return send(403, 'local only')
  try {
    let body = ''
    for await (const chunk of req) {
      body += chunk
      if (body.length > 4096) return send(413, 'too large')
    }
    const { id, ratings, decision, notes } = JSON.parse(body)
    const all = items(),
      item = all.find(i => i.id === id)
    if (
      !item ||
      !['approve', 'feature', 'reject', 'unlist'].includes(decision) ||
      (decision === 'unlist' && item.pending) ||
      typeof notes !== 'string' ||
      !Array.isArray(ratings) ||
      ratings.length !== 7 ||
      ratings.some(r => !Number.isInteger(r) || r < 0 || r > 5)
    )
      return send(400, 'Dados inválidos')
    const score = ratings.reduce((sum, r, i) => sum + r * [5, 4, 3, 3, 2, 2, 1][i], 0)
    if ((decision === 'feature' && score < 80) || (decision !== 'reject' && !item.approve))
      return send(400, 'Confira a nota e a disponibilidade.')
    const reviews = read('reviews')
    let target = id
    if (item.pending) {
      const queue = read('queue')
      const match = queue.find(c => 'hn/' + c.id === id)
      if (decision !== 'reject') {
        if (all.some(i => !i.pending && i.url.replace(/\/+$/, '') === item.url.replace(/\/+$/, '')))
          return send(409, 'Já cadastrado.')
        target = manifest(match)
        // A pending cover follows the game into private review, never into games/.
        if (item.cover?.kind) {
          const dir = '.cover-review/'
          mkdirSync(dir + target.split('/')[0], { recursive: true })
          const record = JSON.parse(readFileSync(dir + id + '.json'))
          copyFileSync(dir + id + '.webp', dir + target + '.webp')
          writeFileSync(dir + target + '.json', JSON.stringify({ ...record, id: target }))
        }
      }
      write(
        'queue',
        queue.filter(c => c !== match)
      )
    }
    reviews[target] = { decision, score, ratings, notes, reviewed: new Date().toISOString().slice(0, 10) }
    write('reviews', reviews)
    send(200, 'Decisão salva no repositório local.')
  } catch {
    send(400, 'Falha ao gravar. Confira os arquivos locais.')
  }
}).listen(4491, '127.0.0.1', () => console.log('http://' + host))
