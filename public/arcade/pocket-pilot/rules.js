import { cities } from './cities.js'

export const rad = Math.PI / 180
export function vector([, , , lon, lat]) {
  const radius = Math.cos(lat * rad)
  return [radius * Math.sin(lon * rad), Math.sin(lat * rad), radius * Math.cos(lon * rad)]
}
export function distance(a, b) {
  const [x, y, z] = vector(a),
    [u, v, w] = vector(b)
  return Math.round(6371 * Math.acos(Math.max(-1, Math.min(1, x * u + y * v + z * w))))
}

// Both players always depart from the correct city on the previous leg.
// Narrow the distance gap as they go, with a margin for coordinate rounding.
export function flights(day) {
  const ordinal = Date.parse(day + 'T00:00:00Z') / 86400000
  let seed = Math.imul(ordinal, 0x9e3779b1)
  const pick = list => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return list[Math.floor((seed / 2 ** 32) * list.length)]
  }
  // 37 and 99 are coprime. Each city gets one departure per 99-day cycle.
  const first = (ordinal * 37) % cities.length
  let from = cities[(first + cities.length) % cities.length]
  const used = new Set([from])
  return [6500, 4400, 2800, 1500, 650].map(gap => {
    const destinations = cities
      .filter(city => !used.has(city))
      .map(city => ({ city, km: distance(from, city) }))
      .filter(stop => stop.km >= 500 && stop.km <= 15500)
    const candidates = []
    for (const a of destinations)
      for (const b of destinations) {
        if (b.km <= a.km + 350 || a.km > 10000) continue
        candidates.push({ a, b, delta: Math.abs(b.km - a.km - gap) })
      }
    candidates.sort((a, b) => a.delta - b.delta)
    const { a, b } = pick(candidates.slice(0, 40))
    const correct = pick([0, 1])
    const leg = { from, choices: correct ? [b, a] : [a, b], correct }
    used.add(a.city)
    used.add(b.city)
    from = a.city
    return leg
  })
}

export function validGuesses(guesses) {
  return Array.isArray(guesses) && guesses.length <= 5 && guesses.every(choice => choice === 0 || choice === 1)
}
