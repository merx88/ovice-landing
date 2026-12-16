// The tall shelf of rounded open compartments the bookshelf and the summary shelf
// share: a deep rounded shell, a dark plate across its front with a rounded
// opening for each compartment, and inside each opening a lining (walls and back)
// in its own colour. Optionally a thin steel ring round the front edge.
import { Path, Shape, type BufferGeometry } from 'three'
import { extrudeLow } from '../../../city/buildings/low'
import { compartment, frame, roundRectOn } from './kit'

interface ShelfSize {
  width: number
  height: number
  depth: number
  rows: number
  /** The corners of the shell, seen from the front. */
  corner: number
  /** The corners of each compartment. */
  cell: number
  /** The shell's wall round the plate, and the plate's bars between compartments. */
  margin: number
  gap: number
}

interface Shelf {
  shell: BufferGeometry
  plate: BufferGeometry
  ring: BufferGeometry
  /** Each compartment's lining, top first, and where its floor is. */
  cells: { lining: BufferGeometry; floor: number; width: number; height: number }[]
  /** Where the compartments' openings are, front to back. */
  front: number
  back: number
}

/** How much wider (m) the shell's opening is than the compartments, each side. */
const CLEAR = 0.003

export function shelf({ width, height, depth, rows, corner, cell, margin, gap }: ShelfSize): Shelf {
  const middle = height / 2
  const [cellWidth, cellHeight] = [width - margin * 2, (height - margin * 2 - gap * (rows - 1)) / rows]
  const centres = Array.from({ length: rows }, (_, row) => height - margin - cellHeight / 2 - row * (cellHeight + gap))
  // The shell: deep, open at the front over all of the plate, its opening a little wider than the compartments' (by
  // `CLEAR`), so that the plate's openings at its edges never lie in one plane with its inside
  const shell = frame(width, height, depth, corner, margin - CLEAR, 0.02).translate(0, middle, 0)
  // The plate: the shell's opening, filled but for the compartments
  const plateShape = roundRectOn(new Shape(), width - margin * 2 + 0.01, height - margin * 2 + 0.01, corner - margin)
  for (const y of centres) plateShape.holes.push(roundRectOn(new Path(), cellWidth, cellHeight, cell, 0, y - middle))
  const front = depth / 2 - 0.012
  const plate = extrudeLow(plateShape, 0.02, 0).translate(0, middle, front - 0.01)
  const ring = frame(width + 0.008, height + 0.008, 0.024, corner + 0.004, 0.022, 0.008).translate(0, middle, depth / 2 - 0.008)
  const liningDepth = depth - 0.03
  const back = front - liningDepth
  const cells = centres.map((y) => ({
    lining: compartment(cellWidth - 0.002, cellHeight - 0.002, liningDepth, cell, 0.02).translate(0, y, front - liningDepth / 2),
    floor: y - cellHeight / 2 + 0.02,
    width: cellWidth - 0.04,
    height: cellHeight - 0.04,
  }))
  return { shell, plate, ring, cells, front, back }
}
