import { buildNight, validAnswers, dayKey, validDay } from './cat-from-402/puzzle.js'
import { flights, validGuesses } from './pocket-pilot/rules.js'
import { timetable, restore } from './last-metro/rules.js'

export function results(day, read) {
  const night = buildNight(day)
  const answers = read('tabcade.cat402.v2.' + day)
  const guesses = read('tabcade.pilot.v1.' + day)
  const maps = [0, 1, 2].map(round => timetable(day, round))
  const metro = restore(maps, read('tabcade.metro.v1.' + day))
  const pilot = validGuesses(guesses) && guesses.length === 5 ? flights(day) : null
  return [
    validAnswers(answers, night) && answers.length === 3
      ? answers.filter((n, i) => n === night[i].target).length
      : null,
    metro.round === 2 && metro.path.at(-1) === maps[2].end ? metro.hints.reduce((a, b) => a + b, 0) : null,
    pilot ? guesses.filter((n, i) => n === pilot[i].correct).length : null
  ]
}

function mount(tour) {
  const pt = document.documentElement.lang === 'pt-BR'
  const t = (en, br) => (pt ? br : en)
  const query = new URLSearchParams(location.search).get('day')
  const day = validDay(query) ? query : dayKey()
  const links = [...tour.querySelectorAll('a')]
  const share = tour.querySelector('button')
  const field = tour.querySelector('textarea')
  const status = tour.querySelector('output')
  const next = document.querySelector('[data-next-leg]')
  const title = t('Daily triathlon', 'Triatlo diário')
  let text
  function refresh() {
    let blocked = false
    const values = results(day, key => {
      try {
        return JSON.parse(localStorage.getItem(key))
      } catch {
        blocked = true
        return null
      }
    })
    const done = values.filter(n => n !== null).length
    const labels = [values[0] + '/3', t('Hints · ', 'Dicas · ') + values[1], values[2] + '/5']
    status.textContent = blocked ? t('Storage unavailable', 'Armazenamento indisponível') : done + '/3'
    links.forEach((link, i) => {
      link.search = '?day=' + day
      const completed = values[i] !== null
      link.classList.toggle('cleared', completed)
      link.querySelector('small').textContent = completed ? '✓ ' + labels[i] : t('Play →', 'Jogar →')
    })
    const current = links.findIndex(link => link.pathname === location.pathname)
    const remaining = links.find((_, i) => values[i] === null)
    next.hidden = blocked || values[current] === null || !remaining
    if (!next.hidden) {
      next.href = remaining.href
      next.textContent = t('Next · ', 'A seguir · ') + remaining.querySelector('span').textContent + ' →'
    }
    text = [
      'Tabcade · ' + title + ' · ' + day,
      '🐾 ' + labels[0] + '   🚇 ' + labels[1] + '   ✈ ' + labels[2],
      links[0].href
    ].join('\n')
    share.hidden = done !== 3
    field.hidden = true
    share.textContent = t('Share all three results', 'Compartilhar os três resultados')
  }
  share.onclick = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text })
        return
      } catch (err) {
        if (err.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      share.textContent = t('Copied!', 'Copiado!')
    } catch {
      field.hidden = false
      field.value = text
      field.select()
    }
  }
  window.addEventListener('storage', e => {
    if (!e.key || e.key.endsWith(day)) refresh()
  })
  window.addEventListener('pageshow', refresh)
  refresh()
}

if (typeof document !== 'undefined') {
  const tour = document.querySelector('[data-triathlon]')
  if (tour) mount(tour)
}
