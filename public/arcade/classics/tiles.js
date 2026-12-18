export function deck(pairs, random = Math.random) {
  const cards = Array.from({ length: pairs * 2 }, (_, i) => i % pairs)
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}

export function beside(a, b, n) {
  return (
    a >= 0 &&
    b >= 0 &&
    a < n * n &&
    b < n * n &&
    Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n)) === 1
  )
}

export const ordered = board => board.every((v, i) => v === (i + 1) % board.length)

export function shuffleTiles(n, random = Math.random) {
  // Every move is legal and reversible. Skip immediate backtracking.
  const board = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n))
  let gap = board.length - 1,
    previous = -1
  const undo = []
  for (let i = 0; i < n * n * (n === 3 ? 2 : 5); i++) {
    const choices = [gap - 1, gap + 1, gap - n, gap + n].filter(k => k !== previous && beside(k, gap, n))
    const k = choices[Math.floor(random() * choices.length)]
    undo.push(gap)
    board[gap] = board[k]
    board[k] = 0
    previous = gap
    gap = k
    if (ordered(board)) undo.length = 0
  }
  if (!undo.length) {
    board[gap] = board[gap - 1]
    board[gap - 1] = 0
    undo.push(gap)
  }
  return { board, undo }
}
