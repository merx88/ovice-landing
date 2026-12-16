import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import { extrudeLow } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { ball, merged, roundBox, rodZ, sectorShape } from './parts'

// Chart wall (data room): a standing board in a fat rounded orange frame on two short dark posts in cream
// feet, an orange tab on its top with a little bar chart. Its peach face carries four charts: a slate
// panel of four bars (cream and orange in turn), a slate and orange ring chart, a cream list of three
// orange dots and dark lines, and a slate panel with an orange line through cream dots.
const BOARD = { width: 1.8, height: 1.2, bottom: 0.2, depth: 0.14 } as const
const middle = BOARD.bottom + BOARD.height / 2
const FRONT = BOARD.depth / 2
/** The face of the charts, just in front of the frame, and the charts just in front of it. */
const FACE = FRONT + 0.008
const ON = FACE + 0.012

const TAB = { width: 0.58, height: 0.3, y: BOARD.bottom + BOARD.height + 0.02 } as const
const FOOT = { x: 0.69, width: 0.38, depth: 0.36, height: 0.12 } as const

const BARS = { x: -0.3, y: 0.97, width: 0.83, height: 0.45, foot: 0.79 } as const
const RING = { x: 0.46, y: 1.03, outer: 0.235, inner: 0.12 } as const
/** Where the ring chart's orange piece starts (its top) and ends, going round clockwise. */
const RING_SPLIT = -0.4
const LIST = { x: -0.39, y: 0.51, width: 0.63, height: 0.32 } as const
const LINE = { x: 0.36, y: 0.51, width: 0.73, height: 0.33 } as const
const LINE_POINTS: readonly (readonly [number, number])[] = [
  [0.115, 0.45],
  [0.289, 0.533],
  [0.448, 0.478],
  [0.61, 0.596],
]

// Every part made once, for every copy
const frame = roundBox(BOARD.width, BOARD.height, BOARD.depth, 0.17, 0.05).translate(0, middle, 0)
const tab = roundBox(TAB.width, TAB.height, BOARD.depth - 0.02, 0.1, 0.04).translate(0, TAB.y, 0.01)
const orange = merged([
  frame,
  tab,
  // The bars on the slate panel that are orange (the second and fourth), and the tab's three little bars
  ...[1, 3].map((index) => barAt(index)),
  ...[0.06, 0.09, 0.12].map((height, index) => new BoxGeometry(0.05, height, 0.02).translate(-0.07 + index * 0.07, TAB.y - 0.06 + height / 2, FRONT + 0.035)),
  // The list's dots
  ...[0.1, 0, -0.1].map((y) => rodZ(0.028, 0.02, 10).translate(-0.61, LIST.y + y, ON + 0.012)),
  // The ring chart's orange piece
  extrudeLow(sectorShape(RING.outer, RING.inner, RING_SPLIT, Math.PI / 2, 6), 0.035, 0.01).translate(RING.x, RING.y, ON + 0.012),
  // The line through the line chart's points
  ...LINE_POINTS.slice(1).map(([x, y], index) => {
    const [px, py] = LINE_POINTS[index]
    const length = Math.hypot(x - px, y - py)
    return new BoxGeometry(length, 0.024, 0.016).rotateZ(Math.atan2(y - py, x - px)).translate((x + px) / 2, (y + py) / 2, ON + 0.016)
  }),
])
/** A bar of the slate panel's chart, from the left. */
function barAt(index: number) {
  const height = [0.126, 0.19, 0.255, 0.34][index]
  return roundBox(0.13, height, 0.03, 0.02, 0).translate(-0.57 + index * 0.18, BARS.foot + height / 2, ON + 0.015)
}
const face = roundBox(BOARD.width - 0.2, BOARD.height - 0.2, 0.02, 0.09, 0).translate(0, middle, FACE)
const slate = merged([
  roundBox(BARS.width, BARS.height, 0.02, 0.05, 0).translate(BARS.x, BARS.y, ON),
  roundBox(LINE.width, LINE.height, 0.02, 0.05, 0).translate(LINE.x, LINE.y, ON),
  extrudeLow(sectorShape(RING.outer, RING.inner, Math.PI / 2, RING_SPLIT + Math.PI * 2, 14), 0.03, 0.01).translate(RING.x, RING.y, ON + 0.01),
])
const cream = merged([
  // The tab's plate, the list's panel, the cream bars and the line chart's dots
  roundBox(TAB.width - 0.12, TAB.height - 0.12, 0.02, 0.05, 0).translate(0, TAB.y, FRONT + 0.025),
  roundBox(LIST.width, LIST.height, 0.025, 0.05, 0.008).translate(LIST.x, LIST.y, ON),
  ...[0, 2].map((index) => barAt(index)),
  ...LINE_POINTS.map(([x, y]) => ball(0.03, 8).translate(x, y, ON + 0.02)),
])
/** The list's three dark lines and the two dark posts under the board. */
const dark = merged([
  ...[0.1, 0, -0.1].map((y) => new BoxGeometry(0.37, 0.026, 0.014).translate(-0.33, LIST.y + y, ON + 0.015)),
  ...[-1, 1].map((side) => new BoxGeometry(0.16, BOARD.bottom - FOOT.height + 0.04, 0.08).translate(side * FOOT.x, (BOARD.bottom + FOOT.height) / 2, 0)),
])
const feet = merged(
  [-1, 1].map((side) =>
    roundBox(FOOT.width, FOOT.depth, FOOT.height, 0.06, 0.025)
      .rotateX(-Math.PI / 2)
      .translate(side * FOOT.x, FOOT.height / 2, 0),
  ),
)

export function OfficeChartWall(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={orange} material={toy('tangerine')} castShadow receiveShadow />
      <mesh geometry={face} material={toy('peach')} />
      <mesh geometry={slate} material={toy('slateGlass')} />
      <mesh geometry={cream} material={toy('cream')} />
      <mesh geometry={dark} material={toy('gunmetal')} castShadow />
      <mesh geometry={feet} material={toy('putty')} castShadow receiveShadow />
    </group>
  )
}
