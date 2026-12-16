// Small builders shared by group e's office furniture, all cut low (see `docs/3d-asset-rules.md`), beside
// group c's rounded boxes, rods and balls.
import { Shape, type BufferGeometry } from 'three'
import { blockLow, disc, extrudeLow } from '../../../city/buildings/low'

export { ball, merged, rod, rodZ, roundBox } from '../c/parts'

/** A drum standing on y: a disc of `radius` in `sides` from `base` up `height`, its rims rounded by `bevel`. */
export const puck = (radius: number, height: number, base: number, bevel: number, sides = 16): BufferGeometry =>
  blockLow(disc(radius, sides), base, height, bevel)

/** The same drum facing the front (+z), `depth` deep and centred on the origin: a dial, a hub, a door. */
export const puckZ = (radius: number, depth: number, bevel: number, sides = 16): BufferGeometry => extrudeLow(disc(radius, sides), depth, bevel)

/** A pill `width` × `height` (x, y) centred on the origin, its round ends each in `steps` pieces. */
function pillShape(width: number, height: number, steps = 3): Shape {
  const r = height / 2
  const x = Math.max(0, width / 2 - r)
  const shape = new Shape()
  shape.moveTo(-x, -r)
  shape.lineTo(x, -r)
  for (let step = 1; step <= steps; step++) {
    const angle = -Math.PI / 2 + (step / steps) * Math.PI
    shape.lineTo(x + Math.cos(angle) * r, Math.sin(angle) * r)
  }
  shape.lineTo(-x, r)
  for (let step = 1; step <= steps; step++) {
    const angle = Math.PI / 2 + (step / steps) * Math.PI
    shape.lineTo(-x + Math.cos(angle) * r, Math.sin(angle) * r)
  }
  return shape
}

/** A flat pill facing the front: a status light, a label, a slot. */
export const pill = (width: number, height: number, depth: number, bevel = 0): BufferGeometry => extrudeLow(pillShape(width, height), depth, bevel)

/** A piece of a flat ring between `inner` and `outer`, from angle `from` round to `to` (radians, anticlockwise from +x), in `steps` pieces. */
export function sectorShape(outer: number, inner: number, from: number, to: number, steps: number): Shape {
  const shape = new Shape()
  for (let step = 0; step <= steps; step++) {
    const angle = from + ((to - from) * step) / steps
    if (step === 0) shape.moveTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
    else shape.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
  }
  for (let step = steps; step >= 0; step--) {
    const angle = from + ((to - from) * step) / steps
    shape.lineTo(Math.cos(angle) * inner, Math.sin(angle) * inner)
  }
  return shape
}

/**
 * An arch's outline from the front, its foot's middle on the origin: `width` × `height`, its sides `side`
 * thick and its top `top` thick, its outer top corners rounded by `round` and its inner ones by `innerRound`,
 * each in `steps` pieces. One outline up the outside and down the inside, open at its foot.
 */
export function archOutline(width: number, height: number, side: number, top: number, round: number, innerRound: number, steps = 3): Shape {
  const shape = new Shape()
  const corner = (cx: number, cy: number, r: number, from: number, to: number) => {
    for (let step = 1; step <= steps; step++) {
      const angle = from + ((to - from) * step) / steps
      shape.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
    }
  }
  const [w, h, ir] = [width / 2, height, innerRound]
  const [iw, ih] = [w - side, h - top]
  shape.moveTo(-w, 0)
  shape.lineTo(-iw, 0)
  shape.lineTo(-iw, ih - ir)
  corner(-iw + ir, ih - ir, ir, Math.PI, Math.PI / 2)
  shape.lineTo(iw - ir, ih)
  corner(iw - ir, ih - ir, ir, Math.PI / 2, 0)
  shape.lineTo(iw, 0)
  shape.lineTo(w, 0)
  shape.lineTo(w, h - round)
  corner(w - round, h - round, round, 0, Math.PI / 2)
  shape.lineTo(-w + round, h)
  corner(-w + round, h - round, round, Math.PI / 2, Math.PI)
  shape.closePath()
  return shape
}
