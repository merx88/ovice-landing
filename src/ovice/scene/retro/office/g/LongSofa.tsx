import type { GroupProps } from '@react-three/fiber'
import { extrudeLow, roundTop } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { merged, pad, placed } from '../d/parts'

// 긴 소파 (docs/reference/2026-12-06/12): a long sofa of three seats for a nap, its blue-grey shell a low tub
// with a fat rounded arm at each end and a back as high as the arms, three plump peach seat cushions and
// three peach back cushions leaning back over the shell, an orange trim round the shell's foot and four
// short dark round legs. Its seats are as high (0.495 m) and as deep from the back cushions (0.66 m) as
// the sectional's; its length is the sheet's proportion of that, so that between its arms there is 1.94 m
// to lie down on.
const SIZE = { width: 2.42, depth: 0.97, top: 0.86 } as const
const REAR = -SIZE.depth / 2
const FRONT = SIZE.depth / 2
const LEGS = { height: 0.13, radius: 0.055, frontX: 0.99, backX: 0.92, z: 0.3 } as const
const TRIM = { base: LEGS.height, height: 0.05 } as const
/** The shell: the tub's foot and top, the arms' width and top, the back's thickness and top. */
const SHELL = { base: TRIM.base + TRIM.height, tub: 0.3, arm: 0.24, armTop: 0.72, back: 0.17, backTop: 0.7 } as const
const ARM_ROUND = 0.26
const SEAT = { top: 0.495, from: 0.275, back: -0.2 } as const
const BACK_CUSHION = { from: 0.42, thick: 0.2, lean: 8 * (Math.PI / 180) } as const

const inner = SIZE.width - SHELL.arm * 2
const seatWidth = inner / 3
/** The three seats' middles across. */
const SEATS = [-1, 0, 1].map((seat) => seat * seatWidth)
const backZ = REAR + SHELL.back + BACK_CUSHION.thick / 2 - 0.03

/** An arm, drawn on the side: its top corners rounded broadly, the front one most, as the sheet's side view draws it. */
const arm = extrudeLow(roundTop(SIZE.depth, SHELL.armTop - SHELL.base, ARM_ROUND, 4), SHELL.arm, 0.1).rotateY(-Math.PI / 2)

const blue = merged([
  // The low tub under the seats
  pad(SIZE.width, SIZE.depth, SHELL.tub - SHELL.base, 0.24, 0.05, 0, 0, SHELL.base),
  // The fat arms at the ends
  ...[-1, 1].map((sx) => arm.clone().translate(sx * (SIZE.width / 2 - SHELL.arm / 2), SHELL.base, 0)),
  // The back between the arms, its ends in them
  pad(inner + 0.16, SHELL.back, SHELL.backTop - SHELL.base, 0.06, 0.07, 0, REAR + SHELL.back / 2, SHELL.base),
])

const peach = merged([
  // The seat cushions, from under the back cushions to just past the tub's front
  ...SEATS.map((x) => pad(seatWidth - 0.014, FRONT + 0.015 - SEAT.back, SEAT.top - SEAT.from, 0.09, 0.08, x, (FRONT + 0.015 + SEAT.back) / 2, SEAT.from)),
  // The back cushions, leaning back over the shell's back
  ...SEATS.map((x) =>
    placed(
      pad(seatWidth - 0.014, BACK_CUSHION.thick, SIZE.top - BACK_CUSHION.from, 0.08, 0.09),
      { at: [x, BACK_CUSHION.from, backZ], turn: [-BACK_CUSHION.lean, 0, 0] },
    ),
  ),
])

/** The orange trim round the shell's foot. */
const trim = pad(SIZE.width - 0.02, SIZE.depth - 0.02, TRIM.height, 0.24, 0.02, 0, 0, TRIM.base)

const leg = roundedCylinder(LEGS.radius - 0.004, LEGS.radius, LEGS.height + 0.01, 0.015, 12)
const legs = merged([
  ...[-1, 1].map((sx) => leg.clone().translate(sx * LEGS.frontX, 0, LEGS.z)),
  ...[-1, 1].map((sx) => leg.clone().translate(sx * LEGS.backX, 0, -LEGS.z)),
])

export function LongSofa(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={blue} material={toy('companyBlue')} castShadow receiveShadow />
      <mesh geometry={peach} material={toy('peach')} castShadow receiveShadow />
      <mesh geometry={trim} material={toy('orange')} castShadow />
      <mesh geometry={legs} material={toy('companyCharcoal')} castShadow />
    </group>
  )
}
