// Build a private copy from scratch without changing the release manifests or dist.
import {
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  appendFileSync
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { parse } from 'yaml'

const root = '.cover-review'
mkdirSync(root, { recursive: true })
const work = mkdtempSync(root + '/build-')
const reviews = JSON.parse(readFileSync('editorial/reviews.json'))
let count = 0
try {
  for (const path of [
    'games',
    'src',
    'public',
    'editorial/reviews.json',
    'package.json',
    'astro.config.mjs',
    'tsconfig.json'
  ])
    cpSync(path, work + '/' + path, { recursive: true })
  symlinkSync(resolve('node_modules'), work + '/node_modules', 'junction')
  for (const manifest of globSync('games/*/*.yaml')) {
    const id = manifest.slice(6, -5)
    const base = root + '/' + id
    if (reviews[id]?.decision === 'unlist' || !existsSync(base + '.json') || !existsSync(base + '.webp')) continue
    const game = parse(readFileSync(manifest, 'utf8'))
    const record = JSON.parse(readFileSync(base + '.json'))
    if (game.cover || record.id !== id || record.url !== game.play_url || !record.kind || record.hidden) continue
    const name = 'private-' + id.split('/')[1] + '.webp'
    cpSync(base + '.webp', work + '/games/' + id.split('/')[0] + '/' + name)
    appendFileSync(work + '/' + manifest, '\ncover: ' + name + '\n')
    count++
  }
  execFileSync(process.execPath, [resolve('node_modules/astro/bin/astro.mjs'), 'build'], {
    cwd: work,
    stdio: 'inherit'
  })
  execFileSync(process.execPath, [resolve('scripts/check-build.mjs')], { cwd: work, stdio: 'inherit' })
  rmSync(root + '/preview', { recursive: true, force: true })
  renameSync(work + '/dist', root + '/preview')
  console.log(count + ' private candidates added to ' + root + '/preview')
} finally {
  rmSync(work, { recursive: true, force: true })
}
