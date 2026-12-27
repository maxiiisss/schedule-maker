import { timeToMinutes } from "./time"

/** Minimal shape needed to compute horizontal layout within a day column. */
export interface TimedBlock {
  id: string
  start: string
  end: string
}

/** Horizontal placement of a block when it shares time with others. */
export interface BlockLayout {
  /** Zero-based column index within the overlap group. */
  column: number
  /** Total columns in the overlap group (blocks split width equally). */
  totalColumns: number
}

/**
 * Assign side-by-side columns to blocks that overlap in time on the same day.
 *
 * Pure domain logic: the grid component only applies these values as CSS.
 * Algorithm: greedy column packing, one group of overlapping blocks at a time.
 */
export function layoutOverlappingBlocks(
  blocks: TimedBlock[],
): Map<string, BlockLayout> {
  const result = new Map<string, BlockLayout>()
  if (blocks.length === 0) return result

  const sorted = [...blocks].sort(
    (a, b) =>
      timeToMinutes(a.start) - timeToMinutes(b.start) ||
      timeToMinutes(b.end) - timeToMinutes(a.end),
  )

  // Blocks of the group being filled: each one overlaps, directly or through others, with the rest.
  let group: string[] = []
  let groupEnd = Number.NEGATIVE_INFINITY
  let columnEndTimes: number[] = []
  const closeGroup = () => {
    for (const id of group) result.set(id, { column: result.get(id)?.column ?? 0, totalColumns: columnEndTimes.length })
    group = []
    columnEndTimes = []
  }

  for (const block of sorted) {
    const start = timeToMinutes(block.start)
    const end = timeToMinutes(block.end)
    // Sorted by start, so nothing later can touch a group that has already ended.
    if (start >= groupEnd) closeGroup()

    const freeColumn = columnEndTimes.findIndex((columnEnd) => columnEnd <= start)
    const column = freeColumn === -1 ? columnEndTimes.length : freeColumn
    columnEndTimes[column] = end
    groupEnd = group.length === 0 ? end : Math.max(groupEnd, end)
    group.push(block.id)
    result.set(block.id, { column, totalColumns: 1 })
  }
  closeGroup()

  return result
}
