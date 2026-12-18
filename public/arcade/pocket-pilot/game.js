import { flights, validGuesses } from './rules.js'
import { globe } from './globe.js'

const pt = new URLSearchParams(location.search).get('lang') === 'pt'
const t = (en, br) => (pt ? br : en)
const lang = t('en', 'pt-BR')
const $ = selector => document.querySelector(selector)
const name = city => city[Number(pt)]
const regions = new Intl.DisplayNames([lang], { type: 'region' })
const place = city => name(city) + ' · ' + regions.of(city[2])
const title = t('Pocket Pilot', 'Piloto de Bolso')
document.title = title + ' · Tabcade'
document.documentElement.lang = lang
const { day, share } = window.dailyEdition(t('/play/pocket-pilot', '/pt/play/pocket-pilot'))
const route = flights(day)
const key = 'tabcade.pilot.v1.' + day
const draw = globe($('canvas'))
const buttons = [...document.querySelectorAll('#choices button')]
let guesses = []
try {
  const data = JSON.parse(localStorage.getItem(key))
  if (validGuesses(data)) guesses = data
} catch {}
let index = Math.max(0, guesses.length - 1)
const right = i => guesses[i] === route[i].correct
const score = () => guesses.filter((_, i) => right(i)).length
const final = () => guesses.length === route.length
const badges = () => guesses.map((_, i) => (right(i) ? '🟩' : '🟥')).join('')

function render() {
  const { from, choices, correct } = route[index]
  const revealed = guesses.length > index
  const destination = choices[correct].city
  $('strong').textContent = final()
    ? t('Score', 'Placar') + ' · ' + score() + '/5'
    : t('Flight ', 'Voo ') + (index + 1) + '/5'
  $('#legs').replaceChildren(
    ...route.map((_, i) => {
      const mark = document.createElement('i')
      if (i < guesses.length) {
        mark.className = right(i) ? 'yes' : 'no'
        mark.textContent = right(i) ? '✓' : '×'
      } else if (i === index) mark.className = 'current'
      return mark
    })
  )
  $('#prompt').textContent = revealed
    ? right(index)
      ? t('Correct!', 'Acertou!')
      : t('The shorter flight was', 'O voo mais curto era')
    : t('Which city is closer to', 'Qual cidade fica mais perto de')
  $('h1').textContent = revealed ? name(from) + ' → ' + name(destination) : place(from) + '?'
  draw(from, revealed && destination)
  buttons.forEach((button, i) => {
    const { city, km } = choices[i]
    button.disabled = revealed
    button.className = revealed ? (i === correct ? 'correct' : guesses[index] === i ? 'wrong' : '') : ''
    const detail = document.createElement('small')
    detail.textContent = revealed ? km.toLocaleString(lang) + ' km' : regions.of(city[2])
    button.replaceChildren((revealed ? (i === correct ? '✓ ' : '× ') : '') + name(city), detail)
  })
  $('#note').textContent = revealed
    ? t('Approximate great-circle distances', 'Distâncias aproximadas sobre o globo')
    : t('Drag to spin the globe', 'Arraste para girar o globo')
  $('#next').hidden = !revealed
  $('#next').textContent = final()
    ? t('Share score', 'Compartilhar placar') + ' · ' + score() + '/5'
    : t('Next flight →', 'Próximo voo →')
}
buttons.forEach((button, i) => {
  button.onclick = () => {
    if (guesses.length !== index) return
    guesses.push(i)
    try {
      localStorage.setItem(key, JSON.stringify(guesses))
    } catch {}
    render()
    $('#next').focus({ preventScroll: true })
  }
})
$('#next').onclick = () => {
  if (final()) {
    share(title + ' · ' + day + '\n' + badges() + ' ' + score() + '/5', $('#next'), t('Copied!', 'Copiado!'))
    return
  }
  index++
  render()
  buttons[0].focus({ preventScroll: true })
}
render()
