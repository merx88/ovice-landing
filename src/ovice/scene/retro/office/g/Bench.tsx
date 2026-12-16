import type { GroupProps } from '@react-three/fiber'
import { extrudeLow } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { merged, pad } from '../d/parts'
import { frameRect } from '../f/parts'

// 벤치 (docs/reference/2026-12-06/14): a garden bench for two, a plump blue-grey cushion with rounded ends on
// a cream rim, an orange cap on each end where the cushion meets the rim, standing on two dark grey legs,
// each a loop of thick bar with rounded corners seen from the side. Its seat is as high as the stool's
// (0.41 m), and its length and depth the sheet's proportions of that: 1.0 m long, 0.4 m deep.
const SIZE = { width: 1.0, depth: 0.4, seat: 0.41 } as const
/** The cushion over the rim, the rim, the end caps. */
const CUSHION = { from: 0.285, width: 0.985, depth: 0.38 } as const
const RIM = { from: 0.215, round: 0.13 } as const
const CAP = { width: 0.04, depth: 0.13, from: 0.255, height: 0.085 } as const
/** Each leg: a loop as deep as the bench nearly, `bar` thick, `wide` across (x), its top hidden in the rim. */
const LEG = { x: 0.36, depth: 0.34, top: 0.27, bar: 0.045, wide: 0.08, round: 0.065 } as const

const cushion = pad(CUSHION.width, CUSHION.depth, SIZE.seat - CUSHION.from, 0.13, 0.06, 0, 0, CUSHION.from, 5)
const rim = pad(SIZE.width, SIZE.depth, CUSHION.from + 0.01 - RIM.from, RIM.round, 0.03, 0, 0, RIM.from, 5)
const caps = merged([-1, 1].map((sx) => pad(CAP.width, CAP.depth, CAP.height, 0.02, 0.016, sx * (SIZE.width / 2 + CAP.width / 2 - 0.012), 0, CAP.from)))
const loop = extrudeLow(frameRect(LEG.depth, LEG.top, LEG.round, LEG.bar, 3), LEG.wide, 0.015).rotateY(-Math.PI / 2)
const legs = merged([-1, 1].map((sx) => loop.clone().translate(sx * LEG.x, LEG.top / 2, 0)))

export function Bench(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cushion} material={toy('companyBlue')} castShadow receiveShadow />
      <mesh geometry={rim} material={toy('putty')} castShadow receiveShadow />
      <mesh geometry={caps} material={toy('orange')} castShadow />
      <mesh geometry={legs} material={toy('companyCharcoal')} castShadow />
    </group>
  )
}
