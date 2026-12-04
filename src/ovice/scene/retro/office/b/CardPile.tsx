import type { GroupProps } from '@react-three/fiber'
import { Shape } from 'three'
import { blockLow } from '../../../city/buildings/low'
import { box, button, merge, Pieces, post, roundRectOn, type Part } from './kit'

// OF-CP-01 · card pile: a stack of rounded cream cards, an orange band wrapped
// round its middle from front to back with a cream button on its front. On the
// top card three orange dots at the front left, a grey tab at the back right
// and faint lines either side of the band.
const SIZE = { width: 0.25, depth: 0.18, cards: 6, card: 0.012, gap: 0.0025, corner: 0.03 } as const
const HEIGHT = SIZE.cards * (SIZE.card + SIZE.gap)
const BAND = { width: 0.05, thick: 0.006 } as const

const cardOutline = roundRectOn(new Shape(), SIZE.width, SIZE.depth, SIZE.corner)
const card = blockLow(cardOutline, 0, SIZE.card, 0)
const cards = merge(Array.from({ length: SIZE.cards }, (_, index) => card.clone().translate(0, index * (SIZE.card + SIZE.gap) + SIZE.gap, 0)))
// What shows between the cards: a darker core, a little in from their edges
const core = box(SIZE.width - 0.03, HEIGHT - 0.002, SIZE.depth - 0.02, 0, HEIGHT / 2, 0)

// The band: flat straps round the pile's middle, over the top and down the front and the back (under its foot it is not seen)
const [bw, bt] = [BAND.width, BAND.thick]
const band = merge([
  box(bw, bt, SIZE.depth + bt * 2, 0, HEIGHT + bt / 2, 0),
  box(bw, HEIGHT + bt, bt, 0, (HEIGHT + bt) / 2, SIZE.depth / 2 + bt / 2),
  box(bw, HEIGHT + bt, bt, 0, (HEIGHT + bt) / 2, -SIZE.depth / 2 - bt / 2),
])
const clasp = button(0.017, 0.012, 0, HEIGHT * 0.48, SIZE.depth / 2 + bt + 0.005, 12)

// On the top card: three dots, a tab, and lines
const TOP = HEIGHT + 0.0005
const dots = merge([-0.095, -0.08, -0.065].map((x) => post(0.0055, 0.002, x, TOP, -0.06, 8)))
const tab = box(0.06, 0.002, 0.022, 0.075, TOP + 0.001, -0.06)
const lines = merge(
  [-0.02, 0.005, 0.03, 0.055].flatMap((z) => [box(0.07, 0.0015, 0.004, -0.07, TOP + 0.0008, z), box(0.07, 0.0015, 0.004, 0.07, TOP + 0.0008, z)]),
)

const PARTS: Part[] = [
  { geometry: cards, color: 'cream' },
  { geometry: core, color: 'creamShade' },
  { geometry: merge([band, dots]), color: 'orange' },
  { geometry: clasp, color: 'card' },
  { geometry: merge([tab, lines]), color: 'putty' },
]

export function CardPile(props: GroupProps) {
  return <Pieces parts={PARTS} {...props} />
}
