import type { GroupProps } from '@react-three/fiber'
import { disc, extrudeLow } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { roundedOutline } from '../c/parts'
import { join, pad, rod } from '../f/parts'
import { strut } from './strut'

// 제도판 (docs/reference/2026-12-06/10): a broad cream board tilted up toward the back, an orange
// rounded lip along its low front edge to stop a pencil; under each side a blue rounded wedge with a
// dark knob on its outer face, an axle across between them and two dark links up to the board's
// underside; each wedge on a pair of dark tubes standing on a T of a foot along the floor, round caps on
// its ends, a dark bar across between the stands. Its front edge is at 0.6 m, a little above the office
// table's top (0.58 m), to draw on from a chair; the board is drawn a little smaller against the stand
// than on the sheet.
const BOARD = { width: 1.2, length: 1.0, thick: 0.055, tilt: 33 * (Math.PI / 180), lipZ: 0.46, lipY: 0.6 } as const
const WEDGE = { x: 0.585, thick: 0.07, front: 0.33, back: -0.14, foot: 0.58 } as const
const STAND = { x: 0.54, z: -0.03, radius: 0.022, pair: 0.028, foot: 0.36, footY: 0.035, bar: 0.25 } as const
const KNOB = { z: -0.03, y: 0.76, radius: 0.05 } as const

const [sin, cos] = [Math.sin(BOARD.tilt), Math.cos(BOARD.tilt)]
/** The board's middle, half its length up and back from its front edge. */
const centre = { y: BOARD.lipY + (BOARD.length / 2) * sin, z: BOARD.lipZ - (BOARD.length / 2) * cos }
/** Where a point of the board lies, `up` off its middle plane and `along` from its middle toward the front: [y, z]. */
const onBoard = (up: number, along: number): [number, number] => [centre.y + up * cos - along * sin, centre.z + up * sin + along * cos]
/** How high the board's underside is over the point `z` of the floor. */
const undersideAt = (z: number) => onBoard(-BOARD.thick / 2, (z - centre.z + (BOARD.thick / 2) * sin) / cos)[0]

/** A wedge seen from the side (z to the front, y up): flat on its stand, its long edge just under the board. */
const wedgeSide = roundedOutline([
  [WEDGE.front, WEDGE.foot, 0.05],
  [WEDGE.back, WEDGE.foot, 0.04],
  [WEDGE.back, undersideAt(WEDGE.back) - 0.008, 0.05],
])

// Every part made once, for every copy
const board = pad(BOARD.width, BOARD.length, BOARD.thick, 0.04, 0.015, -BOARD.thick / 2).rotateX(BOARD.tilt).translate(0, centre.y, centre.z)
const [lipY, lipZ] = onBoard(0.008, BOARD.length / 2)
const lip = rod(0.032, BOARD.width + 0.02, 10).rotateZ(Math.PI / 2).translate(0, lipY, lipZ)

const blue = join([-1, 1].map((side) => extrudeLow(wedgeSide, WEDGE.thick, 0.025).rotateY(-Math.PI / 2).translate(side * WEDGE.x, 0, 0)))

/** A round cap on an end of a foot, its axis along z. */
const cap = (x: number, z: number) =>
  roundedCylinder(0.04, 0.04, 0.08, 0.015, 10).translate(0, -0.04, 0).rotateX(Math.PI / 2).translate(x, STAND.footY + 0.005, z)
const [linkY, linkZ] = [undersideAt(-0.1) + 0.005, -0.1]

const dark = join([
  // The knobs on the wedges' outer faces, and the axle between them
  ...[-1, 1].map((side) => extrudeLow(disc(KNOB.radius, 12), 0.04, 0.012).rotateY(Math.PI / 2).translate(
    side * (WEDGE.x + WEDGE.thick / 2 + 0.015),
    KNOB.y,
    KNOB.z,
  )),
  rod(0.018, WEDGE.x * 2, 8).rotateZ(Math.PI / 2).translate(0, KNOB.y, KNOB.z),
  ...[-1, 1].flatMap((side) => [
    // The links from the axle up to the board's underside
    strut([side * 0.35, KNOB.y, KNOB.z], [side * 0.35, linkY, linkZ], 0.03, 4),
    // The pair of tubes up from the foot to the wedge
    ...[-1, 1].map((pair) => rod(STAND.radius, WEDGE.foot + 0.02 - STAND.footY, 8).translate(
      side * STAND.x,
      (WEDGE.foot + 0.02 + STAND.footY) / 2,
      STAND.z + pair * STAND.pair,
    )),
    // The foot along the floor, capped at both ends
    rod(0.026, STAND.foot * 2, 8).rotateX(Math.PI / 2).translate(side * STAND.x, STAND.footY, STAND.z),
    cap(side * STAND.x, STAND.z + STAND.foot),
    cap(side * STAND.x, STAND.z - STAND.foot),
  ]),
  // The bar across between the stands
  rod(0.02, STAND.x * 2, 8).rotateZ(Math.PI / 2).translate(0, STAND.bar, STAND.z),
])

export function DraftingTable(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={board} material={toy('companyCream')} castShadow receiveShadow />
      <mesh geometry={lip} material={toy('orange')} castShadow />
      <mesh geometry={blue} material={toy('slateGlass')} castShadow receiveShadow />
      <mesh geometry={dark} material={toy('companyCharcoal')} castShadow />
    </group>
  )
}
