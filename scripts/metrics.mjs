// Offline, read-only snapshot. Keep all account credentials in Wrangler.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

const [target, ...extra] = process.argv.slice(2)
if (!['--local', '--remote'].includes(target) || extra.length) {
  console.error('Usage: node scripts/metrics.mjs --local|--remote')
  process.exit(1)
}
const local = target === '--local'
const flags = ['d1', 'execute', 'tabcade', target, '--json']
if (local) flags.push('--persist-to', process.env.TABCADE_D1_PATH || '.wrangler/tabcade-preview')
const binary = process.env.WRANGLER
const query = `
  SELECT source AS group_name, event AS metric,
    sum(CASE WHEN day >= date('now','-6 days') THEN total ELSE 0 END) AS week,
    sum(total) AS month
    FROM coin_events WHERE day BETWEEN date('now','-27 days') AND date('now') GROUP BY source, event
  UNION ALL
  SELECT 'gallery', state, count(*), count(*) FROM coin_tables GROUP BY state
  UNION ALL
  SELECT 'library', 'nonempty', count(*), count(*) FROM libraries WHERE json_array_length(ids)>0
  UNION ALL
  SELECT 'library', 'favorites', sum(json_array_length(ids)), sum(json_array_length(ids)) FROM libraries
`
const [response] = JSON.parse(
  execFileSync(binary || 'npx', [...(binary ? [] : ['wrangler']), ...flags, '--command', query], {
    encoding: 'utf8'
  })
)
if (!response.success) throw Error('D1 query failed')
const count = (group, metric, period = 'month') => {
  const value = response.results.find(r => r.group_name === group && r.metric === metric)?.[period] ?? 0
  if (!Number.isSafeInteger(value) || value < 0) throw Error('Invalid total')
  return value
}
const ratio = (a, b) =>
  b ? (a / b).toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 1 }) : '—'
const num = n => n.toLocaleString('pt-BR')
function windowReport(period) {
  const challenge = key => count('challenge', key, period)
  const fields = ['shot', 'miss', 'retry', 'win', 'invite']
  const rows = [
    ['challenge', 'Por convite'],
    ['table', 'Partida livre'],
    ['community', 'Comunidade']
  ]
  return `<section><h2>Grab That Coin · ${period === 'week' ? 7 : 28} dias</h2>
  <p class="score">${num(challenge('shot'))} / ${num(challenge('open'))} <strong>${ratio(challenge('shot'), challenge('open'))}</strong></p>
  <p>Primeiras tacadas em desafios por abertura de convite</p>
  <div class="scroll" tabindex="0"><table><thead><tr><th>Origem</th><th>Inícios</th><th>Erros iniciais</th><th>Novas tentativas</th><th>Vitórias</th><th>Toques em desafiar</th></tr></thead>
  <tbody>${rows.map(([group, label]) => `<tr><th scope="row">${label}</th>${fields.map(f => `<td>${num(count(group, f, period))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p>Após o primeiro erro, houve nova tentativa em ${ratio(challenge('retry'), challenge('miss'))} dos desafios por convite com erro inicial.</p></section>`
}
const now = new Date().toISOString()
const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>Tabcade · Relatório privado</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:970px;padding:28px 18px 60px;background:#1b1631;color:#f4f0ff;font:16px/1.5 system-ui;font-variant-numeric:tabular-nums}
header{border-bottom:2px solid #ffce68;padding-bottom:16px}header b{color:#ffce68}h1,h2,p{margin:0}h1{font-size:clamp(26px,5vw,42px);letter-spacing:-.04em}h2{font-size:20px;margin-top:25px}p{color:#c9c1e8}strong{color:#87ead6}
.score{font-size:30px;font-weight:800;color:white} .score strong{margin-left:10px}
.scroll{overflow:auto;margin:12px 0}table{border-collapse:collapse;width:100%;background:#261f44}
td,th{padding:9px;text-align:right;border-bottom:1px solid #514568}th:first-child{text-align:left;white-space:nowrap}thead{font-size:14px;color:#ffce68}
aside{padding:12px 0;margin-top:24px;border-block:1px solid #514568}aside h2{margin:0 0 6px}
</style><header><b>TABCADE · ${local ? 'TESTE LOCAL · DADOS SIMULADOS' : 'D1 REMOTO'}</b>
<h1>Convites e partidas</h1><p>Gerado em ${now.slice(0, 10)} às ${now.slice(11, 16)} UTC · Inclui o dia em andamento</p></header>
${windowReport('week')}${windowReport('month')}
<aside><h2>Biblioteca e galeria agora</h2>
<p><strong>${num(count('library', 'favorites'))} favoritos</strong> em ${num(count('library', 'nonempty'))} bibliotecas sincronizadas com jogos.</p>
<p>Mesas da comunidade · <strong>${num(count('gallery', 'pending'))} aguardando revisão</strong> · ${num(count('gallery', 'approved'))} aprovadas · ${num(count('gallery', 'rejected'))} recusadas ou retiradas</p></aside>
<h2>Como interpretar</h2>
<p>O jogo registra cada etapa até uma vez por carregamento. Recarregar pode contar outra abertura. Convites antigos podem omitir vitórias e toques. Um toque pode terminar em cancelamento. A origem acompanha a primeira tacada. As janelas se sobrepõem e os eventos podem atravessar a meia-noite.</p>
<p>O traço indica ausência de denominador. Os totais não permitem contar pessoas, envios concluídos nem retorno após um ou sete dias.</p></html>`
const dir = join(homedir(), 'reports', 'Tabcade-Privado')
mkdirSync(dir, { recursive: true, mode: 0o700 })
const file = join(dir, (local ? 'teste-' : 'metricas-') + now.replaceAll(':', '-') + '.html')
writeFileSync(file, html, { mode: 0o600, flag: 'wx' })
console.log(file)
