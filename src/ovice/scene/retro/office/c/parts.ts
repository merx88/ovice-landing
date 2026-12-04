// Small builders shared by group c's office furniture, all cut low (see `docs/3d-asset-rules.md`):
// rounded boxes and plates from `extrudeLow`, rods and balls in few sides.
import { BoxGeometry, CylinderGeometry, Shape, SphereGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { extrudeLow } from '../../../city/buildings/low'

/**
 * A box `w` across, `h` high and `d` deep, centred on the origin, its front corners rounded by `r` (each
 * in 4 pieces: an arc of `roundedRectShape` would be cut in 8) and its edges by `bevel`.
 */
export function roundBox(w: number, h: number, d: number, r: number, bevel: number): BufferGeometry {
  const [x, y] = [w / 2, h / 2]
  const round = Math.min(r * 1.3, x, y)
  return extrudeLow(
    roundedOutline([
      [-x, -y, round],
      [x, -y, round],
      [x, y, round],
      [-x, y, round],
    ]),
    d,
    bevel,
  )
}

/** A rod of `radius` and `length` standing along y, centred on the origin, in `sides` sides. */
export const rod = (radius: number, length: number, sides = 8): BufferGeometry => new CylinderGeometry(radius, radius, length, sides)

/** The same rod lying along z: a knob, a lamp or a lens facing the front. */
export const rodZ = (radius: number, length: number, sides = 12): BufferGeometry => rod(radius, length, sides).rotateX(Math.PI / 2)

/** The same rod lying along x. */
export const rodX = (radius: number, length: number, sides = 8): BufferGeometry => rod(radius, length, sides).rotateZ(Math.PI / 2)

/** A ball of `radius` in a dozen sides. */
export const ball = (radius: number, sides = 12): BufferGeometry => new SphereGeometry(radius, sides, Math.max(6, sides / 2 + 2))

/** Pieces placed, merged into one geometry. */
export const merged = (pieces: BufferGeometry[]): BufferGeometry => mergeGeometries(pieces.map((piece) => piece.index ? piece.toNonIndexed() : piece))

/** A slat of a vent: a thin box `w` across. */
export const slat = (w: number, h: number, d: number): BufferGeometry => new BoxGeometry(w, h, d)

/**
 * An outline through `corners` (x, y, rounding): every corner cut back by its rounding along both of its
 * edges and turned round a curve (in 4 pieces when extruded).
 */
export function roundedOutline(corners: readonly (readonly [number, number, number])[]): Shape {
  const shape = new Shape()
  corners.forEach(([x, y, r], index) => {
    const [px, py] = corners[(index + corners.length - 1) % corners.length]
    const [nx, ny] = corners[(index + 1) % corners.length]
    const toPrev = Math.hypot(px - x, py - y)
    const toNext = Math.hypot(nx - x, ny - y)
    const a = [x + ((px - x) / toPrev) * r, y + ((py - y) / toPrev) * r]
    const b = [x + ((nx - x) / toNext) * r, y + ((ny - y) / toNext) * r]
    if (index === 0) shape.moveTo(a[0], a[1])
    else shape.lineTo(a[0], a[1])
    if (r > 0) shape.quadraticCurveTo(x, y, b[0], b[1])
  })
  shape.closePath()
  return shape
}
