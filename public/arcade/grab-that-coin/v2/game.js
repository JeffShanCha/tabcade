import { SCALE, TICK_MS, MAX_SPEED, launch, legalShot } from '../physics.js'
import { paint } from '../paint.js'
import { tables as tour } from './tables.js'
import { community } from './community.js'
import { race } from './duel.js'
import { gallery, savedTables } from './gallery.js'
import {
  WIDTH,
  HEIGHT,
  GRID,
  TEE,
  segment,
  layoutError,
  prepare,
  step,
  encode,
  decode,
  verifyShot,
  layoutKey
} from './rules.js'

export function start(startInEditor = false) {
  const $ = selector => document.querySelector(selector)
  const pt = new URLSearchParams(location.search).get('lang') === 'pt'
  const t = (en, br) => (pt ? br : en)
  document.documentElement.lang = pt ? 'pt-BR' : 'en'
  if (window !== window.parent) $('h1').hidden = true
  const canvas = $('main > canvas'),
    hint = $('#hint'),
    edit = $('#edit'),
    share = $('#share'),
    next = $('#next')
  const tools = $('#tools'),
    piece = $('#piece'),
    test = $('#test'),
    link = $('#link')
  const playHint = t(
    'Bank off a rail or a wall to reach the coin. Drag in the direction of your shot and release.',
    'Use a borda ou uma parede para tabelar até a moeda. Arraste na direção da tacada e solte.'
  )
  const errors = {
    bounds: t(
      'Keep every piece and both wall ends inside the table.',
      'Mantenha as peças e as pontas das paredes dentro da mesa.'
    ),
    pieces: t(
      'Leave space between the pieces and the tee.',
      'Deixe espaço entre as peças e a saída da bola.'
    ),
    count: t('Use up to three walls.', 'Use até três paredes.'),
    straight: t(
      'The coin has a direct line. Move a wall to screen the entire coin.',
      'A moeda tem uma linha direta. Posicione a parede para cobrir a moeda inteira.'
    )
  }
  const tables = [...tour, ...gallery]
  const challenge = verifyShot(location.hash)
  const invited = challenge ? tables.findIndex(entry => layoutKey(entry) === layoutKey(challenge.table)) : -1
  const duel = race(t)
  const again = $('#again')
  again.textContent = t('Try faster', 'Melhorar tempo')
  let opponent = null
  const personalKey = 'tabcade.coin.recent.2'
  let recent = []
  try {
    recent = savedTables(JSON.parse(localStorage.getItem(personalKey)))
  } catch {}
  let personal = null
  const completed = new Set()
  try {
    for (const id of JSON.parse(localStorage.getItem('tabcade.coin.tour.2') || '[]'))
      if (Number.isInteger(id) && id >= 0 && id < tables.length) completed.add(id)
  } catch {}
  const clone = table => ({
    coin: { ...table.coin },
    spring: { ...table.spring },
    walls: table.walls.map(w => ({ ...w }))
  })
  let id = challenge ? invited : 0,
    base,
    table,
    prepared,
    ball,
    aim,
    shot,
    pointer = null,
    trail = [],
    lastPath = [],
    path = []
  let phase = 'ready',
    custom = false,
    solved = false,
    proof = '',
    attempts = 0,
    selected = 'coin'
  let color,
    ticksLeft = 0,
    lastFrame = null,
    frameJob = 0
  let totalShots = 0,
    firstMiss = false,
    firstLayout = null
  const metrics = new Set()
  let source = challenge ? 'challenge' : 'table'
  function count(event) {
    if (metrics.has(event)) return
    metrics.add(event)
    fetch('/api/coin-events/' + source + '/' + event, {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true
    }).catch(() => {})
  }
  if (challenge) count('open')
  canvas.setAttribute(
    'aria-label',
    t(
      'Mini golf. Arrows adjust the shot, Shift fine-tunes, Space shoots. In the editor arrows move the selected piece.',
      'Minigolfe. Setas ajustam a mira, Shift faz o ajuste fino e espaço lança. No editor, as setas movem a peça selecionada.'
    )
  )
  edit.textContent = t('Build a table', 'Criar mesa')
  next.textContent = t('Next table', 'Próxima mesa')
  test.textContent = t('Test my shot', 'Testar minha tacada')
  $('#cancel').textContent = t('Cancel', 'Cancelar')
  $('#tools legend').textContent = t('Table editor', 'Editor de mesa')
  $('#add').textContent = t('+ Wall', '+ Parede')
  $('#turn').textContent = t('Rotate 45°', 'Girar 45°')
  $('#remove').textContent = t('Remove wall', 'Remover parede')
  piece.setAttribute('aria-label', t('Selected piece', 'Peça selecionada'))
  link.setAttribute('aria-label', t('Challenge link', 'Link do desafio'))
  $('#tables').setAttribute('aria-label', t('Choose a table', 'Escolher mesa'))
  $('#personal p').textContent = t(
    'Your last 6 creations on this device',
    'Suas últimas 6 criações neste aparelho'
  )
  function preview(button, entry) {
    const thumbnail = document.createElement('canvas')
    thumbnail.width = 240
    thumbnail.height = 180
    thumbnail.setAttribute('aria-hidden', 'true')
    paint(thumbnail, entry.spring, launch({ vx: 0, vy: 0 }), null, false, [], {
      coin: entry.coin,
      color: entry.color,
      segments: entry.walls.map(segment)
    })
    button.append(thumbnail, document.createElement('span'))
  }
  function select(index, own = null, target = null) {
    load(index, own, target)
    $('#gallery').open = false
    canvas.focus({ preventScroll: true })
    canvas.scrollIntoView({ block: 'center' })
  }
  function showPersonal() {
    $('#personal').hidden = !recent.length
    $('#personal nav').replaceChildren(
      ...recent.map((hash, i) => {
        const button = document.createElement('button')
        preview(button, { ...decode(hash), color: '#276461' })
        button.querySelector('span').textContent = t('My table ', 'Minha mesa ') + (i + 1)
        button.onclick = () => select(-1, hash)
        return button
      })
    )
  }
  showPersonal()
  const suggest = community(t, preview, select)
  const nav = tables.map((entry, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.title = entry.name[Number(pt)]
    b.onclick = () => load(i)
    if (i < tour.length) $('#tables').append(b)
    else {
      preview(b, entry)
      b.onclick = () => select(i)
      $('#bonus').append(b)
    }
    return b
  })
  function refresh() {
    const editing = phase === 'edit'
    tools.hidden = !editing
    edit.hidden = editing || phase === 'rolling' || (id === -1 && !solved && !custom && !personal)
    $('#gallery').hidden = editing || phase === 'rolling'
    const cleared = gallery.filter((_, i) => completed.has(tour.length + i)).length
    $('#gallery summary').textContent =
      t('Table gallery', 'Galeria de mesas') + ' · ' + cleared + '/' + gallery.length
    next.hidden = phase !== 'won' || custom || id < 0 || id === tables.length - 1
    share.hidden = !proof || phase !== 'won'
    again.hidden = phase !== 'won'
    suggest((custom || personal) && phase === 'won' ? proof : '')
    duel.update(custom ? null : opponent, ball.tick)
    share.textContent =
      opponent && !opponent.title && !custom
        ? t('Send rematch', 'Enviar revanche')
        : t('Challenge a friend', 'Desafiar alguém')
    $('#table-name').textContent =
      custom || personal
        ? t('Your table', 'Sua mesa')
        : id < 0
          ? opponent?.title || t('Friend’s table', 'Mesa de um amigo')
          : tables[id].name[Number(pt)]
    $('#counter').textContent = t('Shots', 'Tacadas') + ' · ' + attempts
    $('#banks').textContent = t('Banks', 'Tabelas') + ' · ' + ball.hits
    nav.forEach((b, i) => {
      const label = i < tour.length ? b : b.querySelector('span')
      label.textContent = (i < tour.length ? String(i + 1) : b.title) + (completed.has(i) ? ' ✓' : '')
      b.setAttribute(
        'aria-label',
        t('Table ', 'Mesa ') +
          (i + 1) +
          ' · ' +
          b.title +
          (completed.has(i) ? t(' · cleared', ' · concluída') : '')
      )
      b.setAttribute('aria-current', String(id === i && !custom))
    })
    if (editing) {
      const error = layoutError(table)
      $('#rule').textContent = error
        ? errors[error]
        : t(
            'Direct path blocked. Prove your shot to share.',
            'Reta bloqueada. Prove sua tacada para compartilhar.'
          )
      test.disabled = !!error
      $('#add').disabled = table.walls.length >= 3
      $('#turn').disabled = $('#remove').disabled = !selected.startsWith('wall')
    }
  }
  function selectedPoint() {
    return selected.startsWith('wall') ? table.walls[Number(selected.slice(4))] : table[selected]
  }
  function draw() {
    const editing = phase === 'edit'
    paint(canvas, table.spring, ball, phase === 'ready' ? aim : null, editing, trail, {
      coin: table.coin,
      color,
      segments: table.walls.map(segment)
    })
    const g = canvas.getContext('2d')
    if (phase === 'won' && opponent && !custom) duel.compare(g, table, opponent, shot)
    if (phase === 'ready' && lastPath.length) {
      g.fillStyle = '#fff3c066'
      for (const p of lastPath) g.fillRect(p.x - 1, p.y - 1, 2, 2)
    }
    if (editing) {
      const p = selectedPoint()
      g.strokeStyle = '#fff9ce'
      g.lineWidth = 1.5
      g.setLineDash([3, 3])
      g.beginPath()
      g.arc(p.x, p.y, 19, 0, Math.PI * 2)
      g.stroke()
      g.setLineDash([])
    }
  }
  function resetBall() {
    ball = launch({ vx: 0, vy: 0 })
    trail = []
  }
  function load(index, own = null, target = null) {
    opponent = target
    personal = own
    cancelAnimationFrame(frameJob)
    pointer = null
    id = index
    base = clone(personal ? decode(personal) : opponent ? opponent.table : tables[id])
    table = clone(base)
    prepared = prepare(table)
    color = id < 0 ? '#276461' : tables[id].color
    phase = 'ready'
    custom = false
    solved = false
    proof = personal || ''
    attempts = 0
    lastPath = []
    aim = { vx: 96, vy: -48 }
    link.hidden = true
    resetBall()
    hint.textContent = opponent
      ? t(
          'Beat the shot time. Only the ball’s travel counts. Drag and release to shoot.',
          'Bata o tempo da tacada. Só vale o tempo da bola em movimento. Arraste e solte para jogar.'
        )
      : playHint
    refresh()
    draw()
  }
  function options() {
    const list = [
      ['coin', t('Coin', 'Moeda')],
      ['spring', t('Spring', 'Mola')],
      ...table.walls.map((_, i) => ['wall' + i, t('Wall ', 'Parede ') + (i + 1)])
    ]
    piece.replaceChildren(...list.map(([v, label]) => new Option(label, v)))
    piece.value = selected
  }
  let snapshot
  function openEditor() {
    snapshot = {
      table: clone(table),
      custom,
      solved,
      phase,
      proof,
      ball: { ...ball },
      hint: hint.textContent
    }
    custom = true
    phase = 'edit'
    proof = ''
    selected = 'coin'
    pointer = null
    lastPath = []
    link.hidden = true
    resetBall()
    options()
    hint.textContent = t(
      'Choose a piece and tap its new spot, or drag it. Rotate walls to shape the bank shot.',
      'Escolha a peça e toque no novo lugar, ou arraste. Gire as paredes para montar sua tabela.'
    )
    refresh()
    draw()
  }
  piece.onchange = () => {
    selected = piece.value
    refresh()
    draw()
  }
  function move(x, y) {
    Object.assign(selectedPoint(), { x: GRID * Math.round(x / GRID), y: GRID * Math.round(y / GRID) })
    refresh()
    draw()
  }
  $('#turn').onclick = () => {
    if (phase !== 'edit' || !selected.startsWith('wall') || !selectedPoint()) return
    const w = selectedPoint()
    w.angle = (w.angle + 1) % 4
    refresh()
    draw()
  }
  $('#remove').onclick = () => {
    if (phase !== 'edit' || !selected.startsWith('wall') || !selectedPoint()) return
    table.walls.splice(Number(selected.slice(4)), 1)
    selected = 'coin'
    options()
    refresh()
    draw()
  }
  $('#add').onclick = () => {
    if (table.walls.length >= 3) return
    table.walls.push({ x: 200, y: 72 + table.walls.length * 36, angle: 0 })
    selected = 'wall' + (table.walls.length - 1)
    options()
    refresh()
    draw()
  }
  $('#cancel').onclick = () => {
    ;({ custom, solved, phase, proof, ball } = snapshot)
    table = snapshot.table
    prepared = prepare(table)
    hint.textContent = snapshot.hint
    refresh()
    draw()
  }
  test.onclick = () => {
    if (layoutError(table)) return
    if (layoutKey(table) === layoutKey(base)) {
      $('#rule').textContent = t(
        'Change the layout before testing your challenge.',
        'Altere a mesa antes de testar seu desafio.'
      )
      return
    }
    phase = 'ready'
    prepared = prepare(table)
    solved = false
    proof = ''
    resetBall()
    hint.textContent = t(
      'Bank the ball into the coin to unlock sharing.',
      'Faça tabela até a moeda para liberar o convite.'
    )
    refresh()
    draw()
  }
  again.onclick = () => {
    phase = 'ready'
    link.hidden = true
    resetBall()
    hint.textContent = t('Previous shot · ', 'Tacada anterior · ') + duel.time(verifyShot(proof).ticks)
    refresh()
    draw()
    canvas.focus({ preventScroll: true })
  }
  edit.onclick = openEditor
  next.onclick = () => load(id + 1)
  function shoot() {
    if (phase !== 'ready' || !legalShot(aim)) return
    phase = 'rolling'
    shot = { ...aim }
    ball = launch(shot)
    trail = []
    lastPath = []
    path = []
    attempts++
    // Attribute the first-shot funnel to the board actually played.
    if (!totalShots) {
      source = !custom && opponent ? (opponent.title ? 'community' : 'challenge') : 'table'
      firstLayout = layoutKey(table)
    }
    totalShots++
    count('shot')
    if (firstMiss && firstLayout === layoutKey(table)) count('retry')
    ticksLeft = 0
    lastFrame = null
    refresh()
    frameJob = requestAnimationFrame(frame)
  }
  function frame(now) {
    ticksLeft += lastFrame === null ? 0 : Math.min(200, now - lastFrame)
    lastFrame = now
    while (ticksLeft >= TICK_MS && ball.result === 'moving') {
      step(ball, prepared)
      ticksLeft -= TICK_MS
      if (ball.tick % 3 === 0) {
        const p = { x: ball.x / SCALE, y: ball.y / SCALE }
        trail.push(p)
        path.push(p)
        if (trail.length > 10) trail.shift()
      }
    }
    $('#banks').textContent = t('Banks', 'Tabelas') + ' · ' + ball.hits
    if (opponent && !custom) duel.update(opponent, ball.tick)
    if (ball.result === 'moving') frameJob = requestAnimationFrame(frame)
    else if (ball.result === 'won') {
      phase = 'won'
      solved = true
      proof = encode(table, shot)
      if (firstLayout === layoutKey(table)) count('win')
      if (custom) {
        recent = [proof, ...recent.filter(hash => layoutKey(decode(hash)) !== layoutKey(table))].slice(0, 6)
        try {
          localStorage.setItem(personalKey, JSON.stringify(recent))
        } catch {}
        showPersonal()
      } else if (id >= 0) {
        completed.add(id)
        try {
          localStorage.setItem('tabcade.coin.tour.2', JSON.stringify([...completed]))
        } catch {}
      }
      hint.textContent = duel.result(custom ? null : opponent, ball.tick)
      if (custom) hint.textContent += t(' · Table solved!', ' · Mesa resolvida!')
      else if (!opponent && id >= 0 && completed.size === tables.length)
        hint.textContent += t(' · All tables cleared!', ' · Todas as mesas concluídas!')
      refresh()
    } else {
      if (totalShots === 1) {
        firstMiss = true
        count('miss')
      }
      phase = 'ready'
      lastPath = path
      resetBall()
      hint.textContent = t(
        'Missed. The dots show your last shot. Adjust and try again.',
        'Quase. Os pontos mostram sua última tacada. Ajuste e tente de novo.'
      )
      refresh()
    }
    draw()
  }
  share.onclick = async () => {
    if (!proof || phase !== 'won') return
    if (firstLayout === layoutKey(table)) count('invite')
    const url = new URL(pt ? '/pt/play/grab-that-coin' : '/play/grab-that-coin', location.origin)
    url.hash = proof
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Grab That Coin',
          text: t('Can you beat my shot?', 'Consegue bater minha tacada?') + ' · ' + duel.time(ball.tick),
          url: url.href
        })
        return
      } catch (e) {
        if (e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url.href)
      hint.textContent = t('Challenge link copied.', 'Link do desafio copiado.')
    } catch {
      link.hidden = false
      link.value = url.href
      link.select()
    }
  }
  function coords(e) {
    const r = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - r.left - canvas.clientLeft) * WIDTH) / canvas.clientWidth,
      y: ((e.clientY - r.top - canvas.clientTop) * HEIGHT) / canvas.clientHeight
    }
  }
  function aimAt(p) {
    const vx = 3 * Math.round(p.x - pointer.x),
      vy = 3 * Math.round(p.y - pointer.y)
    const f = Math.min(1, MAX_SPEED / (Math.hypot(vx, vy) || 1))
    aim = { vx: Math.trunc(vx * f), vy: Math.trunc(vy * f) }
  }
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || !['edit', 'ready'].includes(phase)) return
    const p = coords(e)
    pointer = { ...p, id: e.pointerId }
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    if (phase === 'edit') {
      const keys = ['coin', 'spring', ...table.walls.map((_, i) => 'wall' + i)]
      for (const key of keys) {
        const c = key.startsWith('wall') ? table.walls[Number(key.slice(4))] : table[key]
        if (Math.hypot(c.x - p.x, c.y - p.y) < 16) {
          selected = key
          options()
          refresh()
          draw()
          break
        }
      }
    }
  }
  canvas.onpointermove = e => {
    if (pointer?.id !== e.pointerId) return
    const p = coords(e)
    if (phase === 'ready') {
      aimAt(p)
      draw()
    } else if (phase === 'edit') move(p.x, p.y)
  }
  canvas.onpointerup = e => {
    if (pointer?.id !== e.pointerId) return
    const p = coords(e)
    if (phase === 'ready') {
      aimAt(p)
      shoot()
    } else if (phase === 'edit') move(p.x, p.y)
    pointer = null
  }
  canvas.onpointercancel = () => {
    pointer = null
  }
  canvas.onkeydown = e => {
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      shoot()
      return
    }
    if (!Object.hasOwn(arrows, e.key)) return
    e.preventDefault()
    const [dx, dy] = arrows[e.key]
    if (phase === 'edit') {
      const p = selectedPoint()
      move(p.x + dx * GRID, p.y + dy * GRID)
    }
    if (phase === 'ready') {
      const d = e.shiftKey ? 1 : 8
      const a = { vx: aim.vx + dx * d, vy: aim.vy + dy * d }
      if (legalShot(a)) {
        aim = a
        draw()
      }
    }
  }
  load(id, null, challenge)
  if (startInEditor) openEditor()
  else if (location.hash && !challenge)
    hint.textContent =
      t('Invalid challenge. Try the first table.', 'Desafio inválido. Jogue a primeira mesa.') +
      ' ' +
      playHint
}
