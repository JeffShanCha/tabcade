// Moderation stays outside the public Worker. Only an operator with D1 access can publish.
import { execFileSync } from 'node:child_process'
import { verifyShot } from '../public/arcade/grab-that-coin/v2/rules.js'

const [target, action = 'pending', id, ...extra] = process.argv.slice(2)
const port = Number(process.env.TABCADE_PORT || 4330)
const local = target === '--local'
const states = ['pending', 'approved', 'rejected']
const change = ['approve', 'reject'].includes(action)
if (
  (!local && target !== '--remote') ||
  extra.length ||
  !(change ? /^[1-9][0-9]{0,14}$/.test(id) : states.includes(action) && id === undefined) ||
  !Number.isInteger(port) ||
  port < 1 ||
  port > 65535
) {
  console.error(
    'Usage: node scripts/review-tables.mjs --local|--remote [pending|approved|rejected|approve ID|reject ID]'
  )
  process.exit(1)
}
const args = ['d1', 'execute', 'tabcade', target, '--json']
if (local) args.push('--persist-to', process.env.TABCADE_D1_PATH || '.wrangler/tabcade-preview')
function query(sql) {
  const binary = process.env.WRANGLER
  const out = execFileSync(binary || 'npx', [...(binary ? [] : ['wrangler']), ...args, '--command', sql], {
    encoding: 'utf8'
  })
  const [result] = JSON.parse(out)
  if (!result.success) throw Error('D1 query failed')
  return result.results
}
if (change) {
  const state = action === 'approve' ? 'approved' : 'rejected'
  const [row] = query(`UPDATE coin_tables SET state='${state}', reviewed=CURRENT_TIMESTAMP
    WHERE id=${id} AND state!='${state}' RETURNING id, state`)
  if (!row) throw Error('Missing table or already reviewed with this decision')
  console.log(target, row.id, row.state)
} else {
  const rows = query(
    `SELECT id, proof, submitted FROM coin_tables WHERE state='${action}' ORDER BY id DESC LIMIT 100`
  )
  console.log(target, action, rows.length)
  for (const row of rows) {
    if (!verifyShot(row.proof)) throw Error('Invalid proof for table ' + row.id)
    // Even remote submissions are tested locally to keep test shots out of production metrics.
    console.log(row.id, row.submitted, 'http://127.0.0.1:' + port + '/play/grab-that-coin' + row.proof)
  }
}
