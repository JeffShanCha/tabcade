// Hand-drawn miniatures. Each row uses 1 for ink and 0 for paper.
export const pictures = [
  ['Heart', 'Coração', '01010 11111 11111 01110 00100'],
  ['Rocket', 'Foguete', '00100 01110 01110 11111 10101'],
  ['Tea', 'Chá', '10100 01000 11111 11101 11111'],
  ['Note', 'Nota musical', '01111 01001 01001 11011 11011'],
  ['Anchor', 'Âncora', '00100 01110 00100 10101 01110'],
  ['Flower', 'Flor', '01110 11011 01110 00101 00110'],
  ['Cat', 'Gato', '1000001 1100011 1111111 1011101 1110111 0111110 0011100'],
  ['Tree', 'Árvore', '0001000 0011100 0111110 0011100 0111110 1111111 0001000'],
  ['Crown', 'Coroa', '0001000 1001001 1101011 1111111 0111110 0000000 0111110'],
  ['Ship', 'Barco', '0001000 0011010 0111011 1111011 0001000 1111111 0111110'],
  ['Gem', 'Gema', '0111110 1101011 1111111 0111110 0011100 0001000 0000000'],
  ['Camera', 'Câmera', '0011100 1111111 1100011 1101011 1100011 1111111 0000000']
].map(([en, pt, rows]) => ({ en, pt, rows: rows.split(' ') }))

export function groups(line) {
  const runs = line.match(/1+/g)
  return runs ? runs.map(run => run.length) : [0]
}

export function lines(rows) {
  const columns = rows.map((_, i) => rows.map(row => row[i]).join(''))
  return [...rows, ...columns].map(groups)
}

export function neighbors(index, size) {
  const around = []
  const x = index % size,
    y = Math.floor(index / size)
  for (let row = Math.max(0, y - 1); row <= Math.min(y + 1, size - 1); row++) {
    for (let col = Math.max(0, x - 1); col <= Math.min(x + 1, size - 1); col++) {
      if (row * size + col !== index) around.push(row * size + col)
    }
  }
  return around
}

export function field(size, count, first, rand = Math.random) {
  const safe = new Set([first, ...neighbors(first, size)])
  const cells = Array.from({ length: size * size }, (_, i) => i).filter(i => !safe.has(i))
  if (count > cells.length) throw RangeError('Too many mines')
  const mines = new Set()
  for (let i = 0; i < count; i++) mines.add(cells.splice(Math.floor(rand() * cells.length), 1)[0])
  return Array.from({ length: size * size }, (_, i) =>
    mines.has(i) ? -1 : neighbors(i, size).filter(n => mines.has(n)).length
  )
}

export function uncover(board, cells, first) {
  const stack = [first]
  while (stack.length) {
    const i = stack.pop()
    if (cells[i] || board[i] < 0) continue
    cells[i] = 1
    if (board[i] === 0) stack.push(...neighbors(i, Math.sqrt(board.length)))
  }
}
