// Builders for the city's buildings, cut for the city's scale (see
// `docs/3d-asset-rules.md`): a building is a few dozen pixels across there, so
// a curve is cut in 4 pieces, a rounded edge in 1 or 2, and leaves are a few
// lumps, never single leaves.
import { BoxGeometry, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, Path, Shape, type BufferGeometry } from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { fittingBevel } from '../../geometry'

/** How many pieces a curve of a shape is cut in (as `ExtrudeGeometry` takes it). */
const CURVE_PIECES = 2

/**
 * `shape` extruded along z to `depth` in all, centred on z = 0, its edges rounded by `bevel` without growing
 * it: a curve in 4 pieces, a rounded edge in 1 or 2, and one step along its depth. Never rounded by more than
 * its outline can be drawn in (`fittingBevel`): its top would fold over itself, two faces in one plane.
 */
export function extrudeLow(shape: Shape, depth: number, bevel: number): BufferGeometry {
  const round = Math.max(0, Math.min(fittingBevel(shape, bevel, CURVE_PIECES), depth / 2 - 0.001))
  const straight = depth - round * 2
  const geometry = new ExtrudeGeometry(shape, {
    depth: straight,
    steps: 1,
    bevelEnabled: round > 0,
    bevelThickness: round,
    bevelSize: round,
    bevelOffset: -round,
    bevelSegments: 1,
    curveSegments: CURVE_PIECES,
  })
  geometry.translate(0, 0, -straight / 2)
  return toCreasedNormals(geometry, Math.PI / 5)
}

/** `outline` (x across, y to the back) as a block from `base` up `height`, its edges rounded by `bevel`. */
export function blockLow(outline: Shape, base: number, height: number, bevel: number): BufferGeometry {
  const geometry = extrudeLow(outline, height, bevel)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, base + height / 2, 0)
  return geometry
}

/** One lump of leaves: an icosahedron of 20 faces, its normals out from its middle so that it reads round. */
function lump(): BufferGeometry {
  const geometry = new IcosahedronGeometry(1, 0)
  const position = geometry.getAttribute('position')
  const normals: number[] = []
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
    const length = Math.hypot(x, y, z)
    normals.push(x / length, y / length, z / length)
  }
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.deleteAttribute('uv')
  return geometry
}

/** A lump of leaves: where its middle is, and its size along x, y and z. */
export interface Lump {
  at: readonly [number, number, number]
  size: readonly [number, number, number]
}

/** Lumps of leaves as one geometry: each a 20-faced ball, placed and sized. */
export function lumps(of: readonly Lump[]): BufferGeometry {
  return mergeGeometries(of.map(({ at, size }) => lump().scale(...size).translate(...at)))
}

/** A circle of `radius` in `steps` straight pieces, round (x, y), traced onto `path` (anticlockwise, or clockwise for a hole). */
function circleOn<T extends Path>(path: T, radius: number, steps: number, x = 0, y = 0, clockwise = false): T {
  for (let step = 0; step <= steps; step++) {
    const angle = ((clockwise ? -step : step) / steps) * Math.PI * 2
    const [px, py] = [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]
    if (step === 0) path.moveTo(px, py)
    else path.lineTo(px, py)
  }
  return path
}

/** A disc of `radius`, cut in `steps` straight pieces (an extrusion would cut a whole circle in 4). */
export const disc = (radius: number, steps = 10): Shape => circleOn(new Shape(), radius, steps)

/** A flat ring: a disc of `outer` with a hole of `inner`. */
export function ringShape(outer: number, inner: number, steps = 10): Shape {
  const shape = disc(outer, steps)
  shape.holes.push(circleOn(new Path(), inner, steps, 0, 0, true))
  return shape
}

/** An arch, its foot's middle on the origin: straight sides `height` high to the top of a half circle across `width`, in `steps` pieces. */
export function archShape(width: number, height: number, steps = 6): Shape {
  const r = width / 2
  const shape = new Shape()
  shape.moveTo(-r, 0)
  shape.lineTo(r, 0)
  shape.lineTo(r, height - r)
  for (let step = 1; step <= steps; step++) {
    const angle = (step / steps) * Math.PI
    shape.lineTo(Math.cos(angle) * r, height - r + Math.sin(angle) * r)
  }
  return shape
}

/**
 * The frame of a door: an outline `width` × `height` with its top corners rounded by `round`, `wall` thick,
 * open at its foot. One outline up the outside and down the inside: a hole touching the foot would not cut
 * the frame through.
 */
export function doorFrame(width: number, height: number, round: number, wall: number, steps = 3): Shape {
  const shape = new Shape()
  const corner = (cx: number, cy: number, r: number, from: number, to: number) => {
    for (let step = 1; step <= steps; step++) {
      const angle = from + ((to - from) * step) / steps
      shape.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
    }
  }
  const [w, h, inner] = [width / 2, height, Math.max(0.005, round - wall)]
  shape.moveTo(-w, 0)
  shape.lineTo(-w + wall, 0)
  shape.lineTo(-w + wall, h - wall - inner)
  corner(-w + wall + inner, h - wall - inner, inner, Math.PI, Math.PI / 2)
  shape.lineTo(w - wall - inner, h - wall)
  corner(w - wall - inner, h - wall - inner, inner, Math.PI / 2, 0)
  shape.lineTo(w - wall, 0)
  shape.lineTo(w, 0)
  shape.lineTo(w, h - round)
  corner(w - round, h - round, round, 0, Math.PI / 2)
  shape.lineTo(-w + round, h)
  corner(-w + round, h - round, round, Math.PI / 2, Math.PI)
  return shape
}

/** An outline `width` × `height` with only its top corners rounded by `round`, its foot's middle on the origin. */
export function roundTop(width: number, height: number, round: number, steps = 3): Shape {
  const shape = new Shape()
  const [w, h] = [width / 2, height]
  shape.moveTo(-w, 0)
  shape.lineTo(w, 0)
  shape.lineTo(w, h - round)
  for (let step = 1; step <= steps; step++) {
    const angle = (step / steps) * (Math.PI / 2)
    shape.lineTo(w - round + Math.cos(angle) * round, h - round + Math.sin(angle) * round)
  }
  shape.lineTo(-w + round, h)
  for (let step = 1; step <= steps; step++) {
    const angle = Math.PI / 2 + (step / steps) * (Math.PI / 2)
    shape.lineTo(-w + round + Math.cos(angle) * round, h - round + Math.sin(angle) * round)
  }
  return shape
}

/** Boxes, each `[width, height, depth, x, y, z]`, as one geometry. */
export const boxes = (of: readonly (readonly [number, number, number, number, number, number])[]): BufferGeometry =>
  mergeGeometries(of.map(([w, h, d, x, y, z]) => new BoxGeometry(w, h, d).translate(x, y, z)))
