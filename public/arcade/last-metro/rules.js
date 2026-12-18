// One shared timetable per date. First draw a complete journey, then open
// every street between neighbouring stations to create alternate routes.
function randomFor(seed) {
  let state = 2166136261
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619)
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function adjacent(a, b, size) {
  return Math.abs((a % size) - (b % size)) + Math.abs(Math.floor(a / size) - Math.floor(b / size)) === 1
}

export function timetable(day, round) {
  const size = 4 + round
  const count = [12, 18, 25][round]
  const random = randomFor(day + '/' + round)
  const cells = Array.from({ length: size * size }, (_, i) => i)
  const streets = cells.map(a => cells.filter(b => adjacent(a, b, size)))
  const jump = round ? Math.floor(count / 2) : -1
  const route = []
  // Bound the search on unlucky starts. A serpentine route always fits.
  let budget = 5000
  function draw() {
    if (route.length === count) return true
    if (--budget < 0) return false
    const last = route.at(-1)
    const choices = !route.length
      ? cells
      : route.length === jump
        ? cells.filter(x => !streets[last].includes(x))
        : streets[last]
    const free = choices.filter(x => !route.includes(x))
    while (free.length) {
      route.push(free.splice(Math.floor(random() * free.length), 1)[0])
      if (draw()) return true
      route.pop()
    }
    return false
  }
  if (!draw()) {
    const snake = cells.map(i => (Math.floor(i / size) % 2 ? i + size - 1 - 2 * (i % size) : i))
    route.push(...snake.slice(0, count))
    if (round) route.splice(jump, count - jump, ...snake.slice(jump, count).reverse())
  }
  const links = streets.map(neighbours => neighbours.filter(x => route.includes(x)))
  const tunnel = round ? route.slice(jump - 1, jump + 1) : []
  return { size, route, links, tunnel, start: route[0], end: route.at(-1) }
}

export function move(map, path, station) {
  if (!map.links[path.at(-1)].includes(station) || path.includes(station)) return null
  if (station === map.end && path.length !== map.route.length - 1) return null
  const next = [...path, station]
  if (map.tunnel.includes(station)) next.push(map.tunnel.find(id => id !== station))
  return next
}

export function undo(map, path) {
  if (path.length === 1) return path
  return path.slice(0, map.tunnel.includes(path.at(-1)) ? -2 : -1)
}

// A hint follows any solution still possible, including reverse tunnel use.
export function hint(map, path) {
  const dead = new Set()
  function search(p, mask) {
    if (p.length === map.route.length) return map.end
    const last = p.at(-1)
    const key = mask * 64 + last
    if (dead.has(key)) return null
    for (const id of map.links[last]) {
      const next = move(map, p, id)
      if (!next) continue
      let visited = mask
      for (let i = p.length; i < next.length; i++) visited += 2 ** next[i]
      if (search(next, visited) !== null) return id
    }
    dead.add(key)
    return null
  }
  return search(
    path,
    path.reduce((sum, id) => sum + 2 ** id, 0)
  )
}

export function restore(maps, data) {
  const fresh = { round: 0, path: [maps[0].start], hints: [0, 0, 0] }
  if (
    !data ||
    !Number.isInteger(data.round) ||
    !maps[data.round] ||
    !Array.isArray(data.hints) ||
    data.hints.length !== maps.length ||
    !data.hints.every(n => Number.isSafeInteger(n) && n >= 0) ||
    !Array.isArray(data.path)
  )
    return fresh
  const map = maps[data.round]
  let path = [map.start]
  while (path.length < data.path.length) {
    path = move(map, path, data.path[path.length])
    if (!path) return fresh
  }
  if (path.length !== data.path.length || path.some((x, i) => data.path[i] !== x)) return fresh
  return { round: data.round, hints: data.hints, path }
}
