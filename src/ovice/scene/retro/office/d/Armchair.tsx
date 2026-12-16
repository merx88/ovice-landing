import type { GroupProps } from '@react-three/fiber'
import { doorFrame, extrudeLow } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { merged, pad } from './parts'

// OF-ACH-01 · armchair: two fat cream arms like soft pillars on the floor,
// an orange seat cushion slung between them, and behind it a thick orange
// tube bent into an arch for a back, open in the middle, its feet tucked in
// behind the arms. Its seat is as high (0.38 m) and as deep (0.68 m) as the
// lounge chair's it is to replace, and its outline is that chair's.
const SIZE = { width: 0.97, height: 0.88, depth: 0.92 } as const
const ARM = { width: 0.22, top: 0.56, round: 0.1, bevel: 0.1 } as const
const SEAT = { top: 0.38, from: 0.2, depth: 0.68 } as const
const ARCH = { width: 0.72, foot: 0.12, tube: 0.13, deep: 0.15 } as const

const armX = SIZE.width / 2 - ARM.width / 2
const seatWidth = SIZE.width - ARM.width * 2 + 0.04
const seatZ = SIZE.depth / 2 - 0.01 - SEAT.depth / 2

/** The arch: a tube bent over a half circle, its feet down behind the arms. */
const arch = extrudeLow(
  doorFrame(ARCH.width, SIZE.height - ARCH.foot, ARCH.width / 2 - 0.01, ARCH.tube, 4),
  ARCH.deep,
  0.06,
).translate(0, ARCH.foot, -SIZE.depth / 2 + ARCH.deep / 2 + 0.01)

const cream = merged([-1, 1].map((side) => pad(ARM.width, SIZE.depth, ARM.top, ARM.round, ARM.bevel, side * armX, 0)))
const orange = merged([
  // The seat cushion between the arms
  pad(seatWidth, SEAT.depth, SEAT.top - SEAT.from, 0.08, 0.06, 0, seatZ, SEAT.from),
  arch,
])

export function Armchair(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow receiveShadow />
    </group>
  )
}
