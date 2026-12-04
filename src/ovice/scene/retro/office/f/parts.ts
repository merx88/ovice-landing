// Small builders shared by group f's office furniture, all cut low (see `docs/3d-asset-rules.md`):
// every part is made once at module load, placed, and merged with the others of its colour into one
// geometry, so that a piece of furniture is a handful of meshes, one to a material.
import { BoxGeometry, CylinderGeometry, Euler, Matrix4, Path, Quaternion, Shape, SphereGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { blockLow, extrudeLow } from '../../../city/buildings/low'

/** Parts as one geometry: each made plain (no index, no uv) so that any can go with any. */
export function join(parts: readonly BufferGeometry[]): BufferGeometry {
  return mergeGeometries(
    parts.map((part) => {
      const plain = part.index ? part.toNonIndexed() : part.clone()
      if (plain.getAttribute('uv')) plain.deleteAttribute('uv')
      return plain
    }),
  )
}

/** Traces a rectangle `width` × `height` round (`x`, `y`) onto `path`, its corners rounded by `round` in `steps` pieces. */
function traceRect<T extends Path>(path: T, width: number, height: number, round: number, steps: number, x = 0, y = 0, clockwise = false): T {
  const [w, h, r] = [width / 2, height / 2, Math.min(round, width / 2, height / 2)]
  const corners = [
    [x + w - r, y - h + r, -Math.PI / 2],
    [x + w - r, y + h - r, 0],
    [x - w + r, y + h - r, Math.PI / 2],
    [x - w + r, y - h + r, Math.PI],
  ] as const
  const points: [number, number][] = []
  corners.forEach(([cx, cy, from]) => {
    for (let step = 0; step <= steps; step++) {
      const angle = from + (step / steps) * (Math.PI / 2)
      points.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r])
    }
  })
  if (clockwise) points.reverse()
  points.forEach(([px, py], index) => (index === 0 ? path.moveTo(px, py) : path.lineTo(px, py)))
  return path
}

/** A rectangle with rounded corners, each in `steps` pieces. */
export const roundRect = (width: number, height: number, round: number, steps = 3): Shape => traceRect(new Shape(), width, height, round, steps)

/** A rounded rectangle with a rounded hole `wall` in from its edge: a bezel or a frame. */
export function frameRect(width: number, height: number, round: number, wall: number, steps = 3): Shape {
  const shape = roundRect(width, height, round, steps)
  shape.holes.push(traceRect(new Path(), width - wall * 2, height - wall * 2, Math.max(0.004, round - wall), steps, 0, 0, true))
  return shape
}

/** A panel facing the front (+z): `width` × `height` round the origin, `depth` deep, corners rounded by `round`, edges by `bevel`. */
export const panel = (width: number, height: number, depth: number, round: number, bevel: number, steps = 3): BufferGeometry =>
  extrudeLow(roundRect(width, height, round, steps), depth, bevel)

/** A block lying on the floor plan: `width` (x) × `depth` (z), from `base` up `height`, corners rounded by `round`, edges by `bevel`. */
export const pad = (width: number, depth: number, height: number, round: number, bevel: number, base = 0, steps = 3): BufferGeometry =>
  blockLow(roundRect(width, depth, round, steps), base, height, bevel)

/** A rod of `radius` and `length` standing along y, centred on the origin. */
export const rod = (radius: number, length: number, sides = 8): BufferGeometry => new CylinderGeometry(radius, radius, length, sides)

/** A ball of `radius`, in few sides. */
export const ball = (radius: number, sides = 10): BufferGeometry => new SphereGeometry(radius, sides, Math.max(4, sides / 2))

/**
 * Where a part goes: moved to `at`, turned by `turn` (radians about x, y, z) and sized by `size`. Turned in
 * the order 'YXZ', it is tipped over first and then turned round.
 */
export function placed(
  geometry: BufferGeometry,
  at: readonly [number, number, number],
  turn: readonly [number, number, number] = [0, 0, 0],
  order: 'XYZ' | 'YXZ' = 'XYZ',
): BufferGeometry {
  const matrix = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn, order)), new Vector3(1, 1, 1))
  return geometry.clone().applyMatrix4(matrix)
}

/** A bar `thickness` square from (x1, y1) to (x2, y2) in the plane z = `z`: a stroke of a chart, a strut. */
export function bar(x1: number, y1: number, x2: number, y2: number, thickness: number, depth: number, z = 0): BufferGeometry {
  const length = Math.hypot(x2 - x1, y2 - y1)
  return placed(new BoxGeometry(thickness, length, depth), [(x1 + x2) / 2, (y1 + y2) / 2, z], [0, 0, Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2])
}
