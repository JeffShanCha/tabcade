import { verifyShot } from './rules.js'

const endpoint = '/api/coin-tables'
const options = { credentials: 'omit', referrerPolicy: 'no-referrer' }

export function community(t, preview, select) {
  const section = document.querySelector('#community')
  const note = section.querySelector('p')
  const nav = section.querySelector('nav')
  const reload = section.querySelector('button')
  const submit = document.querySelector('#submit-table')
  const send = submit.querySelector('button')
  const status = submit.querySelector('span')
  section.querySelector('h2').textContent = t('Community tables', 'Mesas da comunidade')
  reload.textContent = t('Try again', 'Tentar de novo')
  submit.querySelector('summary').textContent = t('Suggest for the gallery', 'Sugerir para a galeria')
  submit.querySelector('p').textContent = t(
    'Send only this layout and winning shot to Tabcade. If selected, anyone can play and share it.',
    'Envie só a mesa e a tacada vencedora ao Tabcade. Se for selecionada, qualquer pessoa poderá jogar e compartilhar.'
  )
  send.textContent = t('Send for review', 'Enviar para avaliação')
  let loaded = false
  async function load() {
    if (loaded) return
    loaded = true
    reload.hidden = true
    note.textContent = t('Loading tables…', 'Buscando mesas…')
    try {
      const response = await fetch(endpoint, { ...options, signal: AbortSignal.timeout(8000) })
      if (!response.ok) throw Error()
      const rows = await response.json()
      for (const { id, proof } of rows.slice(0, 12)) {
        const duel = verifyShot(proof)
        if (!duel || !Number.isSafeInteger(id) || id < 1) continue
        const button = document.createElement('button')
        preview(button, { ...duel.table, color: '#276461' })
        const title = t('Table #', 'Mesa #') + id
        button.querySelector('span').textContent = title
        button.onclick = () => select(-1, null, { ...duel, title })
        nav.append(button)
      }
      note.textContent = nav.childElementCount
        ? t('Beat the creator’s time.', 'Bata o tempo de quem criou a mesa.')
        : t(
            'Build a table and sink your shot to suggest it here.',
            'Crie uma mesa e acerte a tacada para sugerir sua criação aqui.'
          )
    } catch {
      nav.replaceChildren()
      note.textContent = t('Community tables are unavailable.', 'As mesas da comunidade estão indisponíveis.')
      loaded = false
      reload.hidden = false
    }
  }
  reload.onclick = load
  document.querySelector('#gallery').ontoggle = e => {
    if (e.target.open) load()
  }

  let current = ''
  const sent = new Set()
  send.onclick = async () => {
    if (!current || send.disabled) return
    const proof = current
    send.disabled = true
    status.textContent = t('Sending…', 'Enviando…')
    try {
      const response = await fetch(endpoint, {
        ...options,
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: { 'Content-Type': 'application/octet-stream' },
        body: new TextEncoder().encode(proof)
      })
      if (response.status === 201 || response.status === 409) sent.add(proof)
      if (current !== proof) return
      if (response.status === 201) status.textContent = t('Sent for review.', 'Enviada para avaliação.')
      else if (response.status === 409)
        status.textContent = t('We already have this table.', 'Já temos essa mesa.')
      else if (response.status === 429)
        status.textContent = t('The queue is full. Try later.', 'Fila cheia. Tente mais tarde.')
      else throw Error()
    } catch {
      if (current === proof)
        status.textContent = t('Could not send. Try again.', 'Falha no envio. Tente de novo.')
    } finally {
      if (current === proof) send.disabled = sent.has(proof)
    }
  }
  return proof => {
    if (proof === current) return
    current = proof
    submit.hidden = !proof
    submit.open = false
    status.textContent = sent.has(proof) ? t('Already submitted.', 'Já recebida.') : ''
    send.disabled = sent.has(proof)
  }
}
