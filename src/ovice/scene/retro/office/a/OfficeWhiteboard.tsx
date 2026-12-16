import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry } from 'three'
import { boxes, doorFrame, extrudeLow, roundTop } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { join } from './parts'

// OF-WBD-01 · whiteboard: a thick cream frame standing on the floor, round
// over the top and open at its foot, lined in orange round its opening, with a
// white board filling it; three rows of small steel trays with orange fronts
// stand out of its lower right, and two orange discs mark each of its sides.
const FRAME = { width: 1.9, height: 1.1, round: 0.5, wall: 0.11, depth: 0.2 } as const
const LINING = 0.03
const BOARD = { foot: 0.12, back: -0.04 } as const
const TRAY = { width: 0.13, height: 0.065, depth: 0.15, gap: 0.012, rows: [0.1, 0.2, 0.3], left: 0.36 } as const

const innerWidth = FRAME.width - FRAME.wall * 2
const innerHeight = FRAME.height - FRAME.wall
const innerRound = FRAME.round - FRAME.wall

/** The cream frame. */
const frame = extrudeLow(doorFrame(FRAME.width, FRAME.height, FRAME.round, FRAME.wall, 4), FRAME.depth, 0.035)
/** Orange: the lining of the opening, and the discs on the sides. */
const orange = join(
  extrudeLow(doorFrame(innerWidth + 0.01, innerHeight + 0.005, innerRound + 0.005, LINING, 4), FRAME.depth - 0.03, 0.006),
  ...[-1, 1].flatMap((side) =>
    [0.42, 0.26].map((y) => new CylinderGeometry(0.06, 0.06, 0.02, 12).rotateZ(Math.PI / 2).translate(side * (FRAME.width / 2 + 0.004), y, 0.01)),
  ),
  ...TRAY.rows.flatMap((y) =>
    [0, 1, 2].map((column) => {
      const x = TRAY.left + column * (TRAY.width + TRAY.gap)
      return boxes([[TRAY.width - 0.02, 0.025, 0.012, x, y + 0.005, BOARD.back + TRAY.depth + 0.036]])
    }),
  ),
)
/** The white board in the opening, its top round as the lining's. */
const board = extrudeLow(
  roundTop(innerWidth - LINING * 2 + 0.02, innerHeight - LINING - BOARD.foot + 0.01, innerRound - LINING, 4),
  0.02,
  0,
).translate(0, BOARD.foot, BOARD.back)
/** Steel: the trays, stood out from the board. */
const trays = boxes(
  TRAY.rows.flatMap((y) =>
    [0, 1, 2].map((column) => {
      const x = TRAY.left + column * (TRAY.width + TRAY.gap)
      return [TRAY.width, TRAY.height, TRAY.depth, x, y, BOARD.back + TRAY.depth / 2 + 0.03] as const
    }),
  ),
)

export function OfficeWhiteboard(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={frame} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} />
      <mesh geometry={board} material={toy('whiteboard')} />
      <mesh geometry={trays} material={toy('steel')} castShadow />
    </group>
  )
}
