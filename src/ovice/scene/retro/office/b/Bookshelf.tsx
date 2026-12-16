import type { GroupProps } from '@react-three/fiber'
import type { BufferGeometry } from 'three'
import type { RetroColor } from '../../palette'
import { button, merge, Pieces, type Part } from './kit'
import { arch, book, leaves, pot } from './props'
import { shelf } from './shelf'

// OF-BKS-01 · bookshelf: a tall rounded cream case, a thin steel ring round its
// front, and four rounded open compartments down a dark plate, orange and black
// in turn. Books stand in each, a plant on a little stack of books at the top, a
// plant in an orange pot in the second, a blue handle on a yellow block in the
// third and a pale arch in the bottom one. Two orange dots on either side.
const SIZE = { width: 1.0, height: 1.8, depth: 0.42 } as const
const CASE = shelf({ ...SIZE, rows: 4, corner: 0.14, cell: 0.09, margin: 0.05, gap: 0.035 })
const Z = (CASE.front + CASE.back) / 2 + 0.03
const DEEP = 0.26

/** Books along one compartment's floor: each `[x, width, height, tilt, colour]`. */
type Row = readonly (readonly [number, number, number, number, RetroColor])[]
const ROWS: Row[] = [
  [
    [0.08, 0.04, 0.22, 0.3, 'putty'],
    [0.16, 0.045, 0.25, 0, 'yellow'],
    [0.21, 0.045, 0.27, 0, 'blue'],
    [0.26, 0.04, 0.26, 0, 'white'],
    [0.305, 0.04, 0.28, 0, 'tomato'],
    [0.35, 0.04, 0.25, 0, 'sky'],
  ],
  [
    [-0.38, 0.045, 0.27, 0, 'blue'],
    [-0.33, 0.045, 0.25, 0, 'tomato'],
    [-0.28, 0.045, 0.28, 0, 'yellow'],
    [-0.23, 0.04, 0.26, 0, 'white'],
    [-0.17, 0.045, 0.26, -0.32, 'tomato'],
  ],
  [
    [0.1, 0.045, 0.24, 0, 'white'],
    [0.15, 0.045, 0.27, 0, 'yellow'],
    [0.2, 0.045, 0.26, 0, 'blue'],
    [0.25, 0.04, 0.28, 0, 'sky'],
    [0.3, 0.045, 0.25, 0, 'white'],
  ],
  [
    [0.05, 0.045, 0.25, 0.35, 'orange'],
    [0.15, 0.045, 0.28, 0, 'white'],
    [0.205, 0.045, 0.27, 0, 'blue'],
  ],
]

const byColour = new Map<RetroColor, BufferGeometry[]>()
const add = (color: RetroColor, geometry: BufferGeometry) => byColour.set(color, [...(byColour.get(color) ?? []), geometry])
ROWS.forEach((row, index) => {
  const floor = CASE.cells[index].floor
  for (const [x, width, height, tilt, color] of row) add(color, book(width, height, DEEP, x, floor, Z, tilt))
})

// The top compartment: a plant in a white pot on two flat books
const [top, second, third, bottom] = CASE.cells.map((cell) => cell.floor)
add('white', book(0.2, 0.03, 0.2, -0.24, top, Z))
add('putty', book(0.18, 0.03, 0.18, -0.24, top + 0.03, Z))
add('white', pot(0.04, 0.06, -0.24, top + 0.06, Z))
const smallPlant = leaves(0.12, -0.24, top + 0.12, Z)
// The second: a plant in an orange pot
add('orange', pot(0.06, 0.09, 0.22, second, Z))
const bigPlant = leaves(0.18, 0.22, second + 0.09, Z)
// The third: a blue handle on a yellow block
add('yellow', book(0.24, 0.05, 0.18, -0.2, third, Z))
add('blue', arch(0.16, 0.1, 0.03, -0.2, third + 0.05, Z))
// The bottom: a pale arch
add('white', arch(0.3, 0.2, 0.12, -0.2, bottom, Z))

// The dots on either side, low down
const dots = merge(
  [-1, 1].flatMap((side) =>
    [0.62, 0.38].map((y) => button(0.045, 0.012, 0, y, 0, 12).rotateY(Math.PI / 2).translate((side * SIZE.width) / 2, 0, 0)),
  ),
)

const PARTS: Part[] = [
  { geometry: CASE.shell, color: 'cream' },
  { geometry: CASE.ring, color: 'steel' },
  { geometry: merge([CASE.cells[0].lining, CASE.cells[2].lining, dots, ...(byColour.get('orange') ?? [])]), color: 'orange' },
  { geometry: merge([CASE.plate, CASE.cells[1].lining, CASE.cells[3].lining]), color: 'charcoal' },
  ...[...byColour].filter(([color]) => color !== 'orange').map(([color, parts]) => ({ geometry: merge(parts), color })),
  { geometry: merge([smallPlant.light, bigPlant.light]), color: 'leaf' },
  { geometry: merge([smallPlant.dark, bigPlant.dark]), color: 'leafDark' },
]

export function Bookshelf(props: GroupProps) {
  return <Pieces parts={PARTS} {...props} />
}
