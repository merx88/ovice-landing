import type { GroupProps } from '@react-three/fiber'
import { extrudeLow } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { join, pad, placed, rod, roundRect } from './parts'

// Office chair: a cream seat cushion in a thick orange shell, a rounded cream back cushion framed in
// orange and leaning a little back, two cream armrest pads on orange trim held on dark grey posts,
// on a dark grey column with an orange collar and a five-legged dark grey base rolling on orange
// casters. Its seat is as high (0.41 m) and as deep as the office chair's it replaces, as drawn.
const SEAT = { top: 0.41, width: 0.48, depth: 0.43, z: 0.018, shell: 0.075, cushion: 0.05 } as const
const BACK = { width: 0.47, height: 0.39, y: 0.635, z: -0.25, depth: 0.08, tilt: -0.12 } as const
const ARM = { x: 0.26, y: 0.49, z: 0.0, width: 0.09, depth: 0.22 } as const
const BASE = { reach: 0.245, legY: 0.085, collar: 0.15, caster: 0.038 } as const
const shellBase = SEAT.top - SEAT.cushion - SEAT.shell + 0.015

/** The five legs, one to the front and the others at 72° steps round from it. */
const LEGS = [0, 1, 2, 3, 4].map((index) => (index * 2 * Math.PI) / 5)

// Every part made once, for every copy
const orange = join([
  // The seat's shell under its cushion
  pad(SEAT.width, SEAT.depth, SEAT.shell, 0.12, 0.03, shellBase).translate(0, 0, SEAT.z),
  // The back's frame round its cushion
  placed(extrudeLow(roundRect(BACK.width, BACK.height, 0.11, 3), BACK.depth, 0.025), [0, BACK.y, BACK.z], [BACK.tilt, 0, 0]),
  // The armrests' trim under their pads
  ...[-1, 1].map((side) => pad(ARM.width, ARM.depth, 0.025, 0.035, 0.008, ARM.y, 2).translate(side * ARM.x, 0, ARM.z)),
  // The collar round the column's foot
  rod(0.07, 0.08, 10).translate(0, BASE.collar - 0.02, 0),
  // A caster at each leg's end, on its side
  ...LEGS.map((yaw) => placed(rod(BASE.caster, 0.045, 10), [Math.sin(yaw) * BASE.reach, BASE.caster, Math.cos(yaw) * BASE.reach], [0, yaw, Math.PI / 2])),
])

const cream = join([
  // The seat's cushion, sunk a little into its shell
  pad(SEAT.width - 0.05, SEAT.depth - 0.05, SEAT.cushion, 0.1, 0.022, SEAT.top - SEAT.cushion).translate(0, 0, SEAT.z),
  // The back's cushion, proud of its frame at the front
  placed(extrudeLow(roundRect(BACK.width - 0.07, BACK.height - 0.07, 0.08, 3), 0.04, 0.016), [0, BACK.y, BACK.z + 0.025], [BACK.tilt, 0, 0]),
  // The armrests' pads
  ...[-1, 1].map((side) => pad(ARM.width, ARM.depth, 0.035, 0.035, 0.012, ARM.y + 0.022, 2).translate(side * ARM.x, 0, ARM.z)),
])

const grey = join([
  // Each armrest's post, up from a stub out of the seat's side
  ...[-1, 1].flatMap((side) => [
    rod(0.026, ARM.y - 0.3, 6).translate(side * ARM.x, 0.3 + (ARM.y - 0.3) / 2, ARM.z - 0.02),
    placed(rod(0.026, 0.05, 6), [side * (ARM.x - 0.02), 0.31, ARM.z - 0.02], [0, 0, Math.PI / 2]),
  ]),
  // The bent strut from under the seat up to the back
  placed(rod(0.028, 0.18, 6), [0, 0.39, -0.22], [-0.35, 0, 0]),
  // The column
  rod(0.035, shellBase - BASE.collar + 0.02, 8).translate(0, (shellBase + BASE.collar) / 2, 0),
  // The legs, sloping down from the hub to their casters, each with a fork over its caster
  ...LEGS.flatMap((yaw) => [
    placed(rod(0.03, BASE.reach, 6), [Math.sin(yaw) * (BASE.reach / 2), BASE.legY, Math.cos(yaw) * (BASE.reach / 2)], [Math.PI / 2 + 0.12, yaw, 0], 'YXZ'),
    rod(0.014, 0.04, 6).translate(Math.sin(yaw) * BASE.reach, BASE.caster + 0.035, Math.cos(yaw) * BASE.reach),
  ]),
])

export function OfficeChair(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={orange} material={toy('orange')} castShadow receiveShadow />
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={grey} material={toy('graphite')} castShadow />
    </group>
  )
}
