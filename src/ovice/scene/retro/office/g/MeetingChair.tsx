import type { GroupProps } from '@react-three/fiber'
import { extrudeLow } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { join, pad, placed, roundRect } from '../f/parts'
import { strut } from './strut'

// 회의 의자 (docs/reference/2026-12-06/05): a soft blue seat cushion in a thick cream shell, a rounded
// cream back leaning a little back with a blue cushion set into its front, held on two dark grey posts
// that run down its back and under the seat to a bar across; four dark grey legs splayed out to
// orange caps. Its seat is as high (0.41 m) and sits where the office chair's does (centred 0.02 m
// in front of the origin), so that whoever sits in either sits the same.
const SEAT = { top: 0.41, width: 0.5, depth: 0.44, z: 0.02, shell: 0.065, cushion: 0.075 } as const
const BACK = { width: 0.46, height: 0.29, y: 0.6, z: -0.255, depth: 0.06, tilt: -0.27 } as const
const LEG = { radius: 0.02, foot: 0.045 } as const
const POST = { x: 0.13, radius: 0.019 } as const

const shellBase = SEAT.top - SEAT.cushion - SEAT.shell + 0.005
const frontZ = SEAT.z + 0.135
const rearZ = SEAT.z - 0.175
/** Where the back's rear face is, at a height `up` above its middle: on its tilt. */
const backRear = (up: number): [number, number] => [BACK.y + up * Math.cos(BACK.tilt), BACK.z - BACK.depth / 2 + up * Math.sin(BACK.tilt)]
const [postTopY, postTopZ] = backRear(0.06)
const [postBendY, postBendZ] = backRear(-BACK.height / 2 - 0.05)

/** The legs: from under the seat's corners out to the floor, a little wider at their feet. */
const LEGS = [-1, 1].flatMap((side) => [
  { top: [side * 0.18, shellBase + 0.01, frontZ], foot: [side * 0.225, LEG.foot, SEAT.z + 0.2] },
  { top: [side * 0.18, shellBase + 0.01, rearZ + 0.02], foot: [side * 0.225, LEG.foot, SEAT.z - 0.24] },
] as const)

// Every part made once, for every copy
const cream = join([
  // The seat's shell under its cushion
  pad(SEAT.width, SEAT.depth, SEAT.shell, 0.13, 0.03, shellBase).translate(0, 0, SEAT.z),
  // The back's shell, its cushion set into the front
  placed(extrudeLow(roundRect(BACK.width, BACK.height, 0.13, 3), BACK.depth, 0.025), [0, BACK.y, BACK.z], [BACK.tilt, 0, 0]),
])

const blue = join([
  // The seat's cushion, domed a little over its shell
  pad(SEAT.width - 0.03, SEAT.depth - 0.035, SEAT.cushion + 0.005, 0.12, 0.035, SEAT.top - SEAT.cushion - 0.005).translate(0, 0, SEAT.z + 0.005),
  // The back's cushion, proud of its shell at the front
  placed(extrudeLow(roundRect(BACK.width - 0.06, BACK.height - 0.06, 0.1, 3), 0.03, 0.012), [0, BACK.y - 0.002, BACK.z + 0.024], [BACK.tilt, 0, 0]),
])

const grey = join([
  ...LEGS.map(({ top, foot }) => strut(top, foot, LEG.radius, 8)),
  // The two posts, down the back's rear and bent in under the seat
  ...[-1, 1].flatMap((side) => [
    strut([side * POST.x, postTopY, postTopZ], [side * POST.x, postBendY, postBendZ], POST.radius, 8),
    strut([side * POST.x, postBendY, postBendZ], [side * POST.x, shellBase - 0.005, rearZ], POST.radius, 8),
  ]),
  // The bar across under the seat's back, between the posts
  strut([-POST.x - 0.04, shellBase - 0.005, rearZ], [POST.x + 0.04, shellBase - 0.005, rearZ], POST.radius, 8),
])

/** A cap on each leg's foot. */
const orange = join(
  LEGS.map(({ top, foot }) =>
    roundedCylinder(0.026, 0.026, LEG.foot + 0.008, 0.01, 8).translate(foot[0] + (foot[0] - top[0]) * 0.03, 0, foot[2]),
  ),
)

export function MeetingChair(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('companyCream')} castShadow receiveShadow />
      <mesh geometry={blue} material={toy('slateGlass')} castShadow receiveShadow />
      <mesh geometry={grey} material={toy('companyCharcoal')} castShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
    </group>
  )
}
