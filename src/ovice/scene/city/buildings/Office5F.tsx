import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry, Path, Shape, TorusGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { blockLow, disc, doorFrame, extrudeLow, roundTop } from './low'

// The cloud tower, after its four-view sheet: a round tower of five storeys.
// Three storeys of blue glass between cream piers stand on a round plinth, an
// orange-framed door in front; a cream ring over them; two storeys wrapped in
// an orange screen showing Claude's cloud, glass at the back, between two thin
// slate bands, an orange ring round them on four spokes; a cream ring and a
// stepped crown on top, four columns round an orange core, an orange ring
// round them, and an orange mast.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): the tower's own silhouette in
// 24 sides, everything smaller in 8 to 16, glass opaque and nothing behind it.

const R = 0.8
const SIDES = 24
const PLINTH = { radius: 0.93, top: 0.1 } as const
const LOWER = { from: PLINTH.top, to: 1.62 } as const
const RING1 = { from: 1.62, to: 1.76, radius: 0.88 } as const
const SCREEN = { from: 1.82, to: 2.62 } as const
const RING2 = { from: 2.68, to: 2.82, radius: 0.86 } as const

/** A drum: a cylinder of `radius` from `from` to `to`, `sides` round, open or closed, part of the way round from `start` for `arc`. */
function drum(radius: number, from: number, to: number, sides = SIDES, open = false, start = 0, arc = Math.PI * 2): BufferGeometry {
  return new CylinderGeometry(radius, radius, to - from, sides, 1, open, start, arc).translate(0, (from + to) / 2, 0)
}

// The base: plinth, three storeys of glass, the cream piers, the slate bands across the glass, the door
const plinth = blockLow(disc(PLINTH.radius, SIDES), 0, PLINTH.top, 0.03)
const lowerGlass = drum(R, LOWER.from, LOWER.to, SIDES, true)
const PIERS = 8
const pierGeometry = mergeGeometries(
  Array.from({ length: PIERS }, (_, k) => {
    const angle = (k / PIERS) * Math.PI * 2 + Math.PI / PIERS
    return new CylinderGeometry(0.07, 0.07, LOWER.to - LOWER.from, 8).translate(Math.sin(angle) * (R + 0.01), (LOWER.from + LOWER.to) / 2, Math.cos(angle) * (R + 0.01))
  }),
)
const glassBands = mergeGeometries([0.62, 1.12].map((y) => drum(R + 0.008, y - 0.015, y + 0.015, SIDES, true)))
const frame = extrudeLow(doorFrame(0.42, 0.46, 0.16, 0.06), 0.07, 0.015)
const door = extrudeLow(roundTop(0.3, 0.4, 0.1), 0.02, 0.006)

// The middle: a cream ring, the two slate bands, the screen in front and glass behind, the orange ring on its spokes
const ring1 = blockLow(disc(RING1.radius, SIDES), RING1.from, RING1.to - RING1.from, 0.03)
const slateBands = mergeGeometries([drum(R + 0.01, RING1.to, SCREEN.from), drum(R + 0.01, SCREEN.to, RING2.from)])
/** How far round the screen wraps, centred on the front. */
const SCREEN_ARC = Math.PI * 1.25
const screen = drum(R + 0.02, SCREEN.from, SCREEN.to, SIDES, true, -SCREEN_ARC / 2, SCREEN_ARC)
const backGlass = drum(R, SCREEN.from, SCREEN.to, SIDES, true, SCREEN_ARC / 2, Math.PI * 2 - SCREEN_ARC)
const HALO = { radius: 1.04, y: 2.22 } as const
const halo = new TorusGeometry(HALO.radius, 0.035, 6, 32).rotateX(Math.PI / 2).translate(0, HALO.y, 0)
const spokes = mergeGeometries(
  [0, 1, 2, 3].map((k) => {
    const angle = (k / 4) * Math.PI * 2 + Math.PI / 4
    const length = HALO.radius - R
    return new CylinderGeometry(0.025, 0.025, length, 6)
      .rotateZ(Math.PI / 2)
      .translate(R + length / 2, HALO.y, 0)
      .rotateY(angle)
  }),
)

/** Claude's cloud, drawn in a cream line with two eyes: an outline of three bumps over a flat foot, cut out of itself. */
function cloudLine(): Shape {
  const outer = (scale: number, into: Path) => {
    const bumps = [
      [-0.12, 0.0, 0.07],
      [-0.03, 0.06, 0.09],
      [0.09, 0.02, 0.075],
    ] as const
    into.moveTo(-0.19 * scale, -0.06 * scale)
    into.lineTo(0.17 * scale, -0.06 * scale)
    for (let k = bumps.length - 1; k >= 0; k--) {
      const [cx, cy, r] = bumps[k]
      for (let step = 0; step <= 6; step++) {
        const angle = (step / 6) * Math.PI
        into.lineTo((cx + Math.cos(angle) * r) * scale, (cy + Math.sin(angle) * r) * scale)
      }
    }
    return into
  }
  const shape = outer(1, new Shape()) as Shape
  // The inside, traced the other way round as a hole
  const hole = new Path()
  const inner = outer(0.78, new Path())
  const points = inner.getPoints().reverse()
  hole.moveTo(points[0].x, points[0].y + 0.005)
  for (const point of points.slice(1)) hole.lineTo(point.x, point.y + 0.005)
  shape.holes.push(hole)
  return shape
}
const cloud = extrudeLow(cloudLine(), 0.02, 0.004)
const eyes = mergeGeometries([-0.04, 0.04].map((x) => extrudeLow(disc(0.016, 8), 0.02, 0.004).translate(x, 0.0, 0)))

// The top: a cream ring, a stepped crown, four columns round an orange core, a ring round them, the mast
const ring2 = blockLow(disc(RING2.radius, SIDES), RING2.from, RING2.to - RING2.from, 0.03)
const crownBase = blockLow(disc(0.66, SIDES), RING2.to, 0.1, 0.025)
const COLUMNS = { from: RING2.to + 0.1, to: 3.28, radius: 0.27 } as const
const columns = mergeGeometries(
  [0, 1, 2, 3].map((k) => {
    const angle = (k / 4) * Math.PI * 2 + Math.PI / 4
    return new CylinderGeometry(0.045, 0.045, COLUMNS.to - COLUMNS.from, 8).translate(Math.sin(angle) * COLUMNS.radius, (COLUMNS.from + COLUMNS.to) / 2, Math.cos(angle) * COLUMNS.radius)
  }),
)
const core = drum(0.1, COLUMNS.from, COLUMNS.to, 12)
const crownTop = blockLow(disc(0.44, 16), COLUMNS.to, 0.06, 0.02)
const crownStep = blockLow(disc(0.26, 16), COLUMNS.to + 0.06, 0.06, 0.02)
const crownHalo = new TorusGeometry(0.54, 0.03, 6, 24).rotateX(Math.PI / 2).translate(0, COLUMNS.to - 0.08, 0)
const mast = mergeGeometries([drum(0.06, COLUMNS.to + 0.12, COLUMNS.to + 0.18, 10), drum(0.025, COLUMNS.to + 0.18, COLUMNS.to + 0.55, 8)])

/** The cloud tower: five round storeys, an orange screen with Claude's cloud, orange rings round it and its crown. */
export function Office5F(props: GroupProps) {
  const screenMiddle = (SCREEN.from + SCREEN.to) / 2
  return (
    <group {...props}>
      <mesh geometry={plinth} material={toy('putty')} receiveShadow />
      {/* Three storeys of glass */}
      <mesh geometry={lowerGlass} material={toy('towerGlass')} userData={LIGHTS} />
      <mesh geometry={glassBands} material={toy('slateGlass')} />
      <mesh geometry={pierGeometry} material={toy('cream')} castShadow />
      <group position={[0, PLINTH.top, R + 0.02]}>
        <mesh geometry={frame} material={toy('orange')} position-z={0.03} castShadow />
        <mesh geometry={door} material={toy('slateGlass')} position-z={0.02} userData={LIGHTS} />
      </group>
      {/* The screen storeys */}
      <mesh geometry={ring1} material={toy('cream')} castShadow />
      <mesh geometry={slateBands} material={toy('slateGlass')} />
      <mesh geometry={screen} material={toy('orange')} />
      <mesh geometry={backGlass} material={toy('towerGlass')} userData={LIGHTS} />
      <group position={[0, screenMiddle, R + 0.035]} scale={2.6}>
        <mesh geometry={cloud} material={toy('cream')} />
        <mesh geometry={eyes} material={toy('cream')} />
      </group>
      <mesh geometry={halo} material={toy('orange')} />
      <mesh geometry={spokes} material={toy('creamShade')} />
      {/* The crown */}
      <mesh geometry={ring2} material={toy('cream')} castShadow />
      <mesh geometry={crownBase} material={toy('cream')} />
      <mesh geometry={columns} material={toy('cream')} />
      <mesh geometry={core} material={toy('orange')} />
      <mesh geometry={crownTop} material={toy('cream')} castShadow />
      <mesh geometry={crownStep} material={toy('cream')} />
      <mesh geometry={crownHalo} material={toy('orange')} />
      <mesh geometry={mast} material={toy('orange')} />
    </group>
  )
}
