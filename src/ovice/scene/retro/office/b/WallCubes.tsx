import type { GroupProps } from '@react-three/fiber'
import type { BufferGeometry } from 'three'
import type { RetroColor } from '../../palette'
import { compartment, frame, merge, Pieces, placed, type Part } from './kit'
import { arch, book, leaves, pot } from './props'

// OF-WCB-01 · wall cubes: plump cream cubes open at the front, each lined in
// orange or black: on the sheet one stands on another at the left, a third
// beside the lower one. Here two such sets, the right one mirrored, stand side
// by side, to be as wide as the wall cubes they are to replace: a row of four
// with one more on each end. In the top ones a plant in a white pot, in the
// outer lower ones books (the last leaning), in the inner lower ones a pale arch.
const CUBE = { size: 0.54, depth: 0.4, wall: 0.045, corner: 0.1, lining: 0.015 } as const
const S = CUBE.size
const FRONT = CUBE.depth / 2 - 0.012
const LINING = CUBE.depth - 0.03
const Z = FRONT - LINING / 2 + 0.02

const shell = frame(S - 0.012, S - 0.012, CUBE.depth, CUBE.corner, CUBE.wall, 0.02)
const opening = S - 0.012 - CUBE.wall * 2
const lining = compartment(opening - 0.002, opening - 0.002, LINING, CUBE.corner - CUBE.wall, CUBE.lining).translate(0, 0, FRONT - LINING / 2)

/** Where the cubes are, and what each holds. */
type Holds = 'plant' | 'books' | 'arch'
const CUBES: readonly (readonly [number, number, Holds])[] = [
  [-1.5, 1.5, 'plant'],
  [1.5, 1.5, 'plant'],
  [-1.5, 0.5, 'books'],
  [1.5, 0.5, 'books'],
  [-0.5, 0.5, 'arch'],
  [0.5, 0.5, 'arch'],
]
const LINED: Record<Holds, RetroColor> = { plant: 'orange', books: 'charcoal', arch: 'orange' }
/** The books in a lower outer cube, from its outer side in: `[offset, width, height, colour]`; the last leans in. */
const BOOKS: readonly (readonly [number, number, number, RetroColor])[] = [
  [-0.14, 0.05, 0.3, 'powderBlue'],
  [-0.085, 0.05, 0.28, 'cream'],
  [-0.03, 0.05, 0.3, 'blue'],
  [0.04, 0.05, 0.28, 'orange'],
]

const parts = new Map<RetroColor, BufferGeometry[]>()
const add = (color: RetroColor, geometry: BufferGeometry) => parts.set(color, [...(parts.get(color) ?? []), geometry])
const plants = { light: [] as BufferGeometry[], dark: [] as BufferGeometry[] }
for (const [col, row, holds] of CUBES) {
  const [x, y] = [col * S, row * S]
  add('cream', placed(shell, x, y, 0))
  add(LINED[holds], placed(lining, x, y, 0))
  const floor = y - opening / 2 + CUBE.lining
  const side = Math.sign(col)
  if (holds === 'plant') {
    add('white', pot(0.065, 0.1, x, floor, Z))
    const plant = leaves(0.2, x, floor + 0.1, Z)
    plants.light.push(plant.light)
    plants.dark.push(plant.dark)
  } else if (holds === 'books') {
    BOOKS.forEach(([offset, width, height, color], index) =>
      add(color, book(width, height, 0.24, x - side * offset, floor, Z, index === BOOKS.length - 1 ? side * 0.3 : 0)),
    )
  } else add('cream', arch(0.26, 0.17, 0.12, x, floor, Z))
}

const PARTS: Part[] = [
  ...[...parts].map(([color, list]) => ({ geometry: merge(list), color })),
  { geometry: merge(plants.light), color: 'leaf' },
  { geometry: merge(plants.dark), color: 'leafDark' },
]

export function WallCubes(props: GroupProps) {
  return <Pieces parts={PARTS} {...props} />
}
