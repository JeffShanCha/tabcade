import { deck, beside, ordered, shuffleTiles } from './tiles.js'

const params = new URLSearchParams(location.search)
const pairs = params.get('game') === 'pairs'
const pt = params.get('lang') === 'pt'
const t = (en, br) => (pt ? br : en)
const $ = s => document.querySelector(s)
const grid = $('#grid'),
  level = $('select'),
  message = $('#message'),
  reset = $('#reset'),
  undo = $('#mark')
const icons = ['★', '☂', '☀', '◆', '♫', '☾', '♜', '✿', '⚓', '♥', '⚡', '✈']
const names = t(
  'Star Umbrella Sun Diamond Music Moon Rook Flower Anchor Heart Lightning Plane',
  'Estrela Guarda-chuva Sol Diamante Música Lua Torre Flor Âncora Coração Raio Avião'
).split(' ')
const colors = ['#ffd352', '#f48da8', '#fe9963', '#59e6d0', '#bcaaff', '#8fcaff']
const sizes = pairs
  ? [
      [4, 3],
      [4, 4],
      [6, 4]
    ]
  : [
      [3, 3],
      [4, 4],
      [5, 5]
    ]
document.documentElement.lang = pt ? 'pt-BR' : 'en'
document.title = pairs ? t('Star Pairs', 'Pares Estelares') : t('Tile Shift', 'Em Ordem')
$('h1').textContent = document.title
if (window !== parent) {
  $('h1').textContent = 'Tabcade Classics'
  $('h1').style.cssText = 'font-size:15px;color:#ffd23f;letter-spacing:0'
}
grid.setAttribute('aria-label', document.title)
grid.className = pairs ? 'pairs' : 'slider'
level.setAttribute('aria-label', t('Board size', 'Tamanho'))
sizes.forEach(([w, h], i) => level.add(new Option(w + ' × ' + h, i)))
$('#primary').hidden = true
undo.hidden = pairs
undo.textContent = t('Undo', 'Desfazer')
const storage = 'tabcade.classics.' + (pairs ? 'pairs' : 'shift')
function read(key) {
  try {
    return Number(localStorage.getItem(storage + key))
  } catch {
    return 0
  }
}
function save(key, value) {
  try {
    localStorage.setItem(storage + key, String(value))
  } catch {}
}
level.value = String(read('.size'))
if (level.selectedIndex < 0) level.selectedIndex = 0
let width, board, moves, best, buttons, first, second, found, timer, history, won
const recordKey = () => '.best.' + level.value
const help = pairs
  ? t(
      'Turn two cards over. Find every pair in as few turns as possible.',
      'Vire duas cartas por vez. Encontre os pares em poucas jogadas.'
    )
  : t(
      'Tap a tile next to the gap. Put the numbers in order, leaving the last space empty.',
      'Toque ao lado do espaço vazio. Ponha os números em ordem e deixe o último espaço livre.'
    )
function render() {
  $('#info').textContent = t('Moves · ', 'Jogadas · ') + moves
  $('#best').textContent = t('Best · ', 'Recorde · ') + (best || '—')
  undo.disabled = won || !history.length
  buttons.forEach((b, i) => {
    const value = board[i]
    let label
    if (pairs) {
      const visible = found.has(i) || first === i || second === i
      b.className = found.has(i) ? 'paired' : visible ? 'face' : 'back'
      b.textContent = visible ? icons[value] : '✧'
      b.style.color = visible ? colors[value % colors.length] : ''
      label = visible ? names[value] + (found.has(i) ? t(' matched', ' em par') : '') : t('Hidden', 'Oculta')
    } else {
      b.textContent = value || ''
      b.className = !value ? 'open' : value === i + 1 ? 'ink' : 'number'
      label = value || t('Gap', 'Vazio')
    }
    b.setAttribute('aria-label', i + 1 + ' · ' + label)
    b.setAttribute(
      'aria-disabled',
      String(
        won || (pairs ? found.has(i) || first === i || second !== -1 : !beside(i, board.indexOf(0), width))
      )
    )
  })
}
function move(i) {
  if (won) return
  if (pairs) {
    if (second !== -1 || first === i || found.has(i)) return
    if (first === -1) {
      first = i
      message.textContent = names[board[i]]
      render()
      return
    }
    moves++
    if (board[first] === board[i]) {
      found.add(first)
      found.add(i)
      first = -1
      message.textContent = names[board[i]] + ' ✓ · ' + found.size / 2 + '/' + board.length / 2
      won = found.size === board.length
    } else {
      second = i
      message.textContent = names[board[first]] + ' + ' + names[board[i]]
      timer = setTimeout(() => {
        first = second = -1
        message.textContent = help
        render()
      }, 950)
    }
  } else {
    const gap = board.indexOf(0)
    if (!beside(i, gap, width)) return
    history.push(gap)
    board[gap] = board[i]
    board[i] = 0
    moves++
    won = ordered(board)
  }
  if (won) {
    const record = !best || moves < best
    if (record) {
      best = moves
      save(recordKey(), best)
    }
    message.textContent = record ? t('New best!', 'Novo recorde!') : t('You did it!', 'Você conseguiu!')
    message.className = reset.className = 'done'
    reset.textContent = t('Play again', 'Jogar de novo')
  }
  render()
}
function start() {
  clearTimeout(timer)
  const [w, h] = sizes[level.selectedIndex]
  width = w
  save('.size', level.value)
  board = pairs ? deck((w * h) / 2) : shuffleTiles(w).board
  first = second = -1
  won = false
  moves = 0
  found = new Set()
  history = []
  best = read(recordKey())
  grid.style.gridTemplateColumns = 'repeat(' + w + ',1fr)'
  buttons = board.map((_, i) => {
    const b = document.createElement('button')
    b.onclick = () => move(i)
    b.onkeydown = e => {
      const offset = { ArrowUp: -w, ArrowDown: w, ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (!offset) return
      e.preventDefault()
      const next = i + offset
      if (buttons[next] && (Math.abs(offset) === w || Math.floor(i / w) === Math.floor(next / w)))
        buttons[next].focus()
    }
    return b
  })
  grid.replaceChildren(...buttons)
  message.className = reset.className = ''
  message.textContent = help
  reset.textContent = t('Shuffle', 'Embaralhar')
  render()
}
undo.onclick = () => {
  if (won || !history.length) return
  const i = history.pop()
  board[board.indexOf(0)] = board[i]
  board[i] = 0
  moves--
  render()
}
level.onchange = reset.onclick = start
start()
