import type { GroupProps } from '@react-three/fiber'
import { Path, Shape } from 'three'
import { archShape, extrudeLow } from '../../../city/buildings/low'
import { box, button, merge, Pieces, slab, spot, type Part } from './kit'
import { tiedBox } from './props'

// OF-ACS-01 · archive shelf: a deep cream cabinet with an arched top, a thin
// steel ring round its front. Its upper half is open, lined in orange, a light
// glowing under the arch: on a cream shelf four cream binders, two grey boxes
// and a few folders; below it two cream boxes and a stack of papers tied in
// orange. Its lower half is shut by two cream doors. Two orange dots on either
// side.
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
const shelfBoard = box(OPEN.width - 0.03, 0.025, DEEP - 0.02, 0, SHELF_Y, FRONT - DEEP / 2 + 0.01)
const door = slab(0.43, 0.42, 0.02, 0.02, 0.006)
const doors = merge([door.clone().translate(-0.218, 0.26, SIZE.depth / 2), door.clone().translate(0.218, 0.26, SIZE.depth / 2)])
const seams = merge([box(0.008, 0.42, 0.012, 0, 0.26, SIZE.depth / 2), box(OPEN.width, 0.008, 0.012, 0, 0.48, SIZE.depth / 2)])

// On the shelf: four binders with the hole in each spine, two grey boxes, some folders
const Z = FRONT - DEEP / 2 + 0.03
const UP = SHELF_Y + 0.0125
const binderX = [-0.3, -0.235, -0.17, -0.105]
const greyBoxes = merge([box(0.2, 0.075, 0.24, 0.04, UP + 0.0375, Z), box(0.2, 0.075, 0.24, 0.04, UP + 0.115, Z)])
const greyLabels = merge([box(0.08, 0.02, 0.004, 0.04, UP + 0.04, Z + 0.121), box(0.08, 0.02, 0.004, 0.04, UP + 0.118, Z + 0.121)])
const folders = merge([0.21, 0.25, 0.29].map((x, index) => box(0.035, 0.21 - index * 0.01, 0.24, 0, 0.105 - index * 0.005, 0).rotateZ(-0.08).translate(x, UP, Z)))

// Under the shelf: two cream boxes with their label slots, and a tied stack of papers
const LOW = OPEN.from + 0.02
const boxes = merge([box(0.22, 0.17, 0.26, -0.3, LOW + 0.085, Z), box(0.22, 0.17, 0.26, -0.06, LOW + 0.085, Z)])
const slots = merge([box(0.09, 0.03, 0.004, -0.3, LOW + 0.1, Z + 0.131), box(0.09, 0.03, 0.004, -0.06, LOW + 0.1, Z + 0.131)])
const papers = tiedBox(0.22, 0.12, 0.24, 0.24, LOW, Z)

// The dots on either side
const dots = merge([-1, 1].flatMap((side) => [0.46, 0.25].map((y) => button(0.05, 0.012, 0, y, 0, 12).rotateY(Math.PI / 2).translate((side * SIZE.width) / 2, 0, 0))))

/** The cabinet itself, empty: always there. */
const CABINET: Part[] = [
  { geometry: merge([body, shelfBoard, doors]), color: 'cream' },
  { geometry: merge([ring, seams]), color: 'steel' },
  { geometry: merge([lining, dots]), color: 'orange' },
  { geometry: light, color: 'noteOrange', lit: true },
]

/** How many steps the shelf fills in: the boxes below, then the four binders one by one, then the grey boxes and the folders. */
const STEPS = 6

/** What is on the shelf at step `step` (0, empty, to `STEPS`, full), made once for each step. */
function partsAt(step: number): Part[] {
  const parts = [...CABINET]
  if (step >= 1) {
    parts.push({ geometry: boxes, color: 'cream' }, { geometry: slots, color: 'steel' }, { geometry: papers.band, color: 'orange' }, { geometry: papers.body, color: 'white' })
  }
  const shown = Math.min(4, Math.max(0, step - 1))
  if (shown > 0) {
    const xs = binderX.slice(0, shown)
    parts.push({ geometry: merge(xs.map((x) => box(0.06, 0.24, 0.26, x, UP + 0.12, Z))), color: 'cream' }, { geometry: merge(xs.map((x) => spot(0.012, x, UP + 0.06, Z + 0.131))), color: 'charcoal' })
  }
  if (step >= STEPS) parts.push({ geometry: greyBoxes, color: 'steel' }, { geometry: greyLabels, color: 'white' }, { geometry: folders, color: 'deckWood' })
  return parts
}
const BY_STEP = Array.from({ length: STEPS + 1 }, (_, step) => partsAt(step))

/** The archive shelf, as full as `fill` (0 empty to 1 full, the default). */
export function ArchiveShelf({ fill = 1, ...props }: GroupProps & { fill?: number }) {
  const step = Math.round(Math.min(1, Math.max(0, fill)) * STEPS)
  return <Pieces parts={BY_STEP[step]} {...props} />
}
