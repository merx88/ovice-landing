import type { GroupProps } from '@react-three/fiber'
import type { BufferGeometry } from 'three'
import { box, button, merge, Pieces, spot, type Part } from './kit'
import { arch, leaves, pot, tiedBox } from './props'
import { shelf } from './shelf'

// OF-SMS-01 · summary shelf: a deep rounded silver case ringed in steel at its front, four rounded open
// compartments down a dark plate, orange and black in turn, holding the
// summaries: cream boxes tied with orange bands, rows of cream binders (one
// orange) with the hole in each spine, a plant in a white pot and pale arches.
// The sheet's shelf is tall and narrow; this one is as wide and low as the
// summary shelf it is to replace, its four compartments long.
const SIZE = { width: 1.66, height: 1.12, depth: 0.66 } as const
const CASE = shelf({ ...SIZE, rows: 4, corner: 0.12, cell: 0.07, margin: 0.05, gap: 0.03 })
const Z = CASE.front - 0.2
const DEEP = 0.3
const [first, second, third, fourth] = CASE.cells.map((cell) => cell.floor)

const cream: BufferGeometry[] = []
const orange: BufferGeometry[] = []
const holes: BufferGeometry[] = []
const white: BufferGeometry[] = []

/** A box tied in orange, its clasp on the band's front. */
function tied(width: number, height: number, x: number, floor: number) {
  const { body, band } = tiedBox(width, height, DEEP, x, floor, Z)
  cream.push(body)
  orange.push(band)
  white.push(button(0.014, 0.008, x, floor + height / 2, Z + DEEP / 2 + 0.008, 8))
}
/** Binders side by side from `x`, every `orangeAt` one orange; the hole near the foot of each spine. */
function binders(count: number, x: number, floor: number, orangeAt = -1) {
  for (let index = 0; index < count; index++) {
    const at = x + index * 0.062
    ;(index === orangeAt ? orange : cream).push(box(0.056, 0.17, DEEP, at, floor + 0.085, Z))
    holes.push(spot(0.011, at, floor + 0.04, Z + DEEP / 2 + 0.001))
  }
}

// The top: tied boxes, one on another at the left, and a plant at the right
tied(0.24, 0.08, -0.55, first)
tied(0.22, 0.07, -0.55, first + 0.08)
tied(0.24, 0.08, -0.25, first)
tied(0.24, 0.08, 0.2, first)
white.push(pot(0.05, 0.07, 0.56, first, Z))
const plant = leaves(0.13, 0.56, first + 0.07, Z)
// The second: binders and tied boxes
binders(4, -0.7, second)
tied(0.24, 0.07, -0.22, second)
tied(0.22, 0.07, -0.22, second + 0.07)
binders(3, 0.12, second)
tied(0.24, 0.08, 0.55, second)
// The third: a row of tied boxes, two stacked
tied(0.24, 0.08, -0.5, third)
tied(0.24, 0.08, -0.18, third)
tied(0.22, 0.07, -0.18, third + 0.08)
tied(0.24, 0.08, 0.16, third)
tied(0.24, 0.08, 0.48, third)
// The bottom: binders, the last of them orange, and pale arches
binders(3, -0.7, fourth, 2)
white.push(arch(0.2, 0.15, 0.1, -0.32, fourth, Z))
binders(3, 0.1, fourth, 2)
white.push(arch(0.2, 0.15, 0.1, 0.55, fourth, Z))

const PARTS: Part[] = [
  // Its silver case: the palette's steel reads dark on so large a side, its whiteboard grey as the sheet's silver
  { geometry: CASE.shell, color: 'whiteboard' },
  { geometry: CASE.ring, color: 'steel' },
  { geometry: merge([CASE.plate, CASE.cells[1].lining, CASE.cells[3].lining, ...holes]), color: 'charcoal' },
  { geometry: merge([CASE.cells[0].lining, CASE.cells[2].lining, ...orange]), color: 'orange' },
  { geometry: merge(cream), color: 'cream' },
  { geometry: merge(white), color: 'white' },
  { geometry: plant.light, color: 'leaf' },
  { geometry: plant.dark, color: 'leafDark' },
]

export function SummaryShelf(props: GroupProps) {
  return <Pieces parts={PARTS} {...props} />
}
