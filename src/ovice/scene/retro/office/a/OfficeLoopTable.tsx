import type { GroupProps } from '@react-three/fiber'
import { blockLow, ringShape } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { join, post } from './parts'

// OF-LTB-01 · loop table: a fat cream ring for a top, a hole through its middle
// lined in orange, on four steel posts. A little longer across than deep, as
// the coffee table it stands in for.
const TOP = { outer: 0.5, inner: 0.24, height: 0.37, thick: 0.13, squash: 0.78 } as const
const LINING = 0.022
const LEG = { radius: 0.055, at: 0.37 } as const

/** The cream ring, its edges well rounded. */
const ring = blockLow(ringShape(TOP.outer, TOP.inner, 20), TOP.height - TOP.thick, TOP.thick, 0.05).scale(1, 1, TOP.squash)
/** The orange lining of the hole, a little under the top so that it shows as a line round it. */
const lining = blockLow(ringShape(TOP.inner + 0.02, TOP.inner - LINING, 20), TOP.height - TOP.thick + 0.01, TOP.thick - 0.025, 0.006).scale(1, 1, TOP.squash)
/** The four steel posts under the ring, on its diagonals. */
const legs = join(
  ...[-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) =>
      post(LEG.radius, TOP.height - TOP.thick + 0.02, sx * LEG.at * Math.SQRT1_2, sz * LEG.at * Math.SQRT1_2 * TOP.squash, 0, 12),
    ),
  ),
)

export function OfficeLoopTable(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={ring} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={lining} material={toy('orange')} />
      <mesh geometry={legs} material={toy('steel')} castShadow />
    </group>
  )
}
