import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import { glow, toy } from '../../materials'
import { merged, rod, rodZ, roundBox, slat } from './parts'

// OF-GAG-01 · gauge: a chunky cream meter like an old radio on four short steel feet, its whole
// front a rounded orange bezel round a cream dial with a charcoal scale of ticks and an orange
// needle on a dark hub, three cream knobs and two glowing yellow lights under the dial, and vent
// slats on its sides. The needle (`gaugeNeedle`, turned about its hub) shows the fill: empty to the
// left end of the scale, full to its right.
const SIZE = { width: 0.56, height: 0.42, depth: 0.24, feet: 0.065 } as const
const BODY = SIZE.height - SIZE.feet
const FRONT = SIZE.depth / 2
const middle = SIZE.feet + BODY / 2

const DIAL = { width: SIZE.width - 0.1, height: 0.19, y: middle + 0.055 } as const
/** The needle's hub, low in the dial's middle, and the scale's radius round it. */
const HUB = { y: DIAL.y - DIAL.height / 2 + 0.035, radius: 0.15 } as const
/** The scale's sweep either side of straight up. */
export const GAUGE_SWEEP = 1.05
/** Where the needle points for a fill from 0 to 1: from the scale's left end to its right. */
export const needleTurn = (fill: number) => GAUGE_SWEEP - Math.min(1, Math.max(0, fill)) * GAUGE_SWEEP * 2
const SWEEP = GAUGE_SWEEP
/** Where the needle points with no fill given, as on the sheet: about 70 of 100. */
const SHEET_FILL = 0.71

// Every part made once, for every copy
const feet = merged(
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, z]) => rod(0.024, SIZE.feet, 6).translate(x * (SIZE.width / 2 - 0.07), SIZE.feet / 2, z * (FRONT - 0.06))),
)
const body = roundBox(SIZE.width, BODY, SIZE.depth - 0.03, 0.1, 0.025).translate(0, middle, -0.015)
const bezel = roundBox(SIZE.width, BODY, 0.04, 0.1, 0.015).translate(0, middle, FRONT - 0.03)
const dial = roundBox(DIAL.width, DIAL.height, 0.02, 0.05, 0).translate(0, DIAL.y, FRONT - 0.005)
/** Five ticks on an arc, the long ones at its ends and middle. */
const ticks = merged(
  Array.from({ length: 5 }, (_, index) => {
    const angle = SWEEP - (index / 4) * SWEEP * 2
    const long = index % 2 === 0
    return new BoxGeometry(0.008, long ? 0.03 : 0.018, 0.006)
      .translate(0, HUB.radius - (long ? 0.015 : 0.009), 0)
      .rotateZ(angle)
      .translate(0, HUB.y, FRONT + 0.008)
  }),
)
const needle = new BoxGeometry(0.012, HUB.radius - 0.005, 0.008).translate(0, (HUB.radius - 0.005) / 2, 0)
const hub = rodZ(0.016, 0.02, 8)
const knobs = merged([-0.17, -0.1, -0.03].map((x) => rodZ(0.026, 0.035, 8).translate(x, middle - 0.115, FRONT + 0.01)))
const lights = merged([0.09, 0.15].map((x) => rodZ(0.014, 0.012, 6).translate(x, middle - 0.115, FRONT - 0.004)))
const vents = merged(
  [-1, 1].flatMap((side) =>
    Array.from({ length: 2 }, (_, index) => slat(0.01, 0.014, 0.1).translate(side * (SIZE.width / 2 + 0.001), middle - 0.03 + index * 0.035, -0.03)),
  ),
)

/** The gauge; `fill` (0 to 1) turns its needle, and `needleData` marks the needle's group (to keep it out of a merge). */
export function OfficeGauge({ fill = SHEET_FILL, needleData, ...props }: GroupProps & { fill?: number; needleData?: Record<string, unknown> }) {
  return (
    <group {...props}>
      <mesh geometry={feet} material={toy('steel')} castShadow />
      <mesh geometry={body} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={bezel} material={toy('orange')} castShadow />
      <mesh geometry={dial} material={toy('cream')} />
      <mesh geometry={ticks} material={toy('charcoal')} />
      <group name="needle" userData={needleData} position={[0, HUB.y, FRONT + 0.012]} rotation-z={needleTurn(fill)}>
        <mesh name="gaugeNeedle" geometry={needle} material={toy('orange')} />
      </group>
      <mesh geometry={hub} material={toy('charcoal')} position={[0, HUB.y, FRONT + 0.012]} />
      <mesh geometry={knobs} material={toy('cream')} castShadow />
      <mesh name="lights" geometry={lights} material={glow('yellow', 0.9)} />
      <mesh geometry={vents} material={toy('creamShade')} />
    </group>
  )
}
