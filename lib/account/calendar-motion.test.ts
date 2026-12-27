import { describe, expect, it } from "vitest"

import { nextSteps, overlaps, type Piece } from "./calendar-motion"
import { BOARDS } from "./calendar-boards"

/** Repeatable "random" numbers, so a failure can be reproduced. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

/** Where a piece is part of the way through a step. Both edges move with the same easing. */
const between = (from: Piece, to: Piece, t: number) => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
  w: from.w + (to.w - from.w) * t,
  h: from.h,
})

describe.each(Object.entries(BOARDS))("calendar %s", (_, { pieces: initial, ...board }) => {
  it("never overlaps, stops or leaves the board", () => {
    const random = seeded(7)
    let pieces = initial
    let resting = new Set<string>()
    const moved = new Set<string>()
    let shared = 0
    const problems: string[] = []
    for (let turn = 0; turn < 1500; turn++) {
      const changes = nextSteps(pieces, board, resting, 2, random).flat()
      if (changes.length === 0 && resting.size === 0) problems.push(`${turn}: stuck`)
      const next = pieces.map((piece) => changes.find((change) => change.id === piece.id) ?? piece)
      for (const t of [0.1, 0.3, 0.5, 0.7, 0.9, 1]) {
        const now = pieces.map((piece, index) => between(piece, next[index], t))
        now.forEach((a, i) => {
          if (a.x < 0 || a.y < 0 || a.x + a.w > board.days * 2 || a.y + a.h > board.rows) problems.push(`${turn}: outside`)
          // Shared edges can differ by a rounding error.
          const inner = { x: a.x + 1e-6, y: a.y + 1e-6, w: a.w - 2e-6, h: a.h - 2e-6 }
          if (now.slice(i + 1).some((b) => overlaps(inner, b))) problems.push(`${turn}: overlap`)
        })
      }
      const halves = next.filter((piece) => piece.w === 1).length
      if (halves > 2) problems.push(`${turn}: more than one shared day`)
      if (halves > 0) shared++
      resting = new Set(changes.map((change) => change.id))
      for (const id of resting) moved.add(id)
      pieces = next
    }
    expect(problems).toEqual([])
    expect(moved.size).toBe(initial.length)
    // It happens, but most of the time every block has its day.
    expect(shared).toBeGreaterThan(10)
    expect(shared).toBeLessThan(1500 * 0.3)
  })
})
