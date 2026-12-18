import { field, uncover, pictures, lines } from './rules.js'

const params = new URLSearchParams(location.search)
const pt = params.get('lang') === 'pt',
  picture = params.get('game') === 'nonogram'
const t = (en, br) => (pt ? br : en)
const $ = selector => document.querySelector(selector)
const grid = $('#grid'),
  level = $('select'),
  message = $('#message')
const levels = [
  [7, 7],
  [9, 12],
  [10, 20]
]
const labels = picture
  ? pictures.map((_, i) => t('Puzzle ', 'Desenho ') + (i + 1))
  : [t('Easy', 'Fácil'), t('Normal', 'Normal'), t('Hard', 'Difícil')]
document.documentElement.lang = pt ? 'pt-BR' : 'en'
document.title = $('h1').textContent = picture ? t('Nonogram', 'Nonograma') : t('Minesweeper', 'Campo Minado')
if (window !== parent) {
  $('h1').textContent = 'Tabcade Classics'
  $('h1').style.cssText = 'font-size:15px;color:#ffd23f;letter-spacing:0'
}
grid.setAttribute('aria-label', document.title)
level.setAttribute('aria-label', t('Level', 'Nível'))
labels.forEach((label, i) => level.add(new Option(label, i)))
const storage = 'tabcade.classics.' + (picture ? 'pixels' : 'mines')
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(storage + key))
  } catch {
    return null
  }
}
function write(key, value) {
  try {
    localStorage.setItem(storage + key, JSON.stringify(value))
  } catch {}
}
level.value = String(read('.level') || 0)
if (level.selectedIndex < 0) level.selectedIndex = 0
let index, size, count, cells, board, solution, clues, mode, ended, start, buttons, clueEls
const key = () => '.' + index
const seconds = () => (start ? Math.floor((Date.now() - start) / 1000) : 0)
const flag = picture ? '×' : '⚑'
$('#primary').textContent = picture ? t('Paint', 'Pintar') : t('Open', 'Abrir')
$('#mark').textContent = flag + ' ' + t('Mark', 'Marcar')
function setMode(mark) {
  mode = mark
  $('#primary').setAttribute('aria-pressed', String(!mark))
  $('#mark').setAttribute('aria-pressed', String(mark))
}
function stats() {
  const best = read(key() + '.best')
  $('#best').textContent = t('Best · ', 'Recorde · ') + (Number.isFinite(best) ? best + 's' : '—')
  $('#info').textContent =
    (picture ? size + ' × ' + size : '⚑ ' + cells.filter(c => c === -1).length + '/' + count) +
    '   ·   ' +
    seconds() +
    's'
}
function tile(i) {
  const b = buttons[i],
    cell = cells[i]
  let text = '',
    style = '',
    desc = t('Closed', 'Fechada')
  if (ended && !picture && board[i] === -1) {
    style = 'mine'
    text = '✹'
    desc = t('Mine', 'Mina')
  } else if (cell === -1) {
    text = flag
    style = 'marked'
    desc = t('Marked', 'Marcada')
  } else if (cell === 1) {
    if (picture) {
      style = 'ink'
      desc = t('Painted', 'Pintada')
    } else {
      style = 'open'
      text = board[i] || ''
      desc = String(board[i])
    }
  }
  b.className = style
  b.style.color = style === 'open' ? ['', '#7fcfff', '#54efd5', '#ff9bbd', '#ffcf60'][board[i]] || '#fff' : ''
  b.textContent = text
  const row = Math.floor(i / size),
    col = i % size
  const hints = picture ? ' · ' + clues[row].join(' ') + ' / ' + clues[size + col].join(' ') : ''
  b.setAttribute('aria-label', row + 1 + ', ' + (col + 1) + hints + ' · ' + desc)
}
function paint() {
  buttons.forEach((_, i) => tile(i))
  if (picture) {
    const rows = Array.from({ length: size }, (_, r) =>
      cells
        .slice(r * size, (r + 1) * size)
        .map(c => +(c === 1))
        .join('')
    )
    lines(rows).forEach((line, i) => clueEls[i].classList.toggle('complete', String(line) === String(clues[i])))
  }
  stats()
}
function act(i, mark) {
  if (ended || (!picture && cells[i] === 1)) return
  if (!mark && !picture && cells[i] === -1) return
  if (!start) start = Date.now()
  if (mark || picture) {
    const value = mark ? -1 : 1
    cells[i] = cells[i] === value ? 0 : value
  } else {
    board ??= field(size, count, i)
    uncover(board, cells, i)
  }
  const lost = !picture && !mark && board[i] === -1
  const won = picture
    ? cells.every((c, j) => (c === 1) === (solution[j] === '1'))
    : cells.filter(c => c === 1).length === cells.length - count
  ended = won || lost
  if (ended) {
    const best = read(key() + '.best')
    if (won && (!Number.isFinite(best) || seconds() < best)) write(key() + '.best', seconds())
    message.className = 'done'
    message.textContent = lost
      ? t('A mine! Try again.', 'Uma mina! Tente de novo.')
      : (picture ? pictures[index][pt ? 'pt' : 'en'] : t('All clear!', 'Campo limpo!')) +
        ' · ' +
        seconds() +
        's'
    $('#reset').className = 'done'
    if (picture) $('#reset').textContent = t('Next →', 'Próximo →')
  }
  paint()
}
function reset() {
  index = level.selectedIndex
  write('.level', index)
  size = picture ? pictures[index].rows.length : levels[index][0]
  count = picture ? 0 : levels[index][1]
  cells = Array(size * size).fill(0)
  board = null
  buttons = []
  clueEls = []
  ended = false
  start = 0
  setMode(false)
  $('#reset').className = message.className = ''
  $('#reset').textContent = t('Restart', 'Reiniciar')
  message.textContent = picture
    ? t(
        'Paint the runs shown by each clue. Leave gaps between runs.',
        'Pinte os grupos indicados. Separe cada grupo por pelo menos uma casa vazia.'
      )
    : t(
        'Numbers count nearby mines. The first opening is safe.',
        'Os números contam as minas ao redor. A primeira abertura é segura.'
      )
  grid.replaceChildren()
  grid.style.gridTemplateColumns = (picture ? '1.6fr ' : '') + 'repeat(' + size + ',1fr)'
  function clue(i, separator) {
    const el = document.createElement('span')
    el.className = 'clue'
    el.textContent = clues[i].join(separator)
    clueEls[i] = el
    grid.append(el)
  }
  if (picture) {
    const rows = pictures[index].rows
    solution = rows.join('')
    clues = lines(rows)
    grid.append(document.createElement('span'))
    for (let i = 0; i < size; i++) clue(size + i, '\n')
  }
  cells.forEach((_, i) => {
    if (picture && i % size === 0) clue(i / size, '·')
    const b = document.createElement('button')
    b.tabIndex = i === 0 ? 0 : -1
    b.onclick = () => act(i, mode)
    b.oncontextmenu = e => {
      e.preventDefault()
      act(i, true)
    }
    b.onfocus = () => buttons.forEach((cell, j) => (cell.tabIndex = i === j ? 0 : -1))
    b.onkeydown = e => {
      if (e.key.toLowerCase() === 'f') {
        e.preventDefault()
        act(i, true)
        return
      }
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: size, ArrowUp: -size }[e.key]
      if (step) {
        e.preventDefault()
        buttons[i + step]?.focus()
      }
    }
    grid.append(b)
    buttons.push(b)
  })
  paint()
}
level.onchange = reset
$('#mark').onclick = () => setMode(true)
$('#primary').onclick = () => setMode(false)
$('#reset').onclick = () => {
  if (picture && ended) level.selectedIndex = (index + 1) % pictures.length
  reset()
}
reset()
setInterval(() => {
  if (start && !ended) stats()
}, 500)
