// Small builders shared by group b's office furniture: rounded slabs and frames
// facing +z, open compartments, and merging parts of one colour into one
// geometry, so that each piece of furniture is drawn in one mesh per colour.
import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, CircleGeometry, CylinderGeometry, Path, Shape, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { extrudeLow } from '../../../city/buildings/low'
import { glow, toy } from '../../materials'
import type { RetroColor } from '../../palette'

/** One mesh of a piece: its geometry and the palette colour it is painted in (or lit in, when `lit`). */
export interface Part {
  geometry: BufferGeometry
  color: RetroColor
  lit?: boolean
}

/** A part made ready to merge with others: unindexed, with only positions and normals. */
function plain(geometry: BufferGeometry): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  for (const name of Object.keys(flat.attributes)) if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name)
  return flat
}

/** Parts of one colour as one geometry. */
export const merge = (parts: readonly BufferGeometry[]): BufferGeometry => mergeGeometries(parts.map(plain))

/**
 * A rectangle `width` × `height` around (x, y), its top corners rounded by `top` and its bottom ones by
 * `bottom`, each corner in 4 straight pieces, traced onto `path`. Extrusion turns holes the right way round.
 */
export function outlineOn<T extends Path>(path: T, width: number, height: number, top: number, bottom = top, x = 0, y = 0): T {
  const [w, h] = [width / 2, height / 2]
  const corners: [number, number, number, number][] = [
    [x + w - bottom, y - h + bottom, bottom, -Math.PI / 2],
    [x + w - top, y + h - top, top, 0],
    [x - w + top, y + h - top, top, Math.PI / 2],
    [x - w + bottom, y - h + bottom, bottom, Math.PI],
  ]
  let first = true
  for (const [cx, cy, r, from] of corners) {
    for (let step = 0; step <= 4; step++) {
      const angle = from + (step / 4) * (Math.PI / 2)
      const [px, py] = [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r]
      if (first) path.moveTo(px, py)
      else path.lineTo(px, py)
      first = false
    }
  }
  return path
}

/** A rounded rectangle traced onto `path` around (x, y). */
export const roundRectOn = <T extends Path>(path: T, width: number, height: number, radius: number, x = 0, y = 0): T =>
  outlineOn(path, width, height, Math.min(radius, width / 2, height / 2), Math.min(radius, width / 2, height / 2), x, y)

/** A rectangle with its top corners rounded by `top` and its bottom ones by `bottom`, its middle on the origin. */
export const capsuleRect = (width: number, height: number, top: number, bottom: number): Shape => outlineOn(new Shape(), width, height, top, bottom)

/** A slab facing +z: a rounded rectangle `width` × `height` (corners `radius`), `depth` thick, its middle on the origin. */
export const slab = (width: number, height: number, depth: number, radius: number, bevel = 0): BufferGeometry =>
  extrudeLow(roundRectOn(new Shape(), width, height, radius), depth, bevel)

/** A frame facing +z: a rounded rectangle with a rounded hole `wall` in from its edge. */
export function frame(width: number, height: number, depth: number, radius: number, wall: number, bevel = 0): BufferGeometry {
  const shape = roundRectOn(new Shape(), width, height, radius)
  shape.holes.push(roundRectOn(new Path(), width - wall * 2, height - wall * 2, Math.max(0.005, radius - wall)))
  return extrudeLow(shape, depth, bevel)
}

/**
 * The lining of an open compartment, its opening facing +z: four rounded walls `wall` thick, `depth` deep,
 * and a flat back. Its middle on the origin.
 */
export function compartment(width: number, height: number, depth: number, radius: number, wall: number): BufferGeometry {
  const walls = frame(width, height, depth, radius, wall)
  // The back: a plain board just inside the walls' outer edge, hidden where the walls' corners round off
  const back = new BoxGeometry(width - 0.004, height - 0.004, wall).translate(0, 0, -depth / 2 + wall / 2)
  return merge([walls, back])
}

/** A box `[width, height, depth]` with its middle at `[x, y, z]`. */
export const box = (width: number, height: number, depth: number, x: number, y: number, z: number): BufferGeometry =>
  new BoxGeometry(width, height, depth).translate(x, y, z)

/** A round knob or rod standing up: `radius`, `height`, its foot's middle at `[x, y, z]`. */
export const post = (radius: number, height: number, x: number, y: number, z: number, sides = 12): BufferGeometry =>
  new CylinderGeometry(radius, radius, height, sides).translate(x, y + height / 2, z)

/** A flat round spot facing +z (a hole, a dot), at `[x, y, z]`. */
export const spot = (radius: number, x: number, y: number, z: number, sides = 8): BufferGeometry =>
  new CircleGeometry(radius, sides).translate(x, y, z)

/** A round button facing +z: a short cylinder of `radius`, `depth` thick, its middle at `[x, y, z]`. */
export const button = (radius: number, depth: number, x: number, y: number, z: number, sides = 12): BufferGeometry =>
  new CylinderGeometry(radius, radius, depth, sides).rotateX(Math.PI / 2).translate(x, y, z)

/** Turned about y by `angle` (radians), then moved to `[x, y, z]`. */
export const placed = (geometry: BufferGeometry, x: number, y: number, z: number, angle = 0): BufferGeometry =>
  geometry.clone().rotateY(angle).translate(x, y, z)

/** A piece of furniture drawn from its parts: one mesh to a colour. */
export function Pieces({ parts, ...props }: GroupProps & { parts: readonly Part[] }) {
  return (
    <group {...props}>
      {parts.map(({ geometry, color, lit }, index) => (
        <mesh key={index} geometry={geometry} material={lit ? glow(color, 0.9) : toy(color)} castShadow={!lit} receiveShadow={!lit} />
      ))}
    </group>
  )
}
