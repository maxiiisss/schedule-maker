import type { Board, Piece } from "./calendar-motion"

type Row = [colorId: string, day: number, row: number, height: number]

const board = (days: number, rows: number, pieces: Row[]): Board & { pieces: Piece[] } => ({
  days,
  rows,
  pieces: pieces.map(([colorId, day, y, h], index) => ({ id: `${colorId}-${index}`, colorId, x: day * 2, y, w: 2, h })),
})

/** Starting positions, tidy because they are also what people who turned motion off see. */
export const BOARDS = {
  /** A tall panel. */
  tall: board(5, 7, [
    ["blue", 0, 0, 2],
    ["amber", 0, 3, 3],
    ["rose", 1, 1, 3],
    ["teal", 1, 5, 2],
    ["violet", 2, 0, 2],
    ["emerald", 2, 3, 2],
    ["orange", 3, 1, 2],
    ["indigo", 3, 4, 3],
    ["sky", 4, 0, 3],
    ["rose", 4, 4, 2],
  ]),
  /** A low strip. */
  low: board(5, 3, [
    ["blue", 0, 0, 2],
    ["rose", 1, 1, 2],
    ["amber", 2, 0, 1],
    ["teal", 2, 2, 1],
    ["violet", 3, 0, 2],
    ["emerald", 4, 1, 2],
  ]),
}
