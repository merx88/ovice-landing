import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, CylinderGeometry, Path, Shape, TorusGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { RetroColor } from '../../retro/palette'
import { glow, toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { blockLow, disc, doorFrame, extrudeLow, ringShape } from './low'

// The coal power plant, after its four-view sheet: a light grey hall on a
// grey plinth, in the middle of its front a blue arch round a great fan over
// two roller doors, a row of three lit windows and a roller door either side
// of it; on its roof grey boxes with vents and two white stacks banded in blue.
// At its left two white tanks banded in blue, a grey pipe from the back one
// over to the hall, a blue one from the front one down to the ground; at its
// right a coal bunker with hazard stripes on its front, under a blue chute
// coming down off the hall. Behind, a vent, two lit windows and a pipe.
// The coal itself is the city's (`../PowerPlant.tsx`): a pile in the bunker
// that shrinks as the week is spent, so the model leaves the bunker empty.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it.

const W = 2.9
const D = 1.24
const PLINTH = 0.06
/** The hall: from left to right, front to back, and its roof's height. */
const HALL = { left: -0.92, right: 0.78, front: 0.42, back: -0.5, top: 0.7 } as const
const HALL_X = (HALL.left + HALL.right) / 2
const HALL_Z = (HALL.front + HALL.back) / 2
/** The two stacks on the hall's roof: where each stands and how high its lip is (m, as drawn). */
export const STACKS = [
  { x: 0.18, z: -0.26 },
  { x: 0.47, z: -0.26 },
] as const
export const STACK_TOP = 1.38
/** The coal bunker on the right, inside its walls: its middle, half its width and depth, and its walls' height (as drawn). */
export const BUNKER = { x: 1.11, z: 0, halfWidth: 0.25, halfDepth: 0.38, wall: 0.22 } as const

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
/** A drum standing on y = `from` up to `to`, of `radius` (to `top` at its top), `sides` round, at (x, z). */
const drum = (radius: number, from: number, to: number, x: number, z: number, top = radius, sides = 12) =>
  new CylinderGeometry(top, radius, to - from, sides).translate(x, (from + to) / 2, z)

// Every part is gathered by its colour, so that the building is a few meshes
const parts = new Map<string, BufferGeometry[]>()
const add = (key: string, ...geometries: BufferGeometry[]) => parts.set(key, [...(parts.get(key) ?? []), ...geometries])

// The plinth, the hall, a dark band round its foot, its roof's rim
add('roofGray', slab(W, D, 0.12, 0, PLINTH, 0.02))
add('plantGray', slab(HALL.right - HALL.left, HALL.front - HALL.back, 0.05, PLINTH, HALL.top - PLINTH, 0.02, HALL_X, HALL_Z))
add('gunmetal', slab(HALL.right - HALL.left + 0.03, HALL.front - HALL.back + 0.03, 0.06, PLINTH, 0.06, 0.01, HALL_X, HALL_Z))
add('plantGray', blockLow(frameShape(HALL.right - HALL.left + 0.03, HALL.front - HALL.back + 0.03, 0.06, 0.05), HALL.top, 0.035, 0.01).translate(HALL_X, 0, HALL_Z))

/** A roller door facing +z, its foot's middle at (x, y, z): grey slats and a lit slit across it. */
function rollerDoor(x: number, z: number, width: number, height: number, y = PLINTH) {
  add('gunmetal', new BoxGeometry(width + 0.04, height + 0.03, 0.03).translate(x, y + (height + 0.03) / 2, z))
  add('roofGray', new BoxGeometry(width, height, 0.03).translate(x, y + height / 2, z + 0.01))
  add('gunmetal', ...[0.25, 0.75].map((at) => new BoxGeometry(width - 0.02, 0.01, 0.01).translate(x, y + height * at, z + 0.03)))
  add('lit', new BoxGeometry(width * 0.7, 0.03, 0.01).translate(x, y + height * 0.5, z + 0.03))
}
/** A row of `count` lit windows facing +z round (x, y, z), in a dark frame. */
function windows(x: number, y: number, z: number, count: number) {
  const [pane, gap] = [0.075, 0.022]
  const width = count * pane + (count + 1) * gap
  add('gunmetal', new BoxGeometry(width, pane + gap * 2, 0.02).translate(x, y, z))
  for (let k = 0; k < count; k++) add('lit', new BoxGeometry(pane, pane, 0.02).translate(x - width / 2 + gap + pane / 2 + k * (pane + gap), y, z + 0.008))
}

// The front: the blue arch, the fan in it, a ledge and two roller doors under it; a wing either side with windows and a door
const ARCH = { x: -0.1, width: 0.72, height: 0.78, wall: 0.09 } as const
add('plantBlue', extrudeLow(doorFrame(ARCH.width, ARCH.height, 0.16, ARCH.wall), 0.14, 0.03).translate(ARCH.x, PLINTH, HALL.front + 0.03))
add('gunmetal', new BoxGeometry(ARCH.width - ARCH.wall * 2, 0.4, 0.03).translate(ARCH.x, 0.5, HALL.front + 0.01))
const FAN = { y: 0.5, z: HALL.front + 0.035 } as const
add('roofGray', extrudeLow(ringShape(0.17, 0.135, 16), 0.04, 0.01).translate(ARCH.x, FAN.y, FAN.z))
add('roofGray', ...[0, 1, 2, 3, 4].map((k) => new BoxGeometry(0.05, 0.13, 0.015).translate(0, 0.075, 0).rotateZ((k / 5) * Math.PI * 2 + 0.3).translate(ARCH.x, FAN.y, FAN.z)))
add('gunmetal', extrudeLow(disc(0.035, 8), 0.04, 0.01).translate(ARCH.x, FAN.y, FAN.z + 0.01))
add('plantGray', new BoxGeometry(ARCH.width - 0.1, 0.05, 0.08).translate(ARCH.x, 0.29, HALL.front + 0.03))
for (const x of [ARCH.x - 0.12, ARCH.x + 0.12]) rollerDoor(x, HALL.front + 0.005, 0.2, 0.19)
rollerDoor(-0.66, HALL.front, 0.22, 0.19)
rollerDoor(0.55, HALL.front, 0.22, 0.19)
windows(-0.66, 0.5, HALL.front + 0.005, 3)
windows(0.53, 0.5, HALL.front + 0.005, 3)

// The back: a vent, two lit windows, a pipe arching out of the ground and back
add('gunmetal', new BoxGeometry(0.34, 0.2, 0.04).translate(-0.4, 0.46, HALL.back - 0.01))
add('roofGray', ...[0, 1, 2, 3].map((k) => new BoxGeometry(0.28, 0.018, 0.02).translate(-0.4, 0.39 + k * 0.045, HALL.back - 0.035)))
for (const x of [-0.45, -0.28]) add('lit', new BoxGeometry(0.12, 0.07, 0.02).translate(x, 0.2, HALL.back - 0.005))
add(
  'roofGray',
  ...[0.12, 0.42].map((x) => drum(0.03, PLINTH, 0.2, x, HALL.back - 0.06, 0.03, 8)),
  new TorusGeometry(0.15, 0.03, 6, 6, Math.PI).translate(0.27, 0.2, HALL.back - 0.06),
)

// The roof: grey boxes with vents, two stacks banded in blue
/** A box on the roof, `width` × `depth` round (x, z), `height` high, its vent on its front. */
function roofBox(colour: string, x: number, z: number, width: number, depth: number, height: number) {
  add(colour, slab(width, depth, 0.03, HALL.top, height, 0.015, x, z))
  add(colour === 'gunmetal' ? 'roofGray' : 'gunmetal', ...[0, 1, 2].map((k) => new BoxGeometry(width * 0.55, 0.012, 0.015).translate(x, HALL.top + height * 0.3 + k * height * 0.2, z + depth / 2 + 0.005)))
}
roofBox('roofGray', -0.18, -0.12, 0.58, 0.46, 0.17)
roofBox('gunmetal', -0.68, -0.2, 0.3, 0.28, 0.1)
roofBox('gunmetal', 0.56, 0.12, 0.3, 0.24, 0.1)
add('gunmetal', slab(0.18, 0.14, 0.02, HALL.top + 0.17, 0.05, 0.01, -0.18, -0.12))
for (const { x, z } of STACKS) {
  const bands: [string, number, number][] = [
    ['plantWhite', HALL.top, 0.92],
    ['plantBlue', 0.92, 1.03],
    ['plantWhite', 1.03, 1.2],
    ['plantBlue', 1.2, 1.3],
    ['plantWhite', 1.3, STACK_TOP],
  ]
  const radius = (y: number) => 0.13 - ((y - HALL.top) / (STACK_TOP - HALL.top)) * 0.03
  for (const [colour, from, to] of bands) add(colour, drum(radius(from), from, to, x, z, radius(to), 12))
  add('gunmetal', extrudeLow(ringShape(0.105, 0.075, 12), 0.03, 0.008).rotateX(-Math.PI / 2).translate(x, STACK_TOP, z))
  add('coal', extrudeLow(disc(0.08, 12), 0.01, 0).rotateX(-Math.PI / 2).translate(x, STACK_TOP - 0.03, z))
}

// The tanks at the left, white banded in blue; a grey pipe from the back one to the hall, a blue one from the front one to the ground
const TANK = { x: -1.17, r: 0.19, top: 0.54 } as const
for (const z of [0.2, -0.22]) {
  add('plantWhite', drum(TANK.r, PLINTH, TANK.top, TANK.x, z, TANK.r, 14), drum(TANK.r - 0.02, TANK.top, TANK.top + 0.05, TANK.x, z, TANK.r - 0.08, 14))
  add('plantBlue', drum(TANK.r + 0.006, 0.36, 0.41, TANK.x, z, TANK.r + 0.006, 14))
  add('roofGray', drum(0.035, TANK.top + 0.05, TANK.top + 0.08, TANK.x, z, 0.035, 8))
}
const GREY_PIPE = { r: 0.035, bend: 0.06, z: -0.22, y: 0.84 } as const
add(
  'roofGray',
  drum(GREY_PIPE.r, TANK.top + 0.04, GREY_PIPE.y - GREY_PIPE.bend, TANK.x, GREY_PIPE.z, GREY_PIPE.r, 8),
  new TorusGeometry(GREY_PIPE.bend, GREY_PIPE.r, 6, 3, Math.PI / 2).rotateZ(Math.PI / 2).translate(TANK.x + GREY_PIPE.bend, GREY_PIPE.y - GREY_PIPE.bend, GREY_PIPE.z),
  new CylinderGeometry(GREY_PIPE.r, GREY_PIPE.r, -0.68 - (TANK.x + GREY_PIPE.bend), 8, 1, true)
    .rotateZ(Math.PI / 2)
    .translate((-0.68 + TANK.x + GREY_PIPE.bend) / 2, GREY_PIPE.y, GREY_PIPE.z),
  drum(GREY_PIPE.r, HALL.top + 0.1, GREY_PIPE.y, -0.68, GREY_PIPE.z, GREY_PIPE.r, 8),
)
const BLUE_PIPE = { r: 0.04, bend: 0.07, x: -0.97, z: 0.3, y: 0.32 } as const
add(
  'plantBlue',
  drum(BLUE_PIPE.r, PLINTH, BLUE_PIPE.y - BLUE_PIPE.bend, BLUE_PIPE.x, BLUE_PIPE.z, BLUE_PIPE.r, 8),
  new TorusGeometry(BLUE_PIPE.bend, BLUE_PIPE.r, 6, 3, Math.PI / 2).translate(BLUE_PIPE.x - BLUE_PIPE.bend, BLUE_PIPE.y - BLUE_PIPE.bend, BLUE_PIPE.z),
  new CylinderGeometry(BLUE_PIPE.r, BLUE_PIPE.r, 0.06, 8, 1, true).rotateZ(Math.PI / 2).translate(BLUE_PIPE.x - BLUE_PIPE.bend - 0.03, BLUE_PIPE.y, BLUE_PIPE.z),
)

// The coal bunker: low walls, hazard stripes on its front, the blue chute coming down over it off the hall on two legs
add('plantGray', blockLow(frameShape(BUNKER.halfWidth * 2 + 0.1, BUNKER.halfDepth * 2 + 0.1, 0.03, 0.05), PLINTH, BUNKER.wall, 0.01).translate(BUNKER.x, 0, BUNKER.z))
add('coal', slab(BUNKER.halfWidth * 2, BUNKER.halfDepth * 2, 0.02, PLINTH, 0.01, 0, BUNKER.x, BUNKER.z))
const FRONT_WALL = BUNKER.z + BUNKER.halfDepth + 0.05
add('hazardYellow', new BoxGeometry(0.4, 0.07, 0.015).translate(BUNKER.x, PLINTH + 0.1, FRONT_WALL + 0.005))
add('charcoal', ...[-3, -2, -1, 0, 1, 2, 3].map((k) => new BoxGeometry(0.02, 0.09, 0.016).rotateZ(-0.6).translate(BUNKER.x + k * 0.05, PLINTH + 0.1, FRONT_WALL + 0.008)))
const CHUTE = { from: HALL.right - 0.02, to: BUNKER.x + BUNKER.halfWidth + 0.05, high: 0.64, low: 0.4, z: 0.14, width: 0.4 } as const
const chuteLength = Math.hypot(CHUTE.to - CHUTE.from, CHUTE.high - CHUTE.low)
const chuteTilt = -Math.atan2(CHUTE.high - CHUTE.low, CHUTE.to - CHUTE.from)
const chuteAt = (along: number, up: number, out: number, geometry: BufferGeometry) =>
  geometry.translate(along, up, out).rotateZ(chuteTilt).translate((CHUTE.from + CHUTE.to) / 2, (CHUTE.high + CHUTE.low) / 2, CHUTE.z)
add('plantBlue', chuteAt(0, 0, 0, new BoxGeometry(chuteLength, 0.045, CHUTE.width)), ...[-1, 1].map((side) => chuteAt(0, 0.03, (side * CHUTE.width) / 2, new BoxGeometry(chuteLength, 0.06, 0.03))))
add('plantBlue', ...[0.2, 0.4, 0.6, 0.8].map((at) => chuteAt(chuteLength * (at - 0.5), 0.028, 0, new BoxGeometry(0.012, 0.012, CHUTE.width - 0.02))))
add('roofGray', ...[CHUTE.z - CHUTE.width / 2 + 0.03, CHUTE.z + CHUTE.width / 2 - 0.03].map((z) => drum(0.02, PLINTH + BUNKER.wall, CHUTE.low, CHUTE.to - 0.05, z, 0.02, 6)))

/** The parts of each colour as one geometry; built once. */
const merged = [...parts].map(([key, geometries]) => {
  for (const geometry of geometries) geometry.deleteAttribute('uv')
  return [key, mergeGeometries(geometries.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry)))] as const
})
const MATERIAL = (key: string) => (key === 'lit' ? glow('noteYellow', 0.7) : toy(key as RetroColor))

/** The coal power plant: a grey hall with a great fan in a blue arch, two banded stacks, tanks at its left and a coal bunker at its right. */
export function PowerPlant(props: GroupProps) {
  return (
    <group {...props}>
      {merged.map(([key, geometry]) => (
        <mesh key={key} geometry={geometry} material={MATERIAL(key)} userData={key === 'lit' ? LIGHTS : undefined} castShadow={key === 'plantGray'} receiveShadow={key === 'roofGray'} />
      ))}
    </group>
  )
}
