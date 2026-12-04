import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import { roundedFrameShape, roundedRectShape } from '../../../geometry'
import { extrudeLow } from '../../../city/buildings/low'
import { glow, toy } from '../../materials'
import { merged, rod, roundBox, slat } from './parts'

// OF-SVR-01 · server rack: a tall cream cabinet with soft rounded corners on four short steel feet, a
// fat orange door frame round a dark window, six grey server units behind it, each with a row of
// orange or blue lights, a steel handle on the door's right edge, vent slats low on its sides and an
// orange slot on its top. The window is opaque: the units sit just behind it.
const SIZE = { width: 0.86, height: 1.56, depth: 0.72, feet: 0.08 } as const
const BODY = SIZE.height - SIZE.feet
const FRONT = SIZE.depth / 2
const middle = SIZE.feet + BODY / 2

const DOOR = { width: SIZE.width - 0.07, height: BODY - 0.07, wall: 0.07 } as const
const UNIT = { width: DOOR.width - 0.2, height: 0.13, gap: 0.045, count: 6 } as const
const unitY = (index: number) => middle + ((UNIT.count - 1) / 2 - index) * (UNIT.height + UNIT.gap)

// Every part made once, for every copy
const feet = merged(
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, z]) => rod(0.035, SIZE.feet, 10).translate(x * (SIZE.width / 2 - 0.1), SIZE.feet / 2, z * (FRONT - 0.1))),
)
const body = roundBox(SIZE.width, BODY, SIZE.depth, 0.13, 0.04).translate(0, middle, 0)
const doorFrame = extrudeLow(roundedFrameShape(DOOR.width, DOOR.height, 0.11, DOOR.wall), 0.04, 0.015).translate(0, middle, FRONT + 0.01)
const pane = extrudeLow(roundedRectShape(DOOR.width - DOOR.wall, DOOR.height - DOOR.wall, 0.05), 0.02, 0).translate(0, middle, FRONT)
const units = merged(Array.from({ length: UNIT.count }, (_, index) => new BoxGeometry(UNIT.width, UNIT.height, 0.03).translate(0, unitY(index), FRONT + 0.015)))
/** A unit's row of lights at its right end; the even units' are orange, the odd ones' blue. */
const lights = (odd: number) =>
  merged(
    Array.from({ length: UNIT.count / 2 }, (_, pair) => {
      const index = pair * 2 + odd
      return new BoxGeometry(0.16, 0.025, 0.012).translate(UNIT.width / 2 - 0.13, unitY(index) + 0.02, FRONT + 0.033)
    }),
  )
const orangeLights = lights(0)
const blueLights = lights(1)
/** The handle on the door's right edge and the two hinges on its left. */
const hardware = merged([
  new BoxGeometry(0.035, 0.22, 0.04).translate(DOOR.width / 2 - 0.01, middle, FRONT + 0.04),
  new BoxGeometry(0.02, 0.1, 0.03).translate(-SIZE.width / 2 + 0.005, middle + 0.4, FRONT - 0.04),
  new BoxGeometry(0.02, 0.1, 0.03).translate(-SIZE.width / 2 + 0.005, middle - 0.4, FRONT - 0.04),
])
/** Six slats low at the back of either side. */
const vents = merged(
  [-1, 1].flatMap((side) =>
    Array.from({ length: 6 }, (_, index) => slat(0.012, 0.022, 0.22).translate(side * (SIZE.width / 2 + 0.002), SIZE.feet + 0.14 + index * 0.045, -0.12)),
  ),
)
const slot = roundBox(0.36, 0.06, 0.03, 0.03, 0.01).rotateX(-Math.PI / 2).translate(0, SIZE.height + 0.005, 0.06)

export function OfficeServerRack(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={feet} material={toy('steel')} castShadow />
      <mesh geometry={body} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={doorFrame} material={toy('orange')} castShadow />
      <mesh geometry={pane} material={toy('charcoal')} />
      <mesh geometry={units} material={toy('gunmetal')} />
      <mesh name="lightsOrange" geometry={orangeLights} material={glow('noteOrange', 0.9)} />
      <mesh name="lightsBlue" geometry={blueLights} material={glow('sky', 0.9)} />
      <mesh geometry={hardware} material={toy('steel')} />
      <mesh geometry={vents} material={toy('creamShade')} />
      <mesh geometry={slot} material={toy('orange')} />
    </group>
  )
}
