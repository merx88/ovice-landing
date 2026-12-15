import type { GroupProps } from '@react-three/fiber'
import { Box3, BoxGeometry, CylinderGeometry, LatheGeometry, Shape, SphereGeometry, TorusGeometry, Vector2, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { RetroColor } from '../../retro/palette'
import { toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { archShape, blockLow, disc, extrudeLow, ringShape, roundTop } from './low'

// The power plant, after its sheet (2026-12-09): two white cooling towers on
// blue feet with dark arches, blue lips round their mouths; beside them a
// white turbine hall with a rounded top, a slate roof inside a grey rim, a
// great grey fan on its front and a row of windows down its right side, a
// vent on its roof; two silver pipes from its front down into a white tank
// lying on the ground, banded in blue. In front at the right a small office
// with a blue rim round its slate roof, its door and windows on its right
// side; behind it a round house under a blue dome with a white ball on a
// stem, its door on its right; at the back a grey lattice tower with an
// aerial. Beside the office a low coal yard: the coal itself is the city's
// (`../PowerPlant.tsx`), a pile that shrinks as the week is spent, so the
// model leaves the yard empty. The smoke out of the towers is the city's too.
// Modelled in metres as the plant stands, then moved so that its footprint's
// middle is on the origin; the front faces +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it.

/** The cooling towers: where each stands, their feet, waists and mouths (m). */
const TOWERS = [
  { x: -3.95, z: 0.85 },
  { x: -3.45, z: -2.3 },
] as const
const TOWER = { foot: 1.5, base: 0.85, waist: 1.02, lip: { from: 4.45, to: 4.95, outer: 1.18, inner: 0.95 }, mouth: 4.6, arches: 8 } as const
/** The turbine hall: from left to right, back to front, its height and how round its top is. */
const HALL = { left: -1.8, right: 2.0, back: -2.6, front: 0.2, height: 2.8, round: 0.9 } as const
/** The fan on the hall's front: its middle, its ring's radius. */
const FAN = { x: 0.15, y: 1.3, r: 0.85 } as const
/** The tank lying in front of the hall at the left, along x: its ends, its middle's z, its radius. */
const TANK = { left: -2.2, right: 0.45, z: 1.2, r: 0.45 } as const
/** The pipes from the hall's front down into the tank: their x, the height they leave at, their radius and bend. */
const PIPES = { xs: [-1.45, -1.0], y: 1.55, r: 0.13, bend: 0.25 } as const
/** The office in front at the right. */
const OFFICE = { left: 1.2, right: 3.2, back: 0.5, front: 2.1, height: 1.3 } as const
/** The domed house at the right. */
const DOME = { x: 3.95, z: -1.0, r: 1.1, wall: 1.12 } as const
/** The lattice tower at the back: its middle, half its foot and its top, its platform's height, its aerial's top. */
const LATTICE = { x: 2.9, z: -3.1, foot: 0.5, top: 0.22, deck: 5.2, aerial: 6.6 } as const
/** The coal yard beside the office: its middle, half its width and depth, its walls' height. */
const YARD = { x: 4.45, z: 1.45, half: 0.8, wall: 0.25 } as const

// Every part is gathered by its colour, so that the building is a few meshes
const parts = new Map<string, BufferGeometry[]>()
const add = (key: string, ...geometries: BufferGeometry[]) => parts.set(key, [...(parts.get(key) ?? []), ...geometries])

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
/** A block on the ground's plan between x `left`…`right` and z `back`…`front`, from `base` up `height`. */
const block = (left: number, right: number, back: number, front: number, base: number, height: number, bevel: number, r = 0.08) =>
  blockLow(rounded(right - left, front - back, r), base, height, bevel).translate((left + right) / 2, 0, (back + front) / 2)
/** A round of `radius` standing from `from` up to `to` at (x, z), `top` its radius at the top. */
const drum = (radius: number, from: number, to: number, x: number, z: number, top = radius, sides = 16, open = false) =>
  new CylinderGeometry(top, radius, to - from, sides, 1, open).translate(x, (from + to) / 2, z)
/** A rod of `radius` from `a` to `b`. */
function rod(a: readonly [number, number, number], b: readonly [number, number, number], radius: number, sides = 6): BufferGeometry {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const length = Math.hypot(dx, dy, dz)
  const geometry = new CylinderGeometry(radius, radius, length, sides, 1, true)
  // Up along y, turned to lie along (dx, dy, dz)
  geometry.rotateX(Math.acos(Math.max(-1, Math.min(1, dy / length))))
  geometry.rotateY(Math.atan2(dx, dz))
  return geometry.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
}
/** A square bar `thick` thick from `a` to `b`. */
function bar(a: readonly [number, number, number], b: readonly [number, number, number], thick: number): BufferGeometry {
  return rod(a, b, thick / 2, 4)
}

// The cooling towers: a blue foot with dark arches round it, a white shell narrowing to its waist, a blue lip, dark inside
for (const { x, z } of TOWERS) {
  add('plantBlue', drum(TOWER.foot, 0, TOWER.base, x, z, TOWER.foot - 0.04, 28))
  const shell = [
    [TOWER.foot - 0.1, TOWER.base - 0.02],
    [1.3, 1.6],
    [1.17, 2.6],
    [TOWER.waist + 0.04, 3.6],
    [TOWER.waist, 4.1],
    [TOWER.waist + 0.04, TOWER.lip.from + 0.05],
  ].map(([r, y]) => new Vector2(r, y))
  add('plantWhite', new LatheGeometry(shell, 28).translate(x, 0, z))
  const lip = [
    [TOWER.lip.inner, TOWER.lip.from],
    [TOWER.lip.outer, TOWER.lip.from],
    [TOWER.lip.outer + 0.02, TOWER.lip.to - 0.06],
    [TOWER.lip.outer - 0.04, TOWER.lip.to],
    [TOWER.lip.inner + 0.04, TOWER.lip.to],
    [TOWER.lip.inner, TOWER.lip.to - 0.06],
    [TOWER.lip.inner, TOWER.lip.from],
  ].map(([r, y]) => new Vector2(r, y))
  add('plantBlue', new LatheGeometry(lip.reverse(), 28).translate(x, 0, z))
  add('gunmetal', drum(TOWER.lip.inner, TOWER.mouth - 0.02, TOWER.mouth, x, z, TOWER.lip.inner, 20))
  for (let k = 0; k < TOWER.arches; k++) {
    const angle = ((k + 0.5) / TOWER.arches) * Math.PI * 2
    add('gunmetal', extrudeLow(archShape(0.4, 0.58, 4), 0.06, 0).translate(0, 0, TOWER.foot - 0.015).rotateY(angle).translate(x, 0, z))
  }
}

// The turbine hall: its white body, rounded over the top from side to side; the slate roof over it inside a grey rim at its front
// and back; a grey foot round it
/** The top of the hall's outline, `out` larger each way, from its right side at `from` up over and down its left side. */
function hallTop(out: number, from: number): Vector2[] {
  const width = (HALL.right - HALL.left) / 2 + out
  const over = roundTop(width * 2, HALL.height + out, HALL.round + out, 6)
    .getPoints()
    .filter((point) => point.y > from)
  return [new Vector2(width, from), ...over, new Vector2(-width, from)]
}
const HALL_X = (HALL.left + HALL.right) / 2
const HALL_Z = (HALL.back + HALL.front) / 2
const HALL_DEPTH = HALL.front - HALL.back
add('plantWhite', extrudeLow(roundTop(HALL.right - HALL.left, HALL.height, HALL.round, 6), HALL_DEPTH, 0.04).translate(HALL_X, 0, HALL_Z))
/** A band over the top of the hall: its outline `out` larger, `thick` deep, from `from` up. */
function cap(out: number, thick: number, from: number): Shape {
  const outer = hallTop(out, from)
  const inner = hallTop(out - thick, from)
  return new Shape([...outer, ...inner.reverse()])
}
add('parkSlate', extrudeLow(cap(0.05, 0.12, HALL.height - HALL.round - 0.2), HALL_DEPTH - 0.1, 0.02).translate(HALL_X, 0, HALL_Z))
for (const z of [HALL.front, HALL.back]) add('steel', extrudeLow(cap(0.08, 0.2, HALL.height - HALL.round - 0.3), 0.14, 0.03).translate(HALL_X, 0, z))
add('steel', block(HALL.left - 0.04, HALL.right + 0.04, HALL.back - 0.04, HALL.front + 0.04, 0, 0.12, 0.02, 0.06))
// The vent on its roof
const VENT = { x: 0.55, z: -1.3, width: 0.9, depth: 0.7, height: 0.45 } as const
add('steel', block(VENT.x - VENT.width / 2, VENT.x + VENT.width / 2, VENT.z - VENT.depth / 2, VENT.z + VENT.depth / 2, HALL.height - 0.05, VENT.height, 0.04))
add(
  'gunmetal',
  ...[0, 1, 2, 3].map((k) =>
    new BoxGeometry(VENT.width * 0.6, 0.035, 0.03).translate(VENT.x, HALL.height + 0.08 + k * 0.08, VENT.z + VENT.depth / 2 + 0.01),
  ),
)
// The fan on its front: a grey ring, dark inside, five blades round a hub
const FAN_Z = HALL.front + 0.02
add('steel', extrudeLow(ringShape(FAN.r, FAN.r - 0.14, 28), 0.14, 0.03).translate(FAN.x, FAN.y, FAN_Z + 0.05))
add('gunmetal', extrudeLow(disc(FAN.r - 0.12, 24), 0.04, 0).translate(FAN.x, FAN.y, FAN_Z))
add(
  'roofGray',
  ...Array.from({ length: 5 }, (_, k) =>
    extrudeLow(rounded(0.26, 0.55, 0.12), 0.03, 0.01)
      .rotateY(0.35)
      .translate(0, 0.33, 0)
      .rotateZ((k / 5) * Math.PI * 2 + 0.4)
      .translate(FAN.x, FAN.y, FAN_Z + 0.07),
  ),
)
add('gunmetal', extrudeLow(disc(0.17, 12), 0.1, 0.03).translate(FAN.x, FAN.y, FAN_Z + 0.1))
// A row of three windows down its right side, in a grey frame
// Their glass under the band over the hall's top, whose side it would otherwise lie on
const WINDOWS = { z: -0.45, y: 1.48, pane: 0.36, height: 0.42, gap: 0.06 } as const
const frame = WINDOWS.pane * 3 + WINDOWS.gap * 4
add('steel', new BoxGeometry(0.04, WINDOWS.height + WINDOWS.gap * 2, frame).translate(HALL.right + 0.02, WINDOWS.y, WINDOWS.z))
add(
  'glass',
  ...[-1, 0, 1].map((k) =>
    new BoxGeometry(0.03, WINDOWS.height, WINDOWS.pane).translate(HALL.right + 0.035, WINDOWS.y, WINDOWS.z + k * (WINDOWS.pane + WINDOWS.gap)),
  ),
)

// The pipes: out of the hall's front, bending down into the tank; the tank lying in front, white banded in blue, round at its ends
const TANK_Y = TANK.r + 0.03
for (const x of PIPES.xs) {
  const bendZ = TANK.z - PIPES.bend
  add(
    'plantGray',
    rod([x, PIPES.y, HALL.front], [x, PIPES.y, bendZ], PIPES.r, 12),
    new TorusGeometry(PIPES.bend, PIPES.r, 8, 6, Math.PI / 2).rotateY(-Math.PI / 2).translate(x, PIPES.y - PIPES.bend, bendZ),
    rod([x, PIPES.y - PIPES.bend, TANK.z], [x, TANK_Y + TANK.r - 0.02, TANK.z], PIPES.r, 12),
    new CylinderGeometry(PIPES.r + 0.04, PIPES.r + 0.04, 0.14, 12).rotateX(Math.PI / 2).translate(x, PIPES.y, HALL.front + 0.07),
  )
  add('steel', drum(PIPES.r + 0.05, TANK_Y + TANK.r - 0.06, TANK_Y + TANK.r + 0.1, x, TANK.z, PIPES.r + 0.05, 12))
}
/** A piece of the tank between `from` and `to` along x, of `radius`. */
const tankPiece = (from: number, to: number, radius: number) =>
  drum(radius, from, to, 0, 0, radius, 24, true).rotateZ(-Math.PI / 2).translate(0, TANK_Y, TANK.z)
const NECK = { from: -0.6, to: -0.3, r: TANK.r - 0.08 } as const
add('plantWhite', tankPiece(TANK.left, NECK.from, TANK.r), tankPiece(NECK.to, TANK.right, TANK.r), tankPiece(NECK.from, NECK.to, NECK.r))
add('plantBlue', tankPiece(-1.35, -1.05, TANK.r + 0.03), tankPiece(0.1, 0.35, TANK.r + 0.03))
// Its ends, round
add(
  'plantWhite',
  new SphereGeometry(TANK.r, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).rotateZ(-Math.PI / 2).translate(TANK.right, TANK_Y, TANK.z),
)
add(
  'plantBlue',
  new SphereGeometry(TANK.r, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1).rotateZ(Math.PI / 2).translate(TANK.left, TANK_Y, TANK.z),
)

// The office: white walls, a blue rim round its slate roof, a vent on it; its door with a step and two windows on its right side
add('plantWhite', block(OFFICE.left, OFFICE.right, OFFICE.back, OFFICE.front, 0, OFFICE.height, 0.04))
add('plantBlue', block(OFFICE.left - 0.06, OFFICE.right + 0.06, OFFICE.back - 0.06, OFFICE.front + 0.06, OFFICE.height - 0.04, 0.2, 0.05, 0.12))
add('parkSlate', block(OFFICE.left + 0.1, OFFICE.right - 0.1, OFFICE.back + 0.1, OFFICE.front - 0.1, OFFICE.height + 0.1, 0.07, 0.01))
add('steel', block(1.95, 2.45, 1.05, 1.45, OFFICE.height + 0.15, 0.3, 0.03))
add('gunmetal', ...[0, 1, 2].map((k) => new BoxGeometry(0.3, 0.03, 0.02).translate(2.2, OFFICE.height + 0.24 + k * 0.07, 1.46)))
add('gunmetal', extrudeLow(rounded(0.44, 0.95, 0.03), 0.05, 0.015).rotateY(Math.PI / 2).translate(OFFICE.right + 0.01, 0.06 + 0.475, 1.72))
add('steel', drum(0.025, 0.46, 0.62, OFFICE.right + 0.05, 1.58, 0.025, 6))
add('plantWhite', block(OFFICE.right, OFFICE.right + 0.3, 1.45, 2.0, 0, 0.06, 0.015, 0.03))
for (const z of [0.72, 1.18]) {
  add('steel', new BoxGeometry(0.04, 0.5, 0.42).translate(OFFICE.right + 0.01, 0.78, z))
  add('glass', new BoxGeometry(0.03, 0.4, 0.32).translate(OFFICE.right + 0.025, 0.78, z))
}

// The domed house: white walls, a grey band, the blue dome ribbed, a white ball on a grey stem; an arched door on its right
add('plantWhite', drum(DOME.r, 0, DOME.wall, DOME.x, DOME.z, DOME.r, 32))
add('steel', blockLow(disc(DOME.r + 0.07, 32), DOME.wall - 0.02, 0.18, 0.05).translate(DOME.x, 0, DOME.z))
const DOME_FOOT = DOME.wall + 0.14
const DOME_TOP = { r: DOME.r - 0.06, height: 0.95 } as const
add(
  'plantBlue',
  new SphereGeometry(DOME_TOP.r, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2)
    .scale(1, DOME_TOP.height / DOME_TOP.r, 1)
    .translate(DOME.x, DOME_FOOT, DOME.z),
)
add(
  'plantBlue',
  ...Array.from({ length: 6 }, (_, k) =>
    new TorusGeometry(DOME_TOP.r + 0.005, 0.025, 4, 6, Math.PI / 2)
      .scale(1, DOME_TOP.height / DOME_TOP.r, 1)
      .rotateY((k / 6) * Math.PI * 2 + 0.3)
      .translate(DOME.x, DOME_FOOT, DOME.z),
  ),
)
add('steel', drum(0.07, DOME_FOOT + DOME_TOP.height - 0.05, DOME_FOOT + DOME_TOP.height + 0.35, DOME.x, DOME.z, 0.06, 8))
add('plantWhite', new SphereGeometry(0.22, 14, 10).translate(DOME.x, DOME_FOOT + DOME_TOP.height + 0.5, DOME.z))
add('gunmetal', extrudeLow(archShape(0.55, 0.9, 5), 0.08, 0.02).rotateY(Math.PI / 2).translate(DOME.x + DOME.r - 0.02, 0, DOME.z + 0.15))

// The lattice tower: four legs leaning in, rings of bars and crossed braces between them, a deck, a drum and an aerial on top
/** A leg's point `y` up, on the side (sx, sz) of the tower's middle. */
const corner = (y: number, [sx, sz]: readonly [number, number]) => {
  const half = LATTICE.foot + ((LATTICE.top - LATTICE.foot) * y) / LATTICE.deck
  return [LATTICE.x + sx * half, y, LATTICE.z + sz * half] as const
}
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const
const LEVELS = [0, 1.3, 2.6, 3.9, LATTICE.deck]
CORNERS.forEach((a, side) => {
  const b = CORNERS[(side + 1) % CORNERS.length]!
  add('steel', bar(corner(0, a), corner(LATTICE.deck, a), 0.12))
  LEVELS.forEach((y, level) => {
    if (level > 0) add('steel', bar(corner(y, a), corner(y, b), 0.08))
    const up = LEVELS[level + 1]
    if (up !== undefined) add('steel', bar(corner(y, a), corner(up, b), 0.06), bar(corner(y, b), corner(up, a), 0.06))
  })
})
add('steel', blockLow(rounded(LATTICE.top * 2 + 0.3, LATTICE.top * 2 + 0.3, 0.1), LATTICE.deck, 0.14, 0.04).translate(LATTICE.x, 0, LATTICE.z))
add(
  'steel',
  drum(0.2, LATTICE.deck + 0.14, LATTICE.deck + 0.5, LATTICE.x, LATTICE.z, 0.14, 12),
  drum(0.05, LATTICE.deck + 0.5, LATTICE.aerial, LATTICE.x, LATTICE.z, 0.04, 8),
)
add('steel', new SphereGeometry(0.09, 10, 6).translate(LATTICE.x, LATTICE.aerial, LATTICE.z))

// The coal yard: a pad and low walls round it, open at the front; the coal is the city's
// The pad's sides under its walls lie inside them: never in one plane with their outsides
const PAD_IN = YARD.wall / 4
add('steel', block(YARD.x - YARD.half + PAD_IN, YARD.x + YARD.half - PAD_IN, YARD.z - YARD.half + PAD_IN, YARD.z + YARD.half, 0, 0.05, 0.01, 0.06))
add(
  'plantGray',
  block(YARD.x - YARD.half, YARD.x - YARD.half + 0.12, YARD.z - YARD.half, YARD.z + YARD.half, 0, YARD.wall, 0.02, 0.03),
  block(YARD.x + YARD.half - 0.12, YARD.x + YARD.half, YARD.z - YARD.half, YARD.z + YARD.half, 0, YARD.wall, 0.02, 0.03),
  block(YARD.x - YARD.half, YARD.x + YARD.half, YARD.z - YARD.half, YARD.z - YARD.half + 0.12, 0, YARD.wall, 0.02, 0.03),
)

// The footprint's middle on the origin: every part, and what the city reads off the model, moved by as much
const all = new Box3()
for (const geometries of parts.values())
  for (const geometry of geometries) {
    geometry.computeBoundingBox()
    all.union(geometry.boundingBox!)
  }
const SHIFT = { x: -(all.min.x + all.max.x) / 2, z: -(all.min.z + all.max.z) / 2 } as const
for (const geometries of parts.values()) for (const geometry of geometries) geometry.translate(SHIFT.x, 0, SHIFT.z)

/** The cooling towers' mouths, where the smoke comes out: where each stands, and how high (m, as modelled). */
export const STACKS = TOWERS.map(({ x, z }) => ({ x: x + SHIFT.x, z: z + SHIFT.z }))
export const STACK_TOP = TOWER.mouth
/** The coal yard, inside its walls: its middle, half its width and depth, and its walls' height (as modelled). */
export const BUNKER = { x: YARD.x + SHIFT.x, z: YARD.z + SHIFT.z, halfWidth: YARD.half - 0.15, halfDepth: YARD.half - 0.15, wall: YARD.wall } as const

/** The parts of each colour as one geometry; built once. */
const merged = [...parts].map(([key, geometries]) => {
  for (const geometry of geometries) {
    geometry.deleteAttribute('uv')
    geometry.deleteAttribute('uv1')
  }
  return [key, mergeGeometries(geometries.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry)))] as const
})
const MATERIAL = (key: string) => (key === 'glass' ? toy('powderBlue') : toy(key as RetroColor))

/** The power plant: two cooling towers, a turbine hall with a great fan, a tank, an office, a domed house and a lattice tower. */
export function PowerPlant(props: GroupProps) {
  return (
    <group {...props}>
      {merged.map(([key, geometry]) => (
        <mesh
          key={key}
          geometry={geometry}
          material={MATERIAL(key)}
          userData={key === 'glass' ? LIGHTS : undefined}
          castShadow={key === 'plantWhite'}
          receiveShadow={key === 'steel'}
        />
      ))}
    </group>
  )
}
