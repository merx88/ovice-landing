import type { GroupProps } from '@react-three/fiber'
import { Path, Shape } from 'three'
import { archShape, extrudeLow } from '../../../city/buildings/low'
import type { RetroColor } from '../../palette'
import { box, button, merge, Pieces, slab, type Part } from './kit'

// OF-ACS-01 · archive shelf: a deep cream cabinet with an arched top, a thin
// steel ring round its front. Its upper half is open, lined in orange, a light
// glowing under the arch, a cream shelf across it; as it fills, low-poly books
// of many colours stand in it, a row on its floor and a row on the shelf. Its
// lower half is shut by two cream doors. Two orange dots on either side.
const SIZE = { width: 1.0, height: 1.28, depth: 0.39 } as const
const OPEN = { from: 0.5, width: 0.9, top: SIZE.height - 0.05 } as const
const SHELF_Y = 0.87

/** An arch `width` across from `from` up to `top` round (x = 0), traced onto `path`. */
function archOn<T extends Path>(path: T, width: number, from: number, top: number, steps = 8): T {
  const r = width / 2
  path.moveTo(-r, from)
  path.lineTo(r, from)
  path.lineTo(r, top - r)
  for (let step = 1; step < steps; step++) {
    const angle = (step / steps) * Math.PI
    path.lineTo(Math.cos(angle) * r, top - r + Math.sin(angle) * r)
  }
  path.lineTo(-r, top - r)
  return path
}

// The cabinet: the arch, the opening cut through it
const bodyShape = archShape(SIZE.width, SIZE.height, 8)
bodyShape.holes.push(archOn(new Path(), OPEN.width, OPEN.from, OPEN.top))
const body = extrudeLow(bodyShape, SIZE.depth, 0.02)
// The steel ring round its front edge, its foot along the floor
const ringShape = archShape(SIZE.width + 0.008, SIZE.height + 0.004, 8)
ringShape.holes.push(archOn(new Path(), SIZE.width - 0.04, 0.02, SIZE.height - 0.02))
const ring = extrudeLow(ringShape, 0.024, 0.008).translate(0, 0, SIZE.depth / 2 - 0.008)
// The orange lining of the opening: its walls and its back
const FRONT = SIZE.depth / 2 - 0.01
const DEEP = SIZE.depth - 0.03
const liningShape = archOn(new Shape(), OPEN.width - 0.002, OPEN.from, OPEN.top - 0.001)
liningShape.holes.push(archOn(new Path(), OPEN.width - 0.04, OPEN.from + 0.02, OPEN.top - 0.02))
const lining = merge([
  extrudeLow(liningShape, DEEP, 0).translate(0, 0, FRONT - DEEP / 2),
  extrudeLow(archOn(new Shape(), OPEN.width - 0.002, OPEN.from, OPEN.top - 0.001), 0.02, 0).translate(0, 0, FRONT - DEEP + 0.01),
])
const BACK = FRONT - DEEP + 0.02
const light = slab(0.3, 0.025, 0.02, 0.012).translate(0, 1.15, BACK + 0.01)

// The shelf across the opening, and the doors under it
// Its front half a centimetre behind the lining's: never in one plane with it where its ends meet the lining's walls
const shelfBoard = box(OPEN.width - 0.03, 0.025, DEEP - 0.02, 0, SHELF_Y, FRONT - DEEP / 2 + 0.005)
const door = slab(0.43, 0.42, 0.02, 0.02, 0.006)
const doors = merge([door.clone().translate(-0.218, 0.26, SIZE.depth / 2), door.clone().translate(0.218, 0.26, SIZE.depth / 2)])
const seams = merge([box(0.008, 0.42, 0.012, 0, 0.26, SIZE.depth / 2), box(OPEN.width, 0.008, 0.012, 0, 0.48, SIZE.depth / 2)])

// The books: each a plain box (twelve triangles), its spine to the front. A row on the cabinet's floor across
// the opening, then a shorter row on the shelf, inside the arch (shorter books at its ends, where it curves down)
const Z = FRONT - DEEP / 2 + 0.03
const UP = SHELF_Y + 0.0125
const LOW = OPEN.from + 0.02
const BOOK = { width: 0.058, gap: 0.006, depth: 0.22 } as const
const BOOK_COLOURS: readonly RetroColor[] = ['tomato', 'royalBlue', 'gold', 'leaf', 'cream', 'berry', 'teal', 'cocoa']
interface Book {
  x: number
  y: number
  height: number
  color: RetroColor
}
/** `count` books side by side on a floor at `y`, round x = 0, each as tall as `height` says of its place along the row (−1 … 1). */
function row(count: number, y: number, height: (along: number) => number, first: number): Book[] {
  const span = count * BOOK.width + (count - 1) * BOOK.gap
  return Array.from({ length: count }, (_, k) => {
    const x = -span / 2 + BOOK.width / 2 + k * (BOOK.width + BOOK.gap)
    // A little taller or shorter each, by its place, the same every time
    const jitter = ((k * 37 + first * 11) % 5) * 0.012
    return { x, y, height: height((x / span) * 2) - jitter, color: BOOK_COLOURS[(k * 3 + first) % BOOK_COLOURS.length] }
  })
}
const ARCH_R = OPEN.width / 2 - 0.02
const ARCH_MIDDLE = OPEN.top - OPEN.width / 2
/** How tall a book on the shelf may be at `x`, under the arch. */
const underArch = (x: number) => Math.sqrt(Math.max(0, ARCH_R * ARCH_R - (Math.abs(x) + BOOK.width / 2) ** 2)) + ARCH_MIDDLE - UP - 0.03
/** Every book the cabinet holds, in the order they come: the bottom row from the left, then the shelf's. */
const BOOKS: readonly Book[] = [
  ...row(12, LOW, () => 0.27, 0),
  ...row(9, UP, () => 0.24, 5).map((book) => ({ ...book, height: Math.min(book.height, underArch(book.x)) })),
]
/** How many books a full archive shelf holds: it fills a book at a time. */
export const SHELF_BOOKS = BOOKS.length

// The dots on either side
const dots = merge(
  [-1, 1].flatMap((side) =>
    [0.46, 0.25].map((y) => button(0.05, 0.012, 0, y, 0, 12).rotateY(Math.PI / 2).translate((side * SIZE.width) / 2, 0, 0)),
  ),
)

/** The cabinet itself, empty: always there. */
const CABINET: Part[] = [
  { geometry: merge([body, shelfBoard, doors]), color: 'cream' },
  { geometry: merge([ring, seams]), color: 'steel' },
  { geometry: merge([lining, dots]), color: 'orange' },
  { geometry: light, color: 'noteOrange', lit: true },
]

/** What is on the shelf with `count` books in it (0, empty, to `SHELF_BOOKS`, full), made once for each count. */
function partsAt(count: number): Part[] {
  const books = BOOKS.slice(0, count)
  const colours = [...new Set(books.map((book) => book.color))]
  return [
    ...CABINET,
    ...colours.map((color) => {
      const ofColour = books.filter((book) => book.color === color)
      const geometry = merge(ofColour.map((book) => box(BOOK.width, book.height, BOOK.depth, book.x, book.y + book.height / 2, Z)))
      return { geometry, color }
    }),
  ]
}
const BY_COUNT = Array.from({ length: SHELF_BOOKS + 1 }, (_, count) => partsAt(count))

/** The archive shelf, as full as `fill` (0 empty to 1 full, the default). */
export function ArchiveShelf({ fill = 1, ...props }: GroupProps & { fill?: number }) {
  const count = Math.round(Math.min(1, Math.max(0, fill)) * SHELF_BOOKS)
  return <Pieces parts={BY_COUNT[count]} {...props} />
}
