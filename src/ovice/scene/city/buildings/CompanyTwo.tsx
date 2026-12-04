import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, CylinderGeometry, Path, Shape, TorusGeometry, Vector2, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { RetroColor } from '../../retro/palette'
import { glow, toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { archShape, blockLow, doorFrame, extrudeLow } from './low'

// The two-storey construction company, after its four-view sheet: a cream
// block of two floors on an asphalt plinth under a charcoal roof, a ledge
// round it between the floors. On the left of its front a tall roller garage
// door in a raised cream frame, hazard stripes along its foot and two lamps
// over it; on the right a glass door in an arched charcoal frame under a lime
// canopy, a small window either side and a band of windows above. A cream sign
// with a charcoal helmet stands on the roof's front edge. A meter box with
// lamps at the front left, a striped bollard at the front right; a pipe climbs
// the left side and arches over the roof into a big air unit; on the roof
// also a grey box, a lime unit and three stacks. Windows on both floors at the
// right side and the back, a back door and a vent.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it.

/** The body is set a little right of the middle: the meter box and the pipe stand on the plinth at its left. */
const LEFT = -0.85
const RIGHT = 1.05
const W = RIGHT - LEFT
const MID = (LEFT + RIGHT) / 2
const D = 1.3
const PLINTH = 0.06
const LEDGE = 0.62
const TOP = 1.08
const ROOF = TOP + 0.05
const FRONT = D / 2
const BACK = -D / 2


/** A rectangle `width` × `height` round the origin, its corners rounded by `r` in `steps` straight pieces. */
function rounded(width: number, height: number, r: number, steps = 2): Shape {
  const [w, h] = [width / 2, height / 2]
  const s = new Shape()
  const arc = (cx: number, cy: number, from: number) => {
    for (let step = 1; step <= steps; step++) {
      const angle = from + (step / steps) * (Math.PI / 2)
      s.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
    }
  }
  s.moveTo(-w + r, -h)
  s.lineTo(w - r, -h)
  arc(w - r, -h + r, -Math.PI / 2)
  s.lineTo(w, h - r)
  arc(w - r, h - r, 0)
  s.lineTo(-w + r, h)
  arc(-w + r, h - r, Math.PI / 2)
  s.lineTo(-w, -h + r)
  arc(-w + r, -h + r, Math.PI)
  return s
}
/** A frame: `rounded` with a hole `wall` in from its edge. */
function frameShape(width: number, height: number, r: number, wall: number): Shape {
  const shape = rounded(width, height, r)
  shape.holes.push(new Path(rounded(width - wall * 2, height - wall * 2, Math.max(0.005, r - wall)).getPoints().reverse()))
  return shape
}
/** A block on the ground's plan, `width` × `depth` round (x, z), from `base` up `height`. */
const slab = (width: number, depth: number, r: number, base: number, height: number, bevel: number, x = 0, z = 0) =>
  blockLow(rounded(width, depth, r), base, height, bevel).translate(x, 0, z)

type Side = 'front' | 'back' | 'right' | 'left'
/** `geometry`, made facing +z round the origin, turned to face `side` and placed `along` that wall (x, or z on a side) at height `y`, `out` in front of it. */
function onWall(geometry: BufferGeometry, side: Side, along: number, y: number, out = 0): BufferGeometry {
  if (side === 'front') return geometry.translate(along, y, FRONT + out)
  if (side === 'back') return geometry.rotateY(Math.PI).translate(along, y, BACK - out)
  if (side === 'right') return geometry.rotateY(Math.PI / 2).translate(RIGHT + out, y, along)
  return geometry.rotateY(-Math.PI / 2).translate(LEFT - out, y, along)
}

// Every part is gathered by its colour, so that the building is a few meshes
const parts = new Map<string, BufferGeometry[]>()
const add = (key: string, ...geometries: BufferGeometry[]) => parts.set(key, [...(parts.get(key) ?? []), ...geometries])

/** A window facing +z, `width` × `height` round the origin: a pane, a charcoal frame round it and `bays` - 1 mullions. */
function windowAt(side: Side, along: number, y: number, width: number, height: number, bays: number) {
  add('glass', onWall(new BoxGeometry(width - 0.02, height - 0.02, 0.02), side, along, y, 0.005))
  add('companyCharcoal', onWall(extrudeLow(frameShape(width + 0.04, height + 0.04, 0.02, 0.035), 0.03, 0), side, along, y, 0.015))
  for (let k = 1; k < bays; k++) add('companyCharcoal', onWall(new BoxGeometry(0.02, height, 0.02), side, along - width / 2 + (width * k) / bays, y, 0.02))
}

/** Clips a convex polygon to the band between `x0` and `x1`. */
function clipX(points: Vector2[], x0: number, x1: number): Vector2[] {
  const clip = (input: Vector2[], inside: (p: Vector2) => boolean, at: number) => {
    const output: Vector2[] = []
    input.forEach((p, k) => {
      const q = input[(k + 1) % input.length]
      if (inside(p)) output.push(p)
      if (inside(p) !== inside(q)) output.push(new Vector2(at, p.y + ((q.y - p.y) * (at - p.x)) / (q.x - p.x)))
    })
    return output
  }
  return clip(clip(points, (p) => p.x >= x0, x0), (p) => p.x <= x1, x1)
}
/**
 * Hazard stripes facing +z across `width` × `height` round the origin: a charcoal board and slanted yellow
 * bars on it, `bars` of them, clipped at the board's ends.
 */
function hazard(side: Side, along: number, y: number, width: number, height: number, bars: number, out = 0) {
  add('companyCharcoal', onWall(new BoxGeometry(width, height, 0.02), side, along, y, out + 0.01))
  const pitch = width / bars
  const [x0, x1, h] = [-width / 2, width / 2, height / 2]
  const yellow: BufferGeometry[] = []
  for (let k = -1; k <= bars; k++) {
    const left = x0 + k * pitch
    const points = clipX([new Vector2(left, -h), new Vector2(left + pitch / 2, -h), new Vector2(left + pitch / 2 + height * 0.7, h), new Vector2(left + height * 0.7, h)], x0, x1)
    if (points.length >= 3) yellow.push(extrudeLow(new Shape(points), 0.012, 0))
  }
  add('hazardYellow', onWall(mergeGeometries(yellow), side, along, y, out + 0.022))
}

// The plinth, the body, the ledge between the floors, the cornice and the charcoal roof
add('companyAsphalt', slab(2.3, D + 0.3, 0.12, 0, PLINTH, 0.02))
add('companyCream', slab(W, D, 0.08, PLINTH, TOP - PLINTH, 0.025, MID))
add('companyCream', slab(W + 0.06, D + 0.06, 0.1, LEDGE, 0.05, 0.02, MID))
add('companyCream', slab(W + 0.06, D + 0.06, 0.1, TOP - 0.06, 0.06, 0.02, MID))
add('companyCharcoal', slab(W - 0.04, D - 0.04, 0.06, TOP, ROOF - TOP, 0.02, MID))
add('companyCharcoal', slab(W - 0.2, D - 0.2, 0.04, ROOF, 0.015, 0.006, MID))

// The garage on the left: a raised cream frame, the roller door with its slats, stripes along its foot, lamps over it
const GARAGE = { x: -0.4, width: 0.6, height: 0.5 } as const
add('companyCream', extrudeLow(doorFrame(GARAGE.width + 0.12, GARAGE.height + 0.06, 0.08, 0.06), 0.06, 0.015).translate(GARAGE.x, PLINTH, FRONT))
add('companyCharcoal', onWall(new BoxGeometry(GARAGE.width, GARAGE.height, 0.02), 'front', GARAGE.x, PLINTH + GARAGE.height / 2, 0.005))
for (let k = 0; k < 8; k++) add('companyAsphalt', onWall(new BoxGeometry(GARAGE.width - 0.04, 0.012, 0.01), 'front', GARAGE.x, PLINTH + 0.13 + k * 0.045, 0.02))
hazard('front', GARAGE.x - 0.02, PLINTH + 0.04, GARAGE.width + 0.2, 0.08, 9, 0.035)
for (const x of [-0.56, -0.24]) add('lamp', onWall(extrudeLow(rounded(0.15, 0.06, 0.025), 0.025, 0.008), 'front', x, 0.84, 0.01))

// The entrance on the right: glass doors in an arched charcoal frame, a small window either side, the lime canopy
const DOOR = { x: 0.5, width: 0.28, height: 0.42 } as const
add('glass', onWall(new BoxGeometry(DOOR.width, DOOR.height, 0.02), 'front', DOOR.x, PLINTH + DOOR.height / 2, 0.005))
add('companyCharcoal', extrudeLow(doorFrame(DOOR.width + 0.1, DOOR.height + 0.05, 0.1, 0.05), 0.04, 0.012).translate(DOOR.x, PLINTH, FRONT + 0.02))
add('companyCharcoal', onWall(new BoxGeometry(0.015, DOOR.height, 0.02), 'front', DOOR.x, PLINTH + DOOR.height / 2, 0.015))
add('hazardYellow', ...[-0.035, 0.035].map((dx) => onWall(new BoxGeometry(0.018, 0.08, 0.02), 'front', DOOR.x + dx, 0.27, 0.025)))
windowAt('front', 0.13, 0.32, 0.12, 0.2, 1)
windowAt('front', 0.88, 0.32, 0.12, 0.2, 1)
add('companyLime', slab(0.68, 0.2, 0.05, 0.54, 0.055, 0.02, DOOR.x, FRONT + 0.08))

// The upper floor: a band of windows over the entrance
windowAt('front', 0.5, 0.86, 0.8, 0.26, 5)

// The sign standing on the roof's front edge: a cream board with a charcoal helmet on it
const SIGN = { x: 0.5, y: 1.14, width: 0.52, height: 0.3 } as const
add('companyCream', onWall(extrudeLow(rounded(SIGN.width, SIGN.height, 0.06), 0.08, 0.02), 'front', SIGN.x, SIGN.y, -0.02))
add('companyCharcoal', onWall(extrudeLow(archShape(0.19, 0.1, 4), 0.02, 0), 'front', SIGN.x, SIGN.y - 0.05, 0.03))
add('companyCharcoal', onWall(extrudeLow(rounded(0.27, 0.035, 0.014, 1), 0.02, 0), 'front', SIGN.x, SIGN.y - 0.068, 0.03))
add('companyCream', onWall(new BoxGeometry(0.022, 0.055, 0.01), 'front', SIGN.x, SIGN.y + 0.005, 0.042))

// The meter box at the front left with two lamps, and the striped bollard at the front right
add('companyCream', slab(0.22, 0.2, 0.04, PLINTH, 0.46, 0.02, LEFT - 0.12, FRONT - 0.2))
add('companyCharcoal', onWall(extrudeLow(rounded(0.1, 0.2, 0.03), 0.03, 0.01), 'front', LEFT - 0.12, 0.3, -0.1))
for (const y of [0.25, 0.35]) add('lamp', onWall(extrudeLow(rounded(0.05, 0.05, 0.02), 0.02, 0.006), 'front', LEFT - 0.12, y, -0.08))
add('companyCharcoal', slab(0.14, 0.12, 0.02, PLINTH, 0.14, 0.015, RIGHT - 0.04, FRONT + 0.08))
hazard('front', RIGHT - 0.04, PLINTH + 0.07, 0.14, 0.14, 3, 0.14)

// The right side: windows on both floors and a vent
windowAt('right', 0.2, 0.84, 0.66, 0.22, 3)
windowAt('right', 0.25, 0.34, 0.5, 0.22, 2)
add('companyCharcoal', onWall(new BoxGeometry(0.14, 0.2, 0.02), 'right', -0.4, 0.3, 0.01))
for (let k = 0; k < 4; k++) add('companyAsphalt', onWall(new BoxGeometry(0.1, 0.018, 0.02), 'right', -0.4, 0.24 + k * 0.04, 0.02))

// The back: two windows to a floor, a door, and a vent box on the plinth
windowAt('back', 0.52, 0.84, 0.72, 0.22, 4)
windowAt('back', -0.45, 0.84, 0.56, 0.22, 3)
windowAt('back', 0.52, 0.36, 0.72, 0.22, 4)
windowAt('back', -0.3, 0.36, 0.34, 0.22, 2)
add('companyAsphalt', onWall(new BoxGeometry(0.16, 0.38, 0.02), 'back', -0.67, PLINTH + 0.19, 0.005))
add('companyCharcoal', onWall(new BoxGeometry(0.02, 0.02, 0.02), 'back', -0.62, 0.25, 0.02))
add('companyCharcoal', slab(0.22, 0.12, 0.03, PLINTH, 0.2, 0.015, 0.85, BACK - 0.06))
for (let k = 0; k < 3; k++) add('companyAsphalt', new BoxGeometry(0.14, 0.018, 0.02).translate(0.85, PLINTH + 0.06 + k * 0.05, BACK - 0.125))

// The roof: the big air unit with lamps and slats, a grey box, the lime unit on its base and three stacks
const UNIT = { x: -0.34, z: -0.2, width: 0.48, depth: 0.38, height: 0.27 } as const
add('companyCharcoal', slab(UNIT.width + 0.08, UNIT.depth + 0.08, 0.03, ROOF, 0.03, 0.012, UNIT.x, UNIT.z))
add('companyCharcoal', slab(UNIT.width, UNIT.depth, 0.05, ROOF + 0.03, UNIT.height, 0.02, UNIT.x, UNIT.z))
const unitFront = UNIT.z + UNIT.depth / 2
for (let k = 0; k < 3; k++) add('companyAsphalt', new BoxGeometry(0.2, 0.025, 0.02).translate(UNIT.x + 0.08, ROOF + 0.21 - k * 0.055, unitFront + 0.005))
for (let k = 0; k < 2; k++) add('lamp', new BoxGeometry(0.045, 0.045, 0.02).translate(UNIT.x - 0.15, ROOF + 0.19 - k * 0.07, unitFront + 0.005))
add('companyAsphalt', slab(0.22, 0.2, 0.04, ROOF, 0.08, 0.02, 0.22, -0.05))
add('companyCharcoal', slab(0.3, 0.28, 0.03, ROOF, 0.05, 0.015, 0.78, -0.2))
add('companyLime', slab(0.24, 0.22, 0.05, ROOF + 0.05, 0.07, 0.02, 0.78, -0.2))
add('companyCharcoal', slab(0.36, 0.12, 0.02, ROOF, 0.04, 0.012, 0.36, -0.42))
for (const x of [0.26, 0.36, 0.46]) add('companyCharcoal', new CylinderGeometry(0.025, 0.025, 0.2, 6).translate(x, ROOF + 0.14, -0.42))

// The pipe: up the left side from a box on the plinth, round an elbow, and over the roof's edge into the big unit
const PIPE = { r: 0.045, bend: 0.09, x: LEFT - 0.07, z: UNIT.z, y: ROOF + 0.15 } as const
add('companyCharcoal', slab(0.13, 0.15, 0.02, PLINTH, 0.12, 0.015, PIPE.x, PIPE.z))
add(
  'companyCharcoal',
  new CylinderGeometry(PIPE.r, PIPE.r, PIPE.y - PIPE.bend - PLINTH - 0.1, 8, 1, true).translate(PIPE.x, (PIPE.y - PIPE.bend + PLINTH + 0.1) / 2, PIPE.z),
  new TorusGeometry(PIPE.bend, PIPE.r, 8, 3, Math.PI / 2).rotateZ(Math.PI / 2).translate(PIPE.x + PIPE.bend, PIPE.y - PIPE.bend, PIPE.z),
  new CylinderGeometry(PIPE.r, PIPE.r, UNIT.x - UNIT.width / 2 - PIPE.x - PIPE.bend, 8, 1, true)
    .rotateZ(Math.PI / 2)
    .translate((UNIT.x - UNIT.width / 2 + PIPE.x + PIPE.bend) / 2, PIPE.y, PIPE.z),
  ...[PLINTH + 0.16, LEDGE + 0.02].map((y) => new CylinderGeometry(PIPE.r + 0.012, PIPE.r + 0.012, 0.04, 8).translate(PIPE.x, y, PIPE.z)),
  new CylinderGeometry(PIPE.r + 0.012, PIPE.r + 0.012, 0.04, 8).rotateZ(Math.PI / 2).translate(UNIT.x - UNIT.width / 2 - 0.02, PIPE.y, PIPE.z),
)

/** The parts of each colour as one geometry; built once. */
const merged = [...parts].map(([key, geometries]) => {
  for (const geometry of geometries) geometry.deleteAttribute('uv')
  return [key, mergeGeometries(geometries.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry)))] as const
})
const MATERIAL = (key: string) => (key === 'glass' ? toy('companyBlue') : key === 'lamp' ? glow('noteYellow', 0.7) : toy(key as RetroColor))

/** The two-storey construction company: a cream block with a tall garage door, a glass door under a lime canopy and a helmet sign on its roof. */
export function CompanyTwo(props: GroupProps) {
  return (
    <group {...props}>
      {merged.map(([key, geometry]) => (
        <mesh key={key} geometry={geometry} material={MATERIAL(key)} userData={key === 'glass' ? LIGHTS : undefined} castShadow={key === 'companyCream'} receiveShadow={key === 'companyAsphalt'} />
      ))}
    </group>
  )
}
