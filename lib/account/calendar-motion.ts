/**
 * Rules for the decorative calendar beside the account forms: which block moves next, and where.
 * It looks random, but blocks never overlap or pass through each other, not even on the way.
 */

/** Columns are half days, so two blocks can share a day side by side. */
export interface Piece {
  id: string
  colorId: string
  /** Left edge in half days. */
  x: number
  /** Top edge in rows. */
  y: number
  /** 2 fills the day, 1 shares it. */
  w: 1 | 2
  h: number
}

/** How often, per turn, two blocks may end up sharing a day. Any more and the week looks crowded. */
const SHARING_CHANCE = 0.12

export interface Board {
  days: number
  rows: number
}

type Box = Pick<Piece, "x" | "y" | "h"> & { w: number }

export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

/** Everything a piece covers while it goes in a straight line from one place to the other. */
function swept(from: Box, to: Box): Box {
  const x = Math.min(from.x, to.x)
  const y = Math.min(from.y, to.y)
  return {
    x,
    y,
    w: Math.max(from.x + from.w, to.x + to.w) - x,
    h: Math.max(from.y + from.h, to.y + to.h) - y,
  }
}

const inside = (box: Box, { days, rows }: Board) =>
  box.x >= 0 && box.y >= 0 && box.x + box.w <= days * 2 && box.y + box.h <= rows

/** The day a piece is in, as the left edge of a full-width block. */
const dayStart = (piece: Piece) => piece.x - (piece.x % 2)

/** All the steps a piece can take: each one is the list of pieces that change, together. */
function stepsFor(piece: Piece, pieces: Piece[], board: Board): Piece[][] {
  const others = pieces.filter((other) => other.id !== piece.id)
  const free = (to: Piece, among: Piece[]) => {
    const path = swept(piece, to)
    return inside(to, board) && !among.some((other) => overlaps(path, other))
  }
  const day = dayStart(piece)
  const steps: Piece[][] = []

  if (piece.w === 1) {
    const partner = others.find((other) => other.w === 1 && dayStart(other) === day && overlaps({ ...piece, x: day, w: 2 }, other))
    const rest = others.filter((other) => other !== partner)
    // Leave towards the outside, never across the partner, and both get a full day back.
    const to: Piece = { ...piece, x: piece.x === day ? day - 2 : day + 2, w: 2 }
    const widened = partner && { ...partner, x: day, w: 2 as const }
    if (free(to, rest) && !(widened && rest.some((other) => overlaps(widened, other)))) {
      steps.push(widened ? [to, widened] : [to])
    }
    return steps
  }

  for (const [dx, dy] of [[2, 0], [-2, 0], [0, 1], [0, -1]]) {
    for (let distance = 1; ; distance++) {
      const to = { ...piece, x: piece.x + dx * distance, y: piece.y + dy * distance }
      if (!free(to, others)) break
      steps.push([to])
    }
  }

  // Share the next day with the block that is in the way, each one taking half.
  for (const side of [2, -2]) {
    const target = { ...piece, x: day + side }
    const inTheWay = others.filter((other) => overlaps(target, other))
    if (!inside(target, board) || inTheWay.length !== 1 || inTheWay[0].w !== 2) continue
    const host = inTheWay[0]
    // The newcomer takes the half it reaches first, so they never cross.
    steps.push([
      { ...piece, x: side > 0 ? target.x : target.x + 1, w: 1 },
      { ...host, x: side > 0 ? host.x + 1 : host.x, w: 1 },
    ])
  }
  return steps
}

const isSharing = (step: Piece[]) => step.some((piece) => piece.w === 1)

/**
 * Up to `count` steps that can happen at the same time. Pieces in `resting` just moved, so they
 * wait: otherwise the same block would go back and forth. At most one day is shared at a time, and
 * the blocks that share it are the first to be asked to leave.
 */
export function nextSteps(
  pieces: Piece[],
  board: Board,
  resting: ReadonlySet<string>,
  count: number,
  random: () => number,
): Piece[][] {
  const chosen: Piece[][] = []
  const taken: Box[] = []
  const waiting = pieces.filter((piece) => !resting.has(piece.id))
  const sharing = waiting.filter((piece) => piece.w === 1)
  let canShare = !pieces.some((piece) => piece.w === 1) && random() < SHARING_CHANCE

  while (waiting.length > 0 && chosen.length < count) {
    const next = sharing.pop() ?? waiting[Math.floor(random() * waiting.length)]
    const [piece] = waiting.splice(waiting.indexOf(next), 1)
    const moving = new Set(chosen.flat().map((moved) => moved.id))
    if (moving.has(piece.id)) continue
    const steps = stepsFor(piece, pieces, board).filter((step) =>
      (canShare || !isSharing(step)) && step.every((to) => {
        const from = pieces.find((other) => other.id === to.id)!
        return !moving.has(to.id) && !taken.some((box) => overlaps(swept(from, to), box))
      }),
    )
    if (steps.length === 0) continue
    const step = steps[Math.floor(random() * steps.length)]
    chosen.push(step)
    if (isSharing(step)) canShare = false
    for (const to of step) taken.push(swept(pieces.find((other) => other.id === to.id)!, to))
  }
  return chosen
}
