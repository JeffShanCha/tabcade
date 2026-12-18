import { launch, SCALE, TICK_MS } from '../physics.js'
import { step, prepare } from './rules.js'

export function race(t) {
  const panel = document.querySelector('#race')
  const bar = panel.querySelector('i')
  const rival = panel.querySelector('#rival')
  const you = panel.querySelector('#you')
  const time = ticks => Math.round(ticks * TICK_MS) + ' ms'
  function update(target, ticks) {
    panel.hidden = !target
    if (!target) return
    rival.textContent = t('Target · ', 'Meta · ') + time(target.ticks)
    you.textContent = t('You · ', 'Você · ') + (ticks ? time(ticks) : '—')
    bar.style.width = Math.min(100, (80 * ticks) / target.ticks) + '%'
  }
  function result(target, ticks) {
    if (!target) return t('Shot time · ', 'Tempo da tacada · ') + time(ticks)
    if (target.title && ticks < target.ticks)
      return t('You beat the creator!', 'Você bateu o tempo do autor!')
    if (ticks === target.ticks)
      return t('Tie! Try for a faster shot.', 'Empate! Tente uma tacada mais rápida.')
    return ticks < target.ticks
      ? t('You won! Send a rematch.', 'Você venceu! Mande a revanche.')
      : t('Coin collected! Try to beat the target.', 'Pegou a moeda! Tente bater a meta.')
  }
  // Reveal both trajectories only after the player has found a solution.
  function compare(g, table, target, shot) {
    const world = prepare(table)
    function trace(input, color, dash) {
      const ball = launch(input)
      g.beginPath()
      g.moveTo(ball.x / SCALE, ball.y / SCALE)
      while (ball.result === 'moving') {
        step(ball, world)
        g.lineTo(ball.x / SCALE, ball.y / SCALE)
      }
      g.strokeStyle = color
      g.lineWidth = 2
      g.setLineDash(dash)
      g.stroke()
    }
    g.save()
    trace(shot, '#87ead6', [])
    trace(target.shot, '#ffce68', [4, 4])
    g.restore()
  }
  return { update, result, compare, time }
}
