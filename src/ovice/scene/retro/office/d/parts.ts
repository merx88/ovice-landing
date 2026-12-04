// Helpers shared by group d's office furniture: parts are made once at module
// load, placed by a matrix and merged into one geometry per colour, so that a
// piece of furniture is a handful of meshes, one to a colour.
import { Euler, Matrix4, Quaternion, Shape, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { blockLow } from '../../../city/buildings/low'

/**
 * A rectangle `width` × `height` round its middle, its corners rounded by `round` in `steps` straight
 * pieces each (an arc in a shape would be cut in 8 by an extrusion; these are cut as few as asked).
 */
export function rounded(width: number, height: number, round: number, steps = 3): Shape {
  const [w, h] = [width / 2, height / 2]
  const r = Math.min(round, w, h)
  const shape = new Shape()
  const corners: [number, number, number][] = [
    [w - r, -h + r, -Math.PI / 2],
    [w - r, h - r, 0],
    [-w + r, h - r, Math.PI / 2],
    [-w + r, -h + r, Math.PI],
  ]
  corners.forEach(([cx, cy, from], corner) => {
    for (let step = 0; step <= steps; step++) {
      const angle = from + (step / steps) * (Math.PI / 2)
      const [x, y] = [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]
      if (corner === 0 && step === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
  })
  return shape
}

/**
 * A soft block: `width` across (x) and `depth` deep (z) round (`x`, `z`), from `base` up `height`, its
 * outline's corners rounded by `round` and its edges by `bevel`.
 */
export function pad(width: number, depth: number, height: number, round: number, bevel: number, x = 0, z = 0, base = 0, steps = 3): BufferGeometry {
  return blockLow(rounded(width, depth, round, steps), base, height, bevel).translate(x, 0, z)
}

/** Where a part goes: moved to `at`, turned by `turn` (radians about x, y, z, in that order) and sized by `size`. */
export interface Placing {
  at?: readonly [number, number, number]
  turn?: readonly [number, number, number]
  size?: readonly [number, number, number]
  /** The order of the turns: 'YXZ' tips a part over first and then turns it round. */
  order?: 'XYZ' | 'YXZ'
}

/** A copy of `geometry` placed as `placing` says. */
export function placed(geometry: BufferGeometry, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1], order = 'XYZ' }: Placing): BufferGeometry {
  const matrix = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn, order)), new Vector3(...size))
  return geometry.clone().applyMatrix4(matrix)
}

/** Parts of one colour as one geometry: each made unindexed and without uv, so that any parts can go together. */
export function merged(parts: readonly BufferGeometry[]): BufferGeometry {
  const plain = parts.map((part) => {
    const geometry = part.index ? part.toNonIndexed() : part.clone()
    geometry.deleteAttribute('uv')
    geometry.deleteAttribute('uv1')
    geometry.clearGroups()
    return geometry
  })
  const geometry = mergeGeometries(plain)
  geometry.computeBoundingSphere()
  return geometry
}
