import type { GroupProps } from '@react-three/fiber'
import { toy } from '../../materials'
import { join, post, slab } from './parts'

// OF-TBL-01 · table: a long cream top with softly rounded corners on four fat
// steel posts set in from its ends.
const TABLE = { width: 1.8, depth: 0.6, height: 0.58, thick: 0.1, corner: 0.2 } as const
const LEG = { radius: 0.065, x: 0.6, z: 0.13 } as const

/** The cream top. */
const top = slab(TABLE.width, TABLE.depth, TABLE.corner, TABLE.height - TABLE.thick, TABLE.thick, 0.04)
/** The four steel posts. */
const legs = join(...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => post(LEG.radius, TABLE.height - TABLE.thick, sx * LEG.x, sz * LEG.z, 0, 12))))

export function OfficeTable(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={top} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={legs} material={toy('steel')} castShadow />
    </group>
  )
}
