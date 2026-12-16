// Small builders shared by group a's office furniture: every part of one colour
// is placed and merged into a single geometry at module load, so that a piece
// of furniture is a handful of meshes, one to a material.
import { CylinderGeometry, Path, Shape, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { blockLow, extrudeLow } from '../../../city/buildings/low'

/** Parts as one geometry: each made plain (no index, no uv) so that any can go with any. */
export function join(...parts: BufferGeometry[]): BufferGeometry {
  return mergeGeometries(
    parts.map((part) => {
      const plain = part.index ? part.toNonIndexed() : part
      if (plain.getAttribute('uv')) plain.deleteAttribute('uv')
      return plain
    }),
  )
}

/** Traces a rectangle `width` × `height` about the origin onto `path`, each corner rounded by `round` in `steps` straight pieces. */
function traceRect<T extends Path>(path: T, width: number, height: number, round: number, steps: number): T {
  const [x, y, r] = [width / 2, height / 2, Math.min(round, width / 2, height / 2)]
  const corners = [
    [x - r, -y + r, -Math.PI / 2],
    [x - r, y - r, 0],
    [-x + r, y - r, Math.PI / 2],
    [-x + r, -y + r, Math.PI],
  ] as const
  corners.forEach(([cx, cy, from], corner) => {
    for (let step = 0; step <= steps; step++) {
      const angle = from + (step / steps) * (Math.PI / 2)
      const [px, py] = [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]
      if (corner === 0 && step === 0) path.moveTo(px, py)
      else path.lineTo(px, py)
    }
  })
  return path
}

/** A rectangle with rounded corners, each in `steps` pieces (4 for a big one, 2 for a small part). */
export const roundRect = (width: number, height: number, round: number, steps = 4): Shape => traceRect(new Shape(), width, height, round, steps)

/** A rounded rectangle with a rounded hole, `wall` thick. */
export function roundFrame(width: number, height: number, round: number, wall: number, steps = 4): Shape {
  const shape = roundRect(width, height, round, steps)
  shape.holes.push(traceRect(new Path(), width - wall * 2, height - wall * 2, Math.max(round - wall, wall / 2), steps))
  return shape
}

/** A post standing on `base`, `height` tall, round in `sides` pieces, its middle at (x, z). */
export const post = (radius: number, height: number, x: number, z: number, base = 0, sides = 10): BufferGeometry =>
  new CylinderGeometry(radius, radius, height, sides, 1).translate(x, base + height / 2, z)

/** A flat slab with rounded corners, `width` across and `depth` deep, from `base` up `height`, its middle at (x, z). */
export const slab = (width: number, depth: number, corner: number, base: number, height: number, bevel: number, x = 0, z = 0, steps = 4): BufferGeometry =>
  blockLow(roundRect(width, depth, corner, steps), base, height, bevel).translate(x, 0, z)

/** A rounded panel standing up, facing +z: `width` × `height` with its middle at (x, y), `depth` thick about z. */
export const panel = (
  width: number,
  height: number,
  corner: number,
  depth: number,
  bevel: number,
  x: number,
  y: number,
  z: number,
  steps = 4,
): BufferGeometry =>
  extrudeLow(roundRect(width, height, corner, steps), depth, bevel).translate(x, y, z)
