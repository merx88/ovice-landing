import type { GroupProps } from '@react-three/fiber'
import { boxes, disc, doorFrame, extrudeLow } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { merged, pad, placed } from './parts'

// OF-PTS-01 · partition screen: a deep cream frame standing on the floor,
// straight up at the sides and round over the top, lined inside with orange;
// a whiteboard in a grey frame across it, a low cream panel under the board,
// a rack of three by three grey bins with orange lids hung on the board's
// lower right, and two orange dots on each of the frame's outer sides. Over
// the board, under the frame's round top, it is open. As wide, tall and deep
// as the screen it is to replace (two of the plain ones side by side).
const SIZE = { width: 3.2, height: 1.5, depth: 0.26, round: 0.7, wall: 0.15 } as const
const LINING = { wall: 0.09, sunk: 0.06 } as const
const PANEL = { top: 0.27, depth: 0.08 } as const
const BOARD = { top: 1.05, width: 2.5, frame: 0.03, deep: 0.03 } as const
const BIN = { width: 0.15, height: 0.105, depth: 0.14, lid: 0.022, gap: 0.008 } as const

const inner = { width: SIZE.width - SIZE.wall * 2, height: SIZE.height - SIZE.wall, round: SIZE.round - SIZE.wall }
const boardY = (PANEL.top + BOARD.top) / 2
const boardHeight = BOARD.top - PANEL.top
const boardFront = BOARD.deep / 2 + 0.005
/** The bins' rack: its right edge in from the frame, the bottom row's foot. */
const rackRight = BOARD.width / 2 - 0.06
const rackFoot = PANEL.top - 0.03

/** A soft box standing up, `width` × `height` × `depth`, its middle at (`x`, `y`, `z`). */
const box = (width: number, height: number, depth: number, x: number, y: number, z: number, bevel = 0.01) =>
  pad(width, depth, height, bevel * 1.5, bevel, x, z, y - height / 2)

/** Where each bin of the rack is: its middle across and its foot. */
const bins = [0, 1, 2].flatMap((column) =>
  [0, 1, 2].map((row) => [rackRight - (BIN.width + BIN.gap) * (column + 0.5), rackFoot + row * (BIN.height + BIN.lid + BIN.gap)] as const),
)
const binZ = boardFront + BIN.depth / 2

const cream = merged([
  // The frame, open at its foot
  extrudeLow(doorFrame(SIZE.width, SIZE.height, SIZE.round, SIZE.wall, 6), SIZE.depth, 0.04),
  // The low panel under the board
  box(inner.width + 0.02, PANEL.top, PANEL.depth, 0, PANEL.top / 2, 0, 0.012),
])
const orange = merged([
  // The lining inside the frame, its outside sunk into the frame: its inner part shows on the front and back too
  extrudeLow(
    doorFrame(inner.width + LINING.sunk * 2, inner.height + LINING.sunk, inner.round + LINING.sunk, LINING.wall + LINING.sunk, 6),
    SIZE.depth + 0.006,
    0.012,
  ),
  // The bins' lids: plain boxes, a few centimetres across
  boxes(bins.map(([x, y]) => [BIN.width, BIN.lid, BIN.depth + 0.01, x, y + BIN.height + BIN.lid / 2, binZ] as const)),
  // Two dots on each of the frame's outer sides
  ...[-1, 1].flatMap((side) =>
    [0.33, 0.56].map((y) => placed(extrudeLow(disc(0.065, 12), 0.008, 0), { at: [side * (SIZE.width / 2 + 0.002), y, 0], turn: [0, Math.PI / 2, 0] })),
  ),
])
const grey = merged([
  // The board's frame
  box(BOARD.width, boardHeight, BOARD.deep, 0, boardY, 0),
  // The bins
  boxes(bins.map(([x, y]) => [BIN.width - 0.01, BIN.height, BIN.depth, x, y + BIN.height / 2, binZ] as const)),
])
// The board's white face, in its frame
const board = box(BOARD.width - BOARD.frame * 2, boardHeight - BOARD.frame * 2, BOARD.deep + 0.01, 0, boardY, 0, 0.004)

export function PartitionScreen(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow receiveShadow />
      <mesh geometry={grey} material={toy('steel')} castShadow receiveShadow />
      <mesh geometry={board} material={toy('whiteboard')} receiveShadow />
    </group>
  )
}
