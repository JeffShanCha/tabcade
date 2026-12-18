import assert from 'node:assert/strict'
import test from 'node:test'
import { field, neighbors, uncover, pictures, lines, groups } from '../../public/arcade/classics/rules.js'

test('every starting tile is clear, counts match and flags block flood fill', () => {
  for (const [n, count] of [
    [7, 7],
    [9, 12],
    [10, 20]
  ])
    for (let i = 0; i < n * n; i++) {
      const board = field(n, count, i, () => 0.42)
      assert.equal(board[i], 0)
      assert.equal(board.filter(v => v < 0).length, count)
      board.forEach((v, j) => {
        if (v >= 0) assert.equal(v, neighbors(j, n).filter(k => board[k] < 0).length)
      })
      const cells = board.map(() => 0)
      const flag = neighbors(i, n)[0]
      cells[flag] = -1
      uncover(board, cells, i)
      assert.equal(cells[flag], -1)
      assert.equal(cells[i], 1)
      board.forEach((v, j) => {
        if (v < 0) assert.equal(cells[j], 0)
      })
    }
})

test('every picture is distinct and can be reconstructed uniquely from its clues', () => {
  assert.equal(new Set(pictures.map(p => p.rows.join(''))).size, pictures.length)
  for (const { rows, en } of pictures) {
    const n = rows.length
    const options = Array.from({ length: 2 ** n }, (_, i) => i.toString(2).padStart(n, '0'))
    const valid = lines(rows).map(clue => options.filter(line => String(groups(line)) === String(clue)))
    function count(prefix: string[]): number {
      if (prefix.length === n) return 1
      let total = 0
      for (const row of valid[prefix.length]) {
        const next = [...prefix, row]
        if (valid.slice(n).every((choices, i) => choices.some(s => s.startsWith(next.map(r => r[i]).join('')))))
          total += count(next)
        if (total > 1) break
      }
      return total
    }
    assert.equal(count([]), 1, en)
  }
})

import { deck, beside, ordered, shuffleTiles } from '../../public/arcade/classics/tiles.js'

test('card decks always contain two of each symbol', () => {
  for (const n of [6, 8, 12]) {
    const cards = deck(n)
    assert.equal(cards.length, 2 * n)
    for (let i = 0; i < n; i++) assert.equal(cards.filter(v => v === i).length, 2)
  }
})
test('each sliding board starts unsolved and can be solved using legal moves', () => {
  let seed = 73
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const n of [3, 4, 5]) {
    assert.equal(beside(n - 1, n, n), false)
    for (let i = 0; i < 365; i++) {
      const { board, undo } = shuffleTiles(n, random)
      assert.equal(ordered(board), false)
      for (const k of undo.reverse()) {
        const gap = board.indexOf(0)
        assert.ok(beside(k, gap, n))
        board[gap] = board[k]
        board[k] = 0
      }
      assert.ok(ordered(board))
    }
  }
})
