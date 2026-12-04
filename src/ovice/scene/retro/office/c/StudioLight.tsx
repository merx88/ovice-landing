import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, Shape } from 'three'
import { roundedCylinder } from '../../../geometry'
import { extrudeLow } from '../../../city/buildings/low'
import { glow, toy } from '../../materials'
import { ball, merged, rod, rodX, rodZ } from './parts'

// OF-SDL-01 · studio light: a round cream lamp head facing the front, its warm lens glowing in a
// dark bezel, four charcoal barn doors flared open round it and vent slits on its back, held in an
// orange yoke on a steel column with an orange clamp, on a tripod of three cream legs splayed from
// an orange collar, each on a small dark foot. The lens (`lens`) is what would switch it on and off.
const HEAD = { radius: 0.16, length: 0.26, y: 1.3 } as const
const FRONT = HEAD.length / 2
const COLLAR = 0.52
const SPREAD = 0.25

/** A tripod leg from the collar down to its foot at `angle` round the column. */
function leg(angle: number) {
  const [x, z] = [Math.sin(angle) * SPREAD, Math.cos(angle) * SPREAD]
  const length = Math.hypot(SPREAD, COLLAR)
  const tilt = Math.atan2(SPREAD, COLLAR)
  return rod(0.014, length, 8)
    .rotateX(-tilt)
    .rotateY(angle)
    .translate(x / 2, COLLAR / 2, z / 2)
}
const LEGS = [Math.PI / 3, Math.PI, -Math.PI / 3]

/** A barn door: a trapezoid wider at its outer edge, hinged on the bezel's rim along x, opening to +z. */
function flapShape(inner: number, outer: number, long: number) {
  const shape = new Shape()
  shape.moveTo(-inner / 2, 0)
  shape.lineTo(inner / 2, 0)
  shape.lineTo(outer / 2, long)
  shape.lineTo(-outer / 2, long)
  shape.closePath()
  return shape
}

// Every part made once, for every copy
const legs = merged(LEGS.map(leg))
const feet = merged(LEGS.map((angle) => ball(0.026, 8).translate(Math.sin(angle) * SPREAD, 0.022, Math.cos(angle) * SPREAD)))
const collar = merged([rod(0.04, 0.08, 12).translate(0, COLLAR, 0), rod(0.03, 0.05, 12).translate(0, 0.95, 0)])
const column = rod(0.018, HEAD.y - HEAD.radius - 0.13 - COLLAR + 0.04, 8).translate(0, (HEAD.y - HEAD.radius - 0.13 + COLLAR) / 2, 0)
/** The yoke: a bar under the head and an arm up either side to its pivots. */
const YOKE = { width: 2 * HEAD.radius + 0.07, low: HEAD.y - HEAD.radius - 0.13 } as const
const yoke = merged([
  new BoxGeometry(YOKE.width, 0.035, 0.04).translate(0, YOKE.low, 0),
  ...[-1, 1].map((side) => new BoxGeometry(0.035, HEAD.y - YOKE.low, 0.04).translate((side * YOKE.width) / 2, (HEAD.y + YOKE.low) / 2, 0)),
  rodX(0.032, YOKE.width + 0.05, 12).translate(0, HEAD.y, 0),
])
const head = roundedCylinder(HEAD.radius, HEAD.radius, HEAD.length, 0.05, 16).translate(0, -HEAD.length / 2, 0).rotateX(Math.PI / 2)
const bezel = rodZ(HEAD.radius + 0.012, 0.04, 16).translate(0, 0, FRONT)
const lens = rodZ(HEAD.radius - 0.03, 0.02, 16).translate(0, 0, FRONT + 0.015)
const vents = merged([-0.06, -0.02, 0.02, 0.06].map((x) => new BoxGeometry(0.018, 0.1, 0.01).translate(x, 0, -FRONT - 0.002)))
const FLAP = { inner: 2 * HEAD.radius, outer: 2 * HEAD.radius + 0.08, long: 0.15, open: 0.7 } as const
const flap = extrudeLow(flapShape(FLAP.inner, FLAP.outer, FLAP.long), 0.012, 0).rotateX(Math.PI / 2)
/** The four doors, each turned to its side of the bezel and flared open. */
const flaps = merged(
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((turn) =>
    flap
      .clone()
      .rotateX(-FLAP.open)
      .translate(0, HEAD.radius + 0.01, 0)
      .rotateZ(turn)
      .translate(0, 0, FRONT + 0.02),
  ),
)

export function OfficeStudioLight(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={legs} material={toy('cream')} castShadow />
      <mesh geometry={feet} material={toy('charcoal')} />
      <mesh geometry={collar} material={toy('orange')} castShadow />
      <mesh geometry={column} material={toy('steel')} castShadow />
      <mesh geometry={yoke} material={toy('orange')} castShadow />
      <group position-y={HEAD.y}>
        <mesh geometry={head} material={toy('cream')} castShadow />
        <mesh geometry={bezel} material={toy('charcoal')} />
        <mesh name="lens" geometry={lens} material={glow('noteYellow', 1)} />
        <mesh geometry={vents} material={toy('charcoal')} />
        <mesh geometry={flaps} material={toy('graphite')} castShadow />
      </group>
    </group>
  )
}
