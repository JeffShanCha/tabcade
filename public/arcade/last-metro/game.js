import { timetable, move, undo, hint, restore } from './rules.js'

const pt = new URLSearchParams(location.search).get('lang') === 'pt'
const enPt = (en, br) => (pt ? br : en)
const $ = id => document.getElementById(id)
const title = enPt('Last Metro', 'Último Metrô')
document.documentElement.lang = pt ? 'pt-BR' : 'en'
document.title = title + ' · Tabcade'
document.querySelector('h1').hidden = window !== parent
document.querySelector('h1').textContent = title
const { day, share } = window.dailyEdition(enPt('/play/last-metro', '/pt/play/last-metro'))
const maps = [0, 1, 2].map(i => timetable(day, i))
const key = 'tabcade.metro.v1.' + day
let data
try {
  data = JSON.parse(localStorage.getItem(key))
} catch {}
const state = restore(maps, data)
const lines = enPt(['Old Town', 'Harbour', 'Midnight'], ['Centro', 'Porto', 'Meia-noite'])
const colours = ['#53f3cc', '#ff9eb7', '#7fcdff']
const star =
  '<svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#ffcf50" stroke="#ffe99a" stroke-width="2" stroke-linejoin="round" d="M20 2l5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1Z"/></svg>'
const train =
  '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="1" y="1" width="38" height="38" rx="12" fill="var(--line)"/><path fill="#12213e" d="M13 6h14q4 0 4 5v13q0 4-4 4l5 6h-5l-2-3H15l-2 3H8l5-6q-4 0-4-4V11q0-5 4-5"/><g fill="#fff"><rect x="12" y="10" width="16" height="9" rx="2"/><circle cx="14" cy="24" r="2"/><circle cx="26" cy="24" r="2"/></g></svg>'
let map, buttons, tip, drag
const pos = id => String.fromCharCode(65 + (id % map.size)) + (Math.floor(id / map.size) + 1)
const complete = () => state.path.at(-1) === map.end
const last = () => state.round === maps.length - 1
const hints = () => state.hints.reduce((a, b) => a + b, 0)
const tally = () => enPt('Hints used · ', 'Dicas usadas · ') + hints()
const back = () => undo(map, state.path)
function track(a, b) {
  const x = id => (((id % map.size) + 0.5) * 100) / map.size
  const y = id => ((Math.floor(id / map.size) + 0.5) * 100) / map.size
  const portal = map.tunnel.includes(a) && map.tunnel.includes(b)
  return (
    '<line x1="' +
    x(a) +
    '" y1="' +
    y(a) +
    '" x2="' +
    x(b) +
    '" y2="' +
    y(b) +
    '"' +
    (portal ? ' stroke="#c69bff" stroke-width="0.8" stroke-dasharray="1 2"' : '') +
    '/>'
  )
}
function setup() {
  map = maps[state.round]
  $('line').textContent = '0' + (state.round + 1)
  $('name').textContent = lines[state.round]
  $('board').setAttribute(
    'aria-label',
    enPt('Metro map. Move with arrow keys.', 'Mapa do metrô. Use as setas para mover.')
  )
  document.querySelector('main').style.setProperty('--line', colours[state.round])
  $('stops').style.setProperty('--size', map.size)
  // Centre the network when the generated route skips an outside row or column.
  const offset = cells => ((map.size - 1 - Math.max(...cells) - Math.min(...cells)) * 50) / map.size + '%'
  const dx = offset(map.route.map(id => id % map.size))
  const dy = offset(map.route.map(id => Math.floor(id / map.size)))
  for (const layer of $('board').children) layer.style.transform = 'translate(' + dx + ',' + dy + ')'
  $('tracks').innerHTML = map.route.flatMap(a => map.links[a].filter(b => b > a).map(b => track(a, b))).join('')
  buttons = new Map()
  $('stops').replaceChildren()
  for (const id of [...map.route].sort((a, b) => a - b)) {
    const button = document.createElement('button')
    button.style.gridArea = Math.floor(id / map.size) + 1 + ' / ' + ((id % map.size) + 1)
    button.dataset.id = id
    button.onclick = e => {
      if (!e.detail) step(id)
    }
    $('stops').append(button)
    buttons.set(id, button)
  }
  render()
}

function render() {
  const path = state.path
  const current = path.at(-1)
  const won = complete()
  const tunnel = map.tunnel.length && !path.includes(map.tunnel[0])
  const possible = map.links[current].filter(id => move(map, path, id))
  $('ride').innerHTML = path
    .slice(1)
    .map((id, i) => track(path[i], id))
    .join('')
  for (const [id, button] of buttons) {
    const type =
      id === current
        ? 'train'
        : id === map.end
          ? 'end'
          : path.includes(id)
            ? 'used'
            : map.tunnel.includes(id)
              ? 'express'
              : possible.includes(id)
                ? 'option'
                : ''
    button.className = type + (tip === id ? ' tip' : '')
    button.innerHTML = type === 'train' ? train : type === 'end' ? star : ''
    const label = {
      train: enPt('Train', 'Trem'),
      end: enPt('Terminus', 'Terminal'),
      used: enPt('Visited', 'Visitada'),
      express: enPt('Tunnel to ', 'Túnel para ') + pos(map.tunnel.find(n => n !== id) ?? 0)
    }
    button.setAttribute('aria-label', pos(id) + ' · ' + (label[type] || enPt('Station', 'Estação')))
    button.tabIndex = possible.includes(id) || id === current ? 0 : -1
  }
  $('count').textContent = path.length + ' / ' + map.route.length
  $('undo').disabled = $('reset').disabled = path.length === 1
  for (const id of ['undo', 'reset', 'hint']) $(id).hidden = won
  $('next').hidden = !won
  $('next').textContent = last()
    ? enPt('Share trip', 'Compartilhar viagem')
    : enPt('Next line →', 'Próxima linha →')
  $('message').textContent = won
    ? last()
      ? enPt('All three lines complete! ', 'Três linhas concluídas! ') + tally()
      : enPt('Line complete! ', 'Linha concluída! ') + tally()
    : !possible.length
      ? enPt(
          'Dead end. Undo a stop to try another way.',
          'Sem saída. Desfaça uma parada e tente outro caminho.'
        )
      : tunnel
        ? enPt(
            'Purple tunnels ⇄ take you straight to each other. Finish at ★.',
            'Os túneis roxos ⇄ levam um ao outro. Termine na ★.'
          )
        : enPt(
            'Tap or drag along the tracks. Visit each stop once and finish at ★.',
            'Toque ou arraste pelos trilhos. Passe uma vez por cada estação e termine na ★.'
          )
}

function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ ...state, completed: state.round + Number(complete()) }))
  } catch {}
}
function update(path) {
  state.path = path
  tip = null
  save()
  render()
  if (complete()) $('next').focus({ preventScroll: true })
}
function step(id) {
  if (complete() || id === state.path.at(-1)) return
  if (id === back().at(-1)) return update(back())
  const next = move(map, state.path, id)
  if (next) update(next)
  else
    $('message').textContent =
      id === map.end
        ? enPt('Visit every other station before ★.', 'Passe pelas outras estações antes da ★.')
        : enPt('Choose an unvisited stop connected to the train.', 'Escolha uma estação livre ligada ao trem.')
}
$('board').onpointerdown = e => {
  if (!e.isPrimary || e.button !== 0 || complete()) return
  const button = e.target.closest('button')
  if (!button) return
  drag = e.pointerId
  $('board').setPointerCapture(drag)
  step(Number(button.dataset.id))
}
$('board').onpointermove = e => {
  if (e.pointerId !== drag || complete()) return
  const button = document.elementFromPoint(e.clientX, e.clientY)?.closest('#stops button')
  if (!button) return
  const id = Number(button.dataset.id)
  if (move(map, state.path, id)) step(id)
}
$('board').onlostpointercapture = () => {
  drag = null
}
document.addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey || complete() || document.querySelector('dialog[open]')) return
  const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: map.size, ArrowUp: -map.size }[e.key]
  if (!delta && e.key !== 'Backspace') return
  e.preventDefault()
  const here = state.path.at(-1)
  if (!delta) update(back())
  else if (map.links[here].includes(here + delta)) step(here + delta)
  if (!complete()) buttons.get(state.path.at(-1)).focus({ preventScroll: true })
})
$('undo').textContent = enPt('↶ Undo', '↶ Desfazer')
$('reset').textContent = enPt('Restart', 'Reiniciar')
$('hint').textContent = enPt('✦ Hint', '✦ Dica')
$('undo').onclick = () => update(back())
$('reset').onclick = () => update([map.start])
$('hint').onclick = () => {
  if (tip !== null && tip !== undefined) return
  tip = hint(map, state.path)
  if (tip === null) {
    $('message').textContent = enPt(
      'No route from here. Undo and try again.',
      'Não há solução daqui. Desfaça e tente novamente.'
    )
    return
  }
  state.hints[state.round]++
  save()
  render()
  $('message').textContent = enPt('Next stop · ', 'Próxima parada · ') + pos(tip) + '   ·   ' + tally()
}
$('next').onclick = () => {
  if (last()) {
    share(title + ' · ' + day + '\n🚇 3/3 · ' + tally(), $('next'), enPt('Copied!', 'Copiado!'))
    return
  }
  state.round++
  state.path = [maps[state.round].start]
  save()
  setup()
  buttons.get(map.start).focus({ preventScroll: true })
}
setup()
