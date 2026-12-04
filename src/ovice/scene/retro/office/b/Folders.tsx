import type { GroupProps } from '@react-three/fiber'
import { Shape, type BufferGeometry } from 'three'
import { blockLow } from '../../../city/buildings/low'
import type { RetroColor } from '../../palette'
import { box, merge, Pieces, roundRectOn, spot, type Part } from './kit'

// OF-FLD-01 · folders: four ring binders standing side by side, their spines
// to the front: beige, powder blue, beige and orange. On each spine a white
// label near the top and a finger hole ringed in steel near the foot; the white
// edges of the pages show along each one's top.
const BINDER = { width: 0.074, depth: 0.085, height: 0.27, gap: 0.008, corner: 0.012 } as const
const COLOURS: RetroColor[] = ['putty', 'powderBlue', 'putty', 'orange']
const SPINE = BINDER.depth / 2
const xs = COLOURS.map((_, index) => (index - (COLOURS.length - 1) / 2) * (BINDER.width + BINDER.gap))

const binder = blockLow(roundRectOn(new Shape(), BINDER.width, BINDER.depth, BINDER.corner), 0, BINDER.height, 0.004)
const pages = merge(xs.map((x) => box(BINDER.width - 0.016, 0.006, BINDER.depth - 0.018, x, BINDER.height + 0.001, -0.002)))
const labels = merge(xs.map((x) => box(BINDER.width - 0.028, 0.085, 0.003, x, BINDER.height - 0.085, SPINE + 0.001)))
const rings = merge(xs.map((x) => spot(0.019, x, 0.055, SPINE + 0.001)))
const holes = merge(xs.map((x) => spot(0.012, x, 0.055, SPINE + 0.0018)))

// The binders, one mesh to each colour
const byColour = new Map<RetroColor, BufferGeometry[]>()
COLOURS.forEach((color, index) => byColour.set(color, [...(byColour.get(color) ?? []), binder.clone().translate(xs[index], 0, 0)]))

const PARTS: Part[] = [
  ...[...byColour].map(([color, parts]) => ({ geometry: merge(parts), color })),
  { geometry: merge([pages, labels]), color: 'white' },
  { geometry: rings, color: 'steel' },
  { geometry: holes, color: 'charcoal' },
]

export function Folders(props: GroupProps) {
  return <Pieces parts={PARTS} {...props} />
}
