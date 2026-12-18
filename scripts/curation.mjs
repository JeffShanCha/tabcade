import { parse } from 'ultrahtml'
import { querySelectorAll } from 'ultrahtml/selector'
import { decodeHTML } from 'entities'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { stringify } from 'yaml'

export function metadata(html) {
  const root = parse(html)
  const values = {}
  for (const { attributes } of querySelectorAll(root, 'meta')) {
    const key = (attributes.name || attributes.property || '').toLowerCase()
    if (['description', 'og:description', 'og:title', 'robots'].includes(key) && attributes.content)
      values[key] = decodeHTML(attributes.content)
  }
  const title = querySelectorAll(root, 'title')[0]?.children[0]?.value
  return {
    title: values['og:title'] || decodeHTML(title || ''),
    description: values['og:description'] || values.description || '',
    noindex: /noindex/i.test(values.robots || '')
  }
}

// Screening hints only. An ambiguous submission never becomes a public game by default.
export function reviewReason(title, description) {
  const text = title + ' ' + description
  if (
    /password generator|native macos|remote desktop|remote access|for mac\b|desktop app|3d models?|game console|game engine|store prices|price tracker|webcam head tracking|installed with one command|(?:which|what) (?:sports )?game to watch|sports schedule|shopping stats|empirical findings|shopify|match statistics|game launcher|download required|subscription required/i.test(
      text
    )
  )
    return 'Possível aplicativo, ferramenta, hardware ou artigo'
  if (!/\bfree\b/i.test(description)) return 'Confirmar acesso gratuito'
  if (!/\b(browser|no downloads?|web game|play online|html5)\b/i.test(description))
    return 'Confirmar se roda no navegador'
  if (
    !/\b(solve|dodge|race|merge|survive|guess|match|defeat|collect|jump|aim|score|build|shoot|escape)\b/i.test(
      description
    )
  )
    return 'Confirmar a mecânica e o objetivo'
  return ''
}

export function manifest(candidate) {
  const { author, game } = candidate
  const slug = s =>
    s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'game'
  const dev = slug(author)
  const dir = 'games/' + dev
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
    writeFileSync(
      dir + '/developer.yaml',
      stringify({ name: author, links: ['https://news.ycombinator.com/user?id=' + encodeURIComponent(author)] })
    )
  }
  const base = slug(game.title)
  let file = base,
    i = 1
  while (existsSync(dir + '/' + file + '.yaml')) file = base + '-' + ++i
  writeFileSync(
    dir + '/' + file + '.yaml',
    '# Show HN · ' + game.source_url + '\n' + stringify(game, { lineWidth: 0 }),
    { flag: 'wx' }
  )
  return dev + '/' + file
}
