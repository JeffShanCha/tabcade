import test from 'node:test'
import assert from 'node:assert/strict'
import { metadata, reviewReason } from '../../scripts/curation.mjs'

test('metadata keeps apostrophes, quoted attributes and entities', () => {
  const page = metadata(`<meta content="Lexi's World &amp; Flokk Hunter" property="og:title">
    <meta name="description" content="You don't need to install anything."><meta name='robots' content='noindex, follow'>`)
  assert.equal(page.title, "Lexi's World & Flokk Hunter")
  assert.equal(page.description, "You don't need to install anything.")
  assert.ok(page.noindex)
})

test('ambiguous Show HN posts are queued and strong playable descriptions pass', () => {
  for (const title of [
    'StoryPass password generator',
    'Peek native macOS',
    'Helio remote access',
    'HeadStart desktop app',
    'Image to 3D models',
    'GameFound store prices',
    'Shopify globe',
    'Empirical findings from 10,120 games',
    'Retro game console',
    'Webcam head tracking for games',
    'A collection installed with one command',
    'What sports game to watch',
    'Which game to watch'
  ]) {
    assert.ok(reviewReason(title, 'Free browser game to play online and score points.'), title)
  }
  assert.ok(reviewReason('A puzzle game', 'Join the community'))
  assert.equal(reviewReason('Daily word game', 'Solve a free puzzle in your browser each day.'), '')
  assert.equal(reviewReason('Free racing game', 'Race through the Alps for free. No download needed.'), '')
})
