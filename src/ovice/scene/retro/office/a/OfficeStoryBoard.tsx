import type { GroupProps } from '@react-three/fiber'
import { Shape } from 'three'
import { boxes, doorFrame, extrudeLow } from '../../../city/buildings/low'
import { roundedFrameShape } from '../../../geometry'
import { glow, toy } from '../../materials'
import { join, panel, post } from './parts'

// OF-SBD-01 · story board: a thick cream frame with round corners, lined in
// orange, round a dark board on two short steel posts; a glowing strip along
// its top, and on the board a row of three picture cards joined by arrows
// (two hills, then an arch) over a row of three note cards.
const BOARD = { width: 1.8, height: 1.12, corner: 0.2, depth: 0.22, wall: 0.08, foot: 0.18 } as const
const CARD = { width: 0.27, height: 0.21, gap: 0.5, top: 0.27, notes: -0.08 } as const

const middle = BOARD.foot + BOARD.height / 2
const face = BOARD.depth / 2 - 0.03

/** A hill: a low triangle `width` across, its foot's middle on the origin. */
function hill(width: number, height: number): Shape {
  const shape = new Shape()
  shape.moveTo(-width / 2, 0)
  shape.lineTo(width / 2, 0)
  shape.lineTo(width * 0.1, height)
  return shape
}
/** An arrow pointing right: a shaft and a head. */
function arrow(): Shape {
  const shape = new Shape()
  shape.moveTo(-0.05, -0.006)
  shape.lineTo(0.02, -0.006)
  shape.lineTo(0.02, -0.022)
  shape.lineTo(0.05, 0)
  shape.lineTo(0.02, 0.022)
  shape.lineTo(0.02, 0.006)
  shape.lineTo(-0.05, 0.006)
  return shape
}

const xs = [-CARD.gap, 0, CARD.gap]
const pictureY = middle + CARD.top - 0.1
const noteY = middle + CARD.notes - 0.1
const cardZ = face + 0.01
/** Something flat laid on a card's face. */
const onCard = (shape: Shape, x: number, y: number) => extrudeLow(shape, 0.008, 0).translate(x, y, cardZ + 0.012)

/** Cream: the frame (and, below, the arrows). */
const frame = extrudeLow(roundedFrameShape(BOARD.width, BOARD.height, BOARD.corner, BOARD.wall), BOARD.depth, 0.025).translate(0, middle, 0)
/** Orange: the lining inside the frame, the hills of the first picture, the arch of the third and the notes' title lines. */
const orange = join(
  extrudeLow(
    roundedFrameShape(BOARD.width - BOARD.wall * 2 + 0.01, BOARD.height - BOARD.wall * 2 + 0.01, BOARD.corner - BOARD.wall, 0.03),
    BOARD.depth - 0.03,
    0.006,
  ).translate(0, middle, -0.012),
  onCard(hill(0.2, 0.09), xs[0], pictureY - CARD.height / 2 + 0.03),
  onCard(doorFrame(0.1, 0.13, 0.05, 0.03, 3), xs[2], pictureY - CARD.height / 2 + 0.04),
  ...xs.map((x) => boxes([[0.12, 0.016, 0.008, x - 0.04, noteY + 0.05, cardZ + 0.012]])),
)
/** Paper: the six cards. */
const cards = boxes(xs.flatMap((x) => [pictureY, noteY].map((y) => [CARD.width, CARD.height, 0.02, x, y, cardZ] as const)))
/** Pale blue: the hills of the second picture and a far hill in the first. */
const blue = join(
  onCard(hill(0.22, 0.08), xs[1], pictureY - CARD.height / 2 + 0.03),
  onCard(hill(0.12, 0.05), xs[0] + 0.05, pictureY - CARD.height / 2 + 0.03).translate(0, 0, -0.004),
)
/** Dark: the text lines on the notes (with the board, below). */
const lines = join(
  ...xs.flatMap((x) =>
    [0, 1, 2].map((row) => boxes([[0.18 - row * 0.03, 0.012, 0.008, x - 0.01 - row * 0.015, noteY - row * 0.035, cardZ + 0.012]])),
  ),
)
/** The arrows between the pictures, cream as the frame. */
const arrows = join(...[-CARD.gap / 2, CARD.gap / 2].map((x) => onCard(arrow(), x, pictureY).translate(0, 0, -0.02)))
/** The dark board, the glowing strip over the cards, and the steel posts. */
const board = panel(BOARD.width - BOARD.wall * 2 + 0.02, BOARD.height - BOARD.wall * 2 + 0.02, BOARD.corner - BOARD.wall, 0.04, 0, 0, middle, face - 0.025)
const strip = panel(0.62, 0.03, 0.015, 0.02, 0, 0, middle + BOARD.height / 2 - BOARD.wall - 0.07, face)
const cream = join(frame, arrows)
const dark = join(board, lines)
const posts = join(...[-1, 1].map((side) => post(0.05, BOARD.foot + 0.06, side * 0.55, 0, 0, 12)))

export function OfficeStoryBoard(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} />
      <mesh geometry={dark} material={toy('charcoal')} />
      <mesh geometry={cards} material={toy('card')} />
      <mesh geometry={blue} material={toy('powderBlue')} />
      <mesh geometry={strip} material={glow('orange', 0.9)} />
      <mesh geometry={posts} material={toy('steel')} castShadow />
    </group>
  )
}
