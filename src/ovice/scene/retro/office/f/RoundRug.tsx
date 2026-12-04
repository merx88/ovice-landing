import type { GroupProps } from '@react-three/fiber'
import { blockLow, disc, ringShape } from '../../../city/buildings/low'
import { toy } from '../../materials'

// Round rug: a thick soft cream disc with a rounded edge and a broad orange ring laid into its top,
// a little in from the edge. As big as the round rug it replaces at its default radius (1 m); that
// one also takes a `radius`, which this does not.
const RUG = { radius: 1.0, height: 0.06 } as const
const RING = { outer: 0.9, inner: 0.76, height: 0.008 } as const
/** A 2 m disc: cut in 24, as 16 reads as a polygon at this size. */
const SIDES = 24

// Every part made once, for every copy
const body = blockLow(disc(RUG.radius, SIDES), 0, RUG.height, 0.025)
const ring = blockLow(ringShape(RING.outer, RING.inner, SIDES), RUG.height - 0.002, RING.height, 0)

export function RoundRug(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={body} material={toy('cream')} receiveShadow />
      <mesh geometry={ring} material={toy('orange')} receiveShadow />
    </group>
  )
}
