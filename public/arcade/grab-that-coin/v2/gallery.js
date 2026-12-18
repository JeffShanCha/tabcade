import { decode } from './rules.js'

// Each invitation contains a replay. Keep old entries stable when adding new ones.
export const gallery = [
  ['#2.WCoeDLYxABkBWg', '#235e69', 'East Pier', 'Cais Leste'],
  ['#2.JAgePJwgRjIAZwA9', '#825879', 'North Star', 'Estrela do Norte'],
  ['#2.NBNJP6QljpisvACLACU', '#42604f', 'Dusk', 'Crepúsculo'],
  ['#2.R0BBDy28ky0ASQBV', '#934f4c', 'Low Tide', 'Maré Baixa'],
  ['#2.CwopKI-hyT0zqQDlAAc', '#4e5988', 'The Climb', 'A Escalada'],
  ['#2.Wg8lP7cj1Sc0LQAlAIg', '#614876', 'Skyline', 'Horizonte']
].map(([proof, color, en, pt]) => ({ ...decode(proof), proof, color, name: [en, pt] }))

export function savedTables(values) {
  if (!Array.isArray(values)) return []
  return [...new Set(values.slice(0, 6))].filter(
    value => typeof value === 'string' && value.length <= 32 && decode(value)
  )
}
