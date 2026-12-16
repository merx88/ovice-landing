import type { GroupProps } from '@react-three/fiber'
import { doorFrame, extrudeLow } from '../../../city/buildings/low'
import { box, button, capsuleRect, merge, Pieces, slab, type Part } from './kit'

// OF-MDB-01 · mood board: a thick cream frame, its top corners rounded more
// than its bottom ones, round a recessed orange felt panel. A glowing strip
// along its top; pinned on the felt a sunset photo, a card with an arch, a
// grey photo, a strip of yellow-to-orange swatches, a dotted grid card and two
// yellow sticky notes. It stands on the floor, its back flat for a wall.
const SIZE = { width: 2.0, height: 1.4, depth: 0.18, top: 0.3, bottom: 0.12, rim: 0.1 } as const
const MIDDLE = SIZE.height / 2
/** Where the felt's face is: set back into the frame. */
const FELT = SIZE.depth / 2 - 0.035
/** Where what is pinned to the felt has its face. */
const PIN = FELT + 0.008

// The frame: the outline with the felt's outline cut out of it
const rimShape = (() => {
  const shape = capsuleRect(SIZE.width, SIZE.height, SIZE.top, SIZE.bottom)
  shape.holes.push(capsuleRect(SIZE.width - SIZE.rim * 2, SIZE.height - SIZE.rim * 2, SIZE.top - SIZE.rim, SIZE.bottom - SIZE.rim / 2))
  return shape
})()
// Its bevel well under half the rim: a bevel eats into the rim from both of its edges
const rim = extrudeLow(rimShape, SIZE.depth, 0.03).translate(0, MIDDLE, 0)
const felt = extrudeLow(
  capsuleRect(SIZE.width - SIZE.rim * 2 + 0.01, SIZE.height - SIZE.rim * 2 + 0.01, SIZE.top - SIZE.rim, SIZE.bottom - SIZE.rim / 2),
  SIZE.depth - 0.035,
  0,
)
  .translate(0, MIDDLE, -0.0175)

/** A card pinned to the felt: `width` × `height`, its middle at (x, y), turned by `tilt`. */
const card = (width: number, height: number, x: number, y: number, tilt = 0) =>
  box(width, height, 0.012, 0, 0, 0).rotateZ(tilt).translate(x, y, PIN)
/** Something printed on a card: a little in front of it. */
const print = (width: number, height: number, x: number, y: number, tilt = 0) =>
  box(width, height, 0.006, 0, 0, 0).rotateZ(tilt).translate(x, y, PIN + 0.008)

const PHOTO = { x: -0.6, y: 1.0 } as const
const ARCH = { x: -0.16, y: 0.72 } as const
const GREY = { x: 0.2, y: 0.98 } as const
const STRIP = { x: 0.64, y: 0.86 } as const
const GRID = { x: -0.62, y: 0.4 } as const

const cards = merge([
  card(0.44, 0.36, PHOTO.x, PHOTO.y, 0.03),
  card(0.4, 0.48, ARCH.x, ARCH.y),
  card(0.32, 0.34, GREY.x, GREY.y, -0.04),
  card(0.2, 0.56, STRIP.x, STRIP.y),
  card(0.34, 0.32, GRID.x, GRID.y),
])
// The sunset: a peach sky over a band of ground, the sun sinking between
const sky = print(0.38, 0.2, PHOTO.x - 0.003, PHOTO.y + 0.04, 0.03)
const ground = print(0.38, 0.08, PHOTO.x + 0.003, PHOTO.y - 0.1, 0.03)
const sun = button(0.035, 0.008, PHOTO.x, PHOTO.y - 0.045, PIN + 0.009, 10)
// The arch on its card, and a grey photo with a pale arch in it
const arch = extrudeLow(doorFrame(0.26, 0.3, 0.13, 0.055), 0.01, 0).translate(ARCH.x, ARCH.y - 0.17, PIN + 0.01)
const greyPhoto = print(0.26, 0.26, GREY.x, GREY.y + 0.01, -0.04)
// Four swatches down the strip, yellow at the top to orange at the foot
const swatch = (index: number) => print(0.14, 0.1, STRIP.x, STRIP.y + 0.19 - index * 0.125)
// The grid card's dots, a few faint lines across and down
const gridLines = merge([
  ...[-0.08, 0, 0.08].map((dy) => print(0.26, 0.008, GRID.x, GRID.y + dy)),
  ...[-0.09, 0, 0.09].map((dx) => print(0.008, 0.24, GRID.x + dx, GRID.y)),
])
// Two sticky notes, the second over the first's corner
const notes = merge([card(0.18, 0.18, 0.22, 0.44, 0.06), card(0.18, 0.18, 0.4, 0.3, -0.08).translate(0, 0, 0.01)])
// The pins at the cards' tops
const pins = merge(
  [
    [PHOTO.x, PHOTO.y + 0.16],
    [GREY.x, GREY.y + 0.15],
    [STRIP.x, STRIP.y + 0.26],
    [ARCH.x + 0.14, ARCH.y + 0.21],
  ].map(([x, y]) => button(0.02, 0.02, x, y, PIN + 0.016, 8)),
)
// The light along the top of the felt
const light = slab(0.72, 0.05, 0.02, 0.025).translate(0, SIZE.height - SIZE.rim - 0.09, FELT + 0.01)

const PARTS: Part[] = [
  { geometry: rim, color: 'cream' },
  { geometry: felt, color: 'orange' },
  { geometry: light, color: 'noteOrange', lit: true },
  { geometry: cards, color: 'white' },
  { geometry: sky, color: 'peach' },
  { geometry: merge([ground, arch, gridLines]), color: 'putty' },
  { geometry: merge([sun, swatch(3)]), color: 'orange' },
  { geometry: merge([pins, greyPhoto]), color: 'steel' },
  { geometry: merge([swatch(0), notes]), color: 'noteYellow' },
  { geometry: swatch(1), color: 'yellow' },
  { geometry: swatch(2), color: 'yellowShade' },
]

export function MoodBoard(props: GroupProps) {
  return <Pieces parts={PARTS} {...props} />
}
