import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry, Shape, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { RetroColor } from '../../retro/palette'
import { toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { blockLow, disc, extrudeLow } from './low'

// Claude's headquarters, after its four-view sheet: a hall of cream on a grey
// plinth, an orange band and a grey roof round it, tall slate windows in
// threes. Its middle block stands forward of its two wings, and in front of it
// a porch of four cream columns over glass doors, three wide steps with grey
// handrails up to it. On the middle block a cream drum with Claude's orange
// star on its front, a grey rim, and an orange dome ribbed from its foot to a
// grey cap.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it.

/** The wings: from one end to the other, and their front and back. */
const WINGS = { half: 1.15, front: 0.22, back: -0.6 } as const
/** The middle block, forward of the wings and behind them: its half width, front and back. */
const MIDDLE = { half: 0.6, front: 0.3, back: -0.68 } as const
/** Heights: the plinth's top, the walls' top, the orange band's top, the roof's top. */
const PLINTH = 0.12
const WALL = 0.56
const BAND = 0.59
const ROOF = 0.66
const MIDDLE_LIFT = 0.012
/** How far the plinth, the band and the roof stand out of the walls. */
const OUT = { plinth: 0.025, band: 0.012, roof: 0.035 } as const
/** The windows: their width, their foot and their top. */
const WINDOW = { width: 0.09, from: 0.21, to: 0.48 } as const
/** The drum on the middle block, its rim and the dome on it. */
const DRUM = { r: 0.5, z: -0.18, to: 1.0 } as const
const RIM = { r: 0.535, height: 0.07 } as const
const DOME = { r: 0.48, height: 0.27, ribs: 16 } as const
const CAP = { r: 0.1, height: 0.06 } as const
/** The porch: its columns' x and z, their radius, the beam over them, the steps in front. */
const PORCH = {
  xs: [-0.48, -0.24, 0.24, 0.48],
  z: 0.47,
  r: 0.048,
  half: 0.62,
  front: 0.56,
} as const
const STEPS = [
  { half: 0.7, front: 0.68 },
  { half: 0.66, front: 0.625 },
  { half: 0.62, front: 0.57 },
] as const
/** A step's height: the porch's floor, the top step, stands a little over the plinth it lies on (0.126 over 0.12), never in one plane with it. */
const STEP = 0.042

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
/** A block on the ground's plan between x ±`half` and z `back`…`front`, grown by `out` each way, from `base` up `height`. */
const block = (half: number, back: number, front: number, out: number, base: number, height: number, bevel: number, r = 0.06) =>
  blockLow(rounded(half * 2 + out * 2, front - back + out * 2, r + out), base, height, bevel).translate(0, 0, (front + back) / 2)

// Every part is gathered by its colour, so that the building is a few meshes
const parts = new Map<string, BufferGeometry[]>()
const add = (key: string, ...geometries: BufferGeometry[]) => parts.set(key, [...(parts.get(key) ?? []), ...geometries])

// The wings and the middle block: grey plinth, cream walls, orange band, grey roof
// (the middle block's roof a little higher, so that the two roofs never lie in one plane)
for (const [half, back, front, lift] of [
  [WINGS.half, WINGS.back, WINGS.front, 0],
  [MIDDLE.half, MIDDLE.back, MIDDLE.front, MIDDLE_LIFT],
] as const) {
  add('companyCharcoal', block(half, back, front, OUT.plinth, 0, PLINTH, 0.02))
  add('companyCream', block(half, back, front, 0, PLINTH, WALL - PLINTH, 0.015))
  add('parkOrange', block(half, back, front, OUT.band, WALL, BAND - WALL + lift, 0.01))
  add('companyCharcoal', block(half, back, front, OUT.roof, BAND + lift, ROOF - BAND, 0.025, 0.08))
}

/** A tall window, its foot's middle at (x, `WINDOW.from`), facing +z, standing just out of the wall at z = 0. */
const pane = (x: number) => extrudeLow(rounded(WINDOW.width, WINDOW.to - WINDOW.from, 0.02), 0.02, 0.006).translate(x, (WINDOW.from + WINDOW.to) / 2, 0.004)
/** The windows at `xs` along a wall: turned by `turn` and moved to (x, z). */
const windows = (xs: readonly number[], turn: number, x: number, z: number) => xs.map((at) => pane(at).rotateY(turn).translate(x, 0, z))
const WING_XS = [0.73, 0.875, 1.02]
const wingXs = [...WING_XS, ...WING_XS.map((x) => -x)]
add('glass', ...windows(wingXs, 0, 0, WINGS.front))
add('glass', ...windows(wingXs, Math.PI, 0, WINGS.back))
add('glass', ...windows([-0.26, 0, 0.26], Math.PI, 0, MIDDLE.back))
const SIDE_ZS = [-0.42, -0.19, 0.04]
add(
  'glass',
  ...windows(
    SIDE_ZS.map((z) => -z),
    Math.PI / 2,
    WINGS.half,
    0,
  ),
)
add('glass', ...windows(SIDE_ZS, -Math.PI / 2, -WINGS.half, 0))

// The drum, its rim, the ribbed dome and its cap, and Claude's star on the drum's front
add('companyCream', new CylinderGeometry(DRUM.r, DRUM.r, DRUM.to - ROOF, 32, 1, true).translate(0, (DRUM.to + ROOF) / 2, DRUM.z))
add('companyCharcoal', blockLow(disc(RIM.r, 32), DRUM.to, RIM.height, 0.03).translate(0, 0, DRUM.z))
const DOME_FOOT = DRUM.to + RIM.height - 0.01
add('parkOrange', new SphereGeometry(DOME.r, 32, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, DOME.height / DOME.r, 1).translate(0, DOME_FOOT, DRUM.z))
add(
  'parkOrange',
  ...Array.from({ length: DOME.ribs }, (_, k) =>
    new TorusGeometry(DOME.r + 0.002, 0.009, 3, 6, Math.PI / 2)
      .scale(1, DOME.height / DOME.r, 1)
      .rotateY((k / DOME.ribs) * Math.PI * 2)
      .translate(0, DOME_FOOT, DRUM.z),
  ),
)
add('companyCharcoal', blockLow(disc(CAP.r, 16), DOME_FOOT + DOME.height - 0.02, CAP.height, 0.02).translate(0, 0, DRUM.z))
/** Claude's star: eight rounded rays round a middle, on the drum's front. */
const STAR = { y: 0.855, ray: 0.11, z: DRUM.z + DRUM.r + 0.008 } as const
add(
  'parkOrange',
  ...Array.from({ length: 8 }, (_, k) =>
    extrudeLow(rounded(0.042, STAR.ray, 0.02), 0.025, 0.008)
      .translate(0, STAR.ray / 2 + 0.008, 0)
      .rotateZ((k / 8) * Math.PI * 2)
      .translate(0, STAR.y, STAR.z),
  ),
)

// The steps, the porch's columns and the beam over them, the doors
STEPS.forEach(({ half, front }, k) => add('parkCream', block(half, MIDDLE.front - 0.02, front, 0, k * STEP, STEP, 0.008, 0.03)))
const FLOOR = STEPS.length * STEP
for (const x of PORCH.xs) {
  add('companyCream', new CylinderGeometry(PORCH.r, PORCH.r, WALL - FLOOR - 0.04, 10, 1, true).translate(x, (WALL + FLOOR) / 2 - 0.02, PORCH.z))
  for (const y of [FLOOR, WALL - 0.04]) add('companyCream', blockLow(disc(PORCH.r + 0.018, 10), y, 0.025, 0.008).translate(x, 0, PORCH.z))
}
add('companyCream', block(PORCH.half, MIDDLE.front - 0.04, PORCH.front, 0, WALL - 0.015, 0.075, 0.012, 0.03))
add('parkOrange', block(PORCH.half, MIDDLE.front - 0.04, PORCH.front, OUT.band, WALL + 0.06, 0.025, 0.008, 0.03))
add('companyCharcoal', block(PORCH.half, MIDDLE.front - 0.04, PORCH.front, OUT.roof, WALL + 0.085, 0.06, 0.022, 0.06))
// The doors: a dark frame, two panes of glass, two handles
const DOOR = { half: 0.15, to: 0.47 } as const
add('companyCharcoal', extrudeLow(rounded(DOOR.half * 2, DOOR.to - FLOOR, 0.015), 0.03, 0.008).translate(0, (DOOR.to + FLOOR) / 2, MIDDLE.front + 0.01))
add(
  'glass',
  ...[-1, 1].map((side) =>
    extrudeLow(rounded(DOOR.half - 0.04, DOOR.to - FLOOR - 0.06, 0.01), 0.01, 0).translate(
      (side * DOOR.half) / 2,
      (DOOR.to + FLOOR) / 2,
      MIDDLE.front + 0.026,
    ),
  ),
)
add(
  'companyCharcoal',
  ...[-1, 1].map((side) => new CylinderGeometry(0.008, 0.008, 0.08, 5).translate(side * 0.022, (DOOR.to + FLOOR) / 2, MIDDLE.front + 0.035)),
)

// The handrails: a post at the foot of the steps, a rail up to the porch
/** A grey rod from `from` to `to`, both at the same x. */
function rod(from: readonly [number, number, number], to: readonly [number, number, number]): BufferGeometry {
  const [dy, dz] = [to[1] - from[1], to[2] - from[2]]
  const length = Math.hypot(dy, dz)
  const geometry = new CylinderGeometry(0.011, 0.011, length, 6, 1, true)
  geometry.rotateX(Math.atan2(dz, dy))
  return geometry.translate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2)
}
for (const x of [-0.37, 0.37]) {
  const foot = [x, STEP, STEPS[0].front - 0.03] as const
  const top = [x, STEP + 0.12, foot[2]] as const
  const end = [x, FLOOR + 0.12, PORCH.front - 0.02] as const
  add('companyCharcoal', rod(foot, top), rod(top, end), rod(end, [x, FLOOR, end[2]]))
}

/** The parts of each colour as one geometry; built once. */
const merged = [...parts].map(([key, geometries]) => {
  for (const geometry of geometries) geometry.deleteAttribute('uv')
  return [key, mergeGeometries(geometries.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry)))] as const
})
const MATERIAL = (key: string) => (key === 'glass' ? toy('slateGlass') : toy(key as RetroColor))

/** Claude's headquarters: a cream hall with a porch of columns, an orange dome on a drum with Claude's star. */
export function ClaudeBuilding(props: GroupProps) {
  return (
    <group {...props}>
      {merged.map(([key, geometry]) => (
        <mesh
          key={key}
          geometry={geometry}
          material={MATERIAL(key)}
          userData={key === 'glass' ? LIGHTS : undefined}
          castShadow={key === 'companyCream'}
          receiveShadow={key === 'companyCharcoal'}
        />
      ))}
    </group>
  )
}
