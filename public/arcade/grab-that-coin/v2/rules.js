import { TABLE, SCALE, legalShot, launch } from '../physics.js'

export const TEE = TABLE.ball,
  WIDTH = TABLE.width,
  HEIGHT = TABLE.height
export const SPRING = 16,
  COIN = 11,
  WALL = 4,
  GRID = 4
const S = SCALE,
  BALL = TEE.r,
  MAX_TICKS = 235
const halves = [
  [40, 0],
  [28, 28],
  [0, 40],
  [28, -28]
]
const sq = n => n * n
const length2 = (a, b) => sq(a.x - b.x) + sq(a.y - b.y)
export function segment(wall) {
  const [dx, dy] = halves[wall.angle]
  return [
    { x: wall.x - dx, y: wall.y - dy },
    { x: wall.x + dx, y: wall.y + dy }
  ]
}

function nearest(p, a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
  return { x: a.x + t * dx, y: a.y + t * dy }
}
function cross(a, b, p) {
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
}
function wallsTooClose([a, b], [c, d]) {
  if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true
  return [
    [a, c, d],
    [b, c, d],
    [c, a, b],
    [d, a, b]
  ].some(([p, u, v]) => length2(p, nearest(p, u, v)) < sq(WALL * 2 + 4))
}

// Project wall endpoints onto the fan of directions from the tee to *any* winning contact.
// Only count segments wholly in front of the coin's near edge. Joining the angular
// intervals also accepts two walls that together screen the coin.
export function blocksDirect(table) {
  const dx = table.coin.x - TEE.x,
    dy = table.coin.y - TEE.y,
    distance2 = dx * dx + dy * dy
  const radius = COIN + BALL + 1 // one pixel of clearance for fixed-point rounding
  if (distance2 <= radius * radius) return false
  const intervals = []
  for (const wall of table.walls) {
    const ends = segment(wall).map(p => {
      const x = p.x - TEE.x,
        y = p.y - TEE.y,
        dot = x * dx + y * dy,
        remaining = distance2 - dot
      if (dot <= 0 || remaining <= 0 || remaining * remaining <= radius * radius * distance2) return null
      return (dx * y - dy * x) / dot
    })
    if (ends.every(n => n !== null)) intervals.push(ends.sort((a, b) => a - b))
  }
  const tangentSquared = (radius * radius) / (distance2 - radius * radius)
  let end = null
  for (const [lo, hi] of intervals.sort((a, b) => a[0] - b[0])) {
    if (hi < 0 && hi * hi > tangentSquared) continue
    if (end === null) {
      if (lo >= 0 || lo * lo < tangentSquared) continue
    } else if (lo > end) break
    end = end === null ? hi : Math.max(end, hi)
    if (end > 0 && end * end >= tangentSquared) return true
  }
  return false
}
const inside = (p, margin) =>
  p.x >= margin && p.x <= WIDTH - margin && p.y >= margin && p.y <= HEIGHT - margin
const onGrid = p =>
  p && Number.isInteger(p.x) && Number.isInteger(p.y) && p.x % GRID === 0 && p.y % GRID === 0
export function layoutError(table) {
  const { coin, spring, walls } = table
  if (!onGrid(coin) || !onGrid(spring) || !inside(coin, 18) || !inside(spring, 26)) return 'bounds'
  if (
    length2(coin, TEE) < sq(75) ||
    length2(spring, TEE) < sq(BALL + SPRING + 6) ||
    length2(coin, spring) < sq(COIN + SPRING + 6)
  )
    return 'pieces'
  if (!Array.isArray(walls) || walls.length > 3) return 'count'
  const segments = []
  for (const w of walls) {
    if (!onGrid(w) || !Number.isInteger(w.angle) || !halves[w.angle]) return 'bounds'
    const [a, b] = segment(w)
    if (!inside(a, WALL + 4) || !inside(b, WALL + 4)) return 'bounds'
    for (const [p, r] of [
      [TEE, BALL],
      [coin, COIN],
      [spring, SPRING]
    ]) {
      if (length2(p, nearest(p, a, b)) < sq(r + WALL + 4)) return 'pieces'
    }
    if (segments.some(s => wallsTooClose(s, [a, b]))) return 'pieces'
    segments.push([a, b])
  }
  return blocksDirect(table) ? null : 'straight'
}

function rebound(s, dx, dy, spring) {
  const norm = dx * dx + dy * dy,
    dot = s.vx * dx + s.vy * dy
  if (!norm || dot >= 0) return
  const factor = spring ? 2.12 : 1.96
  s.vx -= Math.round((factor * dot * dx) / norm)
  s.vy -= Math.round((factor * dot * dy) / norm)
  s.vx = Math.max(-280, Math.min(280, s.vx))
  s.vy = Math.max(-280, Math.min(280, s.vy))
  s.hits++
}
function rail(s, axis, span) {
  const pos = s[axis],
    low = BALL * S,
    high = (span - BALL) * S
  if (pos >= low && pos <= high) return
  s[axis] = 2 * (pos < low ? low : high) - pos
  const v = axis === 'x' ? 'vx' : 'vy'
  s[v] = -Math.trunc((s[v] * 31) / 32)
  s.hits++
}
export function prepare(table) {
  return { ...table, segments: table.walls.map(w => segment(w).map(p => ({ x: p.x * S, y: p.y * S }))) }
}
export function step(s, t) {
  if (s.result !== 'moving') return
  s.tick++
  // Keep the heading between contacts. Two substeps keep the fastest ball inside a collider.
  const speed = MAX_TICKS - s.tick
  for (let part = 0; part < 2; part++) {
    s.x += Math.round((s.vx * speed) / (2 * MAX_TICKS))
    s.y += Math.round((s.vy * speed) / (2 * MAX_TICKS))
    rail(s, 'x', WIDTH)
    rail(s, 'y', HEIGHT)
    for (const [a, b] of t.segments) {
      const p = nearest(s, a, b),
        dx = s.x - p.x,
        dy = s.y - p.y
      if (dx * dx + dy * dy <= sq((BALL + WALL) * S)) rebound(s, dx, dy, false)
    }
    const dx = s.x - t.spring.x * S,
      dy = s.y - t.spring.y * S
    if (dx * dx + dy * dy <= sq((BALL + SPRING) * S)) rebound(s, dx, dy, true)
    if (sq(s.x - t.coin.x * S) + sq(s.y - t.coin.y * S) <= sq((BALL + COIN) * S)) {
      s.result = s.hits ? 'won' : 'miss'
      return
    }
  }
  if (s.tick >= MAX_TICKS || (!s.vx && !s.vy)) s.result = 'miss'
}
export function replay(prepared, shot) {
  const s = launch(shot)
  while (s.result === 'moving') step(s, prepared)
  return s
}

// Every valid V2 link fits in the original player's 32-character fragment limit.
export function encode(table, shot) {
  const bytes = [table.coin.x / GRID, table.coin.y / GRID, table.spring.x / GRID, table.spring.y / GRID]
  for (const w of table.walls) {
    bytes.push(w.x / GRID + ((w.angle & 1) << 7), w.y / GRID + ((w.angle >> 1) << 7))
  }
  for (const n of [shot.vx, shot.vy]) bytes.push((n + 256) >> 8, (n + 256) & 255)
  return (
    '#2.' +
    btoa(String.fromCharCode(...bytes))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
  )
}
export function decode(hash) {
  return verifyShot(hash)?.table ?? null
}

// The duel score comes exclusively from replaying a legal shot at the fixed physics rate.
export function verifyShot(hash) {
  if (typeof hash !== 'string' || hash.length > 22) return null
  if (!/^#2\.[a-zA-Z0-9_-]{14,19}$/.test(hash)) return null
  let bytes
  try {
    bytes = Uint8Array.from(atob(hash.slice(3).replaceAll('-', '+').replaceAll('_', '/')), c =>
      c.charCodeAt(0)
    )
  } catch {
    return null
  }
  if (![10, 12, 14].includes(bytes.length)) return null
  const n = bytes.length - 4
  const point = i => ({ x: (bytes[i] & 127) * GRID, y: (bytes[i + 1] & 127) * GRID })
  const table = { coin: point(0), spring: point(2), walls: [] }
  for (let i = 4; i < n; i += 2)
    table.walls.push({ ...point(i), angle: (bytes[i] >> 7) + 2 * (bytes[i + 1] >> 7) })
  const shot = { vx: 256 * bytes[n] + bytes[n + 1] - 256, vy: 256 * bytes[n + 2] + bytes[n + 3] - 256 }
  if (!legalShot(shot) || layoutError(table) || encode(table, shot) !== hash) return null
  const result = replay(prepare(table), shot)
  return result.result === 'won' ? { table, shot, ticks: result.tick } : null
}

// Wall order and shot direction must not create duplicate gallery entries.
export function layoutKey({ coin, spring, walls }) {
  return [coin.x, coin.y, spring.x, spring.y, ...walls.map(w => [w.x, w.y, w.angle].join(',')).sort()].join(
    '/'
  )
}
