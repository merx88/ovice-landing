// Builders for the chunky, rounded shapes the furniture is made of.
import {
  BufferGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const CREASE_ANGLE = Math.PI / 5

/**
 * How far in (m) the outline of `shape`, its curves cut in `pieces`, can be drawn before a side of it shrinks
 * to nothing and the face cut by it folds over itself. A rounded edge's top (`bevelOffset`) is its outline
 * drawn in by the rounding, and each side of it shrinks by as much at each of its corners as the corner
 * turns (`tan` of half the turn): a corner cut off by a centimetre under a rounding of two folds the top over
 * itself, two faces in one plane, and spikes stick out where they cross.
 */
export function insetReach(shape: Shape, pieces: number): number {
  const { shape: outline, holes } = shape.extractPoints(pieces)
  let reach = Infinity
  for (const contour of [outline, ...holes]) {
    const points = contour.filter((point, at) => point.distanceTo(contour[(at + 1) % contour.length]) > 1e-9)
    const count = points.length
    if (count < 3) continue
    // Walked with what is solid on the left: the outline anticlockwise, a hole clockwise
    let twice = 0
    points.forEach((point, at) => (twice += point.x * points[(at + 1) % count].y - points[(at + 1) % count].x * point.y))
    const solidLeft = contour === outline ? twice > 0 : twice < 0
    const turn = (at: number) => {
      const [before, here, after] = [points[(at + count - 1) % count], points[at], points[(at + 1) % count]]
      const angle = Math.atan2(after.y - here.y, after.x - here.x) - Math.atan2(here.y - before.y, here.x - before.x)
      const wrapped = Math.atan2(Math.sin(angle), Math.cos(angle))
      return solidLeft ? wrapped : -wrapped
    }
    for (let at = 0; at < count; at++) {
      const shrink = Math.tan(turn(at) / 2) + Math.tan(turn((at + 1) % count) / 2)
      if (shrink > 1e-9) reach = Math.min(reach, points[at].distanceTo(points[(at + 1) % count]) / shrink)
    }
  }
  return reach
}

/** How much of what an outline can be drawn in a rounding that would fold it takes: each side is left a tenth of its length, not a sliver. */
const FOLD_MARGIN = 0.9

/**
 * `bevel`, or less where `shape` (its curves cut in `pieces`) cannot be drawn in so far (`insetReach`): never
 * more than it can be rounded by without folding. A rounding that fits is left as it is.
 */
export function fittingBevel(shape: Shape, bevel: number, pieces: number): number {
  if (bevel <= 0) return bevel
  const reach = insetReach(shape, pieces)
  return bevel <= reach ? bevel : reach * FOLD_MARGIN
}

/** Traces a rounded rectangle centred on the origin onto `path`. */
function traceRoundedRect<T extends Path>(path: T, width: number, height: number, radius: number): T {
  const x = width / 2
  const y = height / 2
  const r = Math.min(radius, x, y)
  path.moveTo(-x + r, -y)
  path.lineTo(x - r, -y)
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  path.lineTo(x, y - r)
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  path.lineTo(-x + r, y)
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  path.lineTo(-x, -y + r)
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return path
}

export function roundedRectShape(width: number, height: number, radius: number): Shape {
  return traceRoundedRect(new Shape(), width, height, radius)
}

/** A rounded rectangle outline of the given wall thickness (a frame). */
export function roundedFrameShape(width: number, height: number, radius: number, wall: number): Shape {
  const shape = roundedRectShape(width, height, radius)
  const innerRadius = Math.max(radius - wall, wall / 2)
  shape.holes.push(traceRoundedRect(new Path(), width - wall * 2, height - wall * 2, innerRadius))
  return shape
}

/**
 * How many sides something round of `radius` (m) is turned in: as many as
 * `wanted`, but no more than its size shows. A ring on a binder's spine is a
 * few pixels across and round in eight sides; a table top needs them all.
 */
export function roundSegments(radius: number, wanted: number): number {
  // In fours, so that it is as wide as its radius across and to the front and back
  const shown = radius < 0.02 ? 8 : radius < 0.05 ? 12 : radius < 0.12 ? 16 : radius < 0.3 ? 20 : radius < 0.6 ? 32 : 48
  return Math.min(wanted, shown)
}

/**
 * How finely an extrusion is rounded, by how large it is: a small part (a
 * book, a key, a label) is a few pixels on the screen, and its corners and
 * edges need a few facets where a table top's need many. A floor is thousands
 * of such parts, and most of its triangles were in their rounding.
 */
function detailOf(shape: Shape, bevel: number): { bevelSegments: number; curveSegments: number } {
  const points = shape.getPoints(1)
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  for (const point of points) {
    minX = Math.min(minX, point.x)
    maxX = Math.max(maxX, point.x)
    minY = Math.min(minY, point.y)
    maxY = Math.max(maxY, point.y)
  }
  const span = Math.max(maxX - minX, maxY - minY)
  return {
    bevelSegments: bevel < 0.01 ? 1 : bevel < 0.03 ? 2 : 3,
    curveSegments: span < 0.2 ? 3 : span < 0.6 ? 4 : 6,
  }
}

/**
 * Extrudes `shape` along z to a total of `depth`, centred on z = 0, rounding
 * every edge by `wanted` without growing the outline: by less where the outline
 * cannot be drawn in so far without folding (`fittingBevel`).
 */
export function extrudeRounded(shape: Shape, depth: number, wanted: number): BufferGeometry {
  const detail = detailOf(shape, wanted)
  const bevel = fittingBevel(shape, wanted, detail.curveSegments)
  const straight = depth - bevel * 2
  const geometry = new ExtrudeGeometry(shape, {
    depth: straight,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    ...detail,
  })
  geometry.translate(0, 0, -straight / 2)
  return toCreasedNormals(geometry, CREASE_ANGLE)
}

interface TubeOptions {
  closed?: boolean
  tubularSegments?: number
  radialSegments?: number
}

/** A round tube following a smooth curve through `points`. */
export function tubeThrough(points: Vector3[], radius: number, options: TubeOptions = {}): TubeGeometry {
  const { closed = false, tubularSegments = 64, radialSegments = 16 } = options
  const curve = new CatmullRomCurve3(points, closed, 'centripetal')
  // Round in as many sides as its thickness shows, and along its length in no more steps than a bend needs
  return new TubeGeometry(curve, Math.min(tubularSegments, 64), radius, roundSegments(radius, radialSegments), closed)
}

/** Evenly spaced points around a rounded rectangle in the xy plane (a closed loop). */
export function roundedLoopPoints(width: number, height: number, radius: number, count = 48): Vector3[] {
  const outline = traceRoundedRect(new Path(), width, height, radius)
  outline.closePath()
  return outline
    .getSpacedPoints(count)
    .slice(0, count)
    .map((point) => new Vector3(point.x, point.y, 0))
}

/**
 * A (possibly tapered) cylinder standing on y = 0 whose top and bottom rims
 * are rounded by `edge`.
 */
export function roundedCylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  edge: number,
  radialSegments = 32,
): LatheGeometry {
  radialSegments = roundSegments(Math.max(radiusTop, radiusBottom), radialSegments)
  const steps = edge < 0.01 ? 1 : edge < 0.03 ? 2 : 3
  const profile: Vector2[] = [new Vector2(0, 0)]
  for (let i = 0; i <= steps; i++) {
    const angle = -Math.PI / 2 + (i / steps) * (Math.PI / 2)
    profile.push(new Vector2(radiusBottom - edge + Math.cos(angle) * edge, edge + Math.sin(angle) * edge))
  }
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * (Math.PI / 2)
    profile.push(new Vector2(radiusTop - edge + Math.cos(angle) * edge, height - edge + Math.sin(angle) * edge))
  }
  profile.push(new Vector2(0, height))
  return new LatheGeometry(profile, radialSegments)
}

/**
 * A flat-faced ring (a washer with rounded edges) facing +z: `thickness` is
 * its extent along z and `edge` the rounding of its rims.
 */
export function flatRing(innerRadius: number, outerRadius: number, thickness: number, edge: number): LatheGeometry {
  const section = traceRoundedRect(new Path(), outerRadius - innerRadius, thickness, edge)
  section.closePath()
  const middle = (innerRadius + outerRadius) / 2
  const profile = section.getPoints(edge < 0.01 ? 1 : edge < 0.03 ? 2 : 4).map((point) => new Vector2(point.x + middle, point.y))
  const geometry = new LatheGeometry(profile, roundSegments(outerRadius, 72))
  geometry.rotateX(Math.PI / 2)
  return geometry
}
