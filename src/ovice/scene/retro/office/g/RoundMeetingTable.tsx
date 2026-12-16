import type { GroupProps } from '@react-three/fiber'
import { blockLow, disc } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { join } from '../f/parts'

// 둥근 회의 탁자 (docs/reference/2026-12-06/04): a thick round peach top with a softly rounded edge on
// one fat dark grey column, an orange collar round the column's foot, on a broad flat dark grey disc
// of a foot. Its top is as high (0.58 m) as the office table's; 1.1 m across, as drawn for four round it.
const TOP = { height: 0.58, radius: 0.55, thick: 0.07 } as const
const COLUMN = { radius: 0.09 } as const
const COLLAR = { radius: 0.115, height: 0.065 } as const
const FOOT = { radius: 0.34, height: 0.075 } as const
/** A 1.1 m disc: cut in 32, as fewer reads as a polygon at this size. */
const SIDES = 32

// Every part made once, for every copy
const top = blockLow(disc(TOP.radius, SIDES), TOP.height - TOP.thick, TOP.thick, 0.03)
const grey = join([
  roundedCylinder(FOOT.radius, FOOT.radius, FOOT.height, 0.03, 24),
  roundedCylinder(COLUMN.radius, COLUMN.radius, TOP.height - TOP.thick - FOOT.height + 0.01, 0.004, 12).translate(0, FOOT.height - 0.005, 0),
])
const collar = roundedCylinder(COLLAR.radius, COLLAR.radius, COLLAR.height, 0.012, 14).translate(0, FOOT.height - 0.004, 0)

export function RoundMeetingTable(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={top} material={toy('peach')} castShadow receiveShadow />
      <mesh geometry={grey} material={toy('companyCharcoal')} castShadow receiveShadow />
      <mesh geometry={collar} material={toy('orange')} castShadow />
    </group>
  )
}
