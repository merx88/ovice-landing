import type { GroupProps } from '@react-three/fiber'
import { TorusGeometry, type BufferGeometry } from 'three'
import { toy } from '../../materials'
import { join, pad, panel, rod } from '../f/parts'

// 택배 상자 선반 (docs/reference/2026-12-06/06): a dark grey tube frame, an upside-down U at its front and
// another round a blue-grey back panel, joined along the top, standing on four dark capped feet; two
// dark trays across it, sticking out a little before the front of the frame, hold parcels taped in
// orange: a large one and a small one on the upper tray, a long flat one on the lower. As wide as the
// archive shelf the 출시방 had (1.0 m), as high as wide, as drawn.
const SIZE = { width: 1.0, height: 1.0, tube: 0.045, bend: 0.15 } as const
/** Where the frame's two U's stand (their tube's middle), front and back. */
const FRAME_Z = { front: 0.12, back: -0.2 } as const
const FOOT = { radius: 0.055, height: 0.075 } as const
const TRAY = { width: 0.9, front: 0.25, thick: 0.05, round: 0.04, tops: [0.19, 0.56] } as const
const BACK = { width: 0.84, bottom: 0.13, top: 0.93, depth: 0.05, round: 0.12 } as const
const TAPE = { width: 0.06, down: 0.11, thick: 0.006 } as const

const legX = SIZE.width / 2 - SIZE.tube
const topY = SIZE.height - SIZE.tube
const trayDepth = TRAY.front - (FRAME_Z.back + BACK.depth / 2)

/** An upside-down U of tube in the plane z = `z`: up from the feet, round two bends, across the top. */
function frameU(z: number): BufferGeometry {
  const [r, bend] = [SIZE.tube, SIZE.bend]
  const leg = topY - bend - FOOT.height
  const across = (legX - bend) * 2
  return join([
    ...[-1, 1].map((side) => rod(r, leg, 10).translate(side * legX, FOOT.height + leg / 2, 0)),
    rod(r, across, 10).rotateZ(Math.PI / 2).translate(0, topY, 0),
    // The bends: a quarter of a ring each, the right one turned over to the left
    ...[0, Math.PI / 2].map((turn) => new TorusGeometry(bend, r, 10, 4, Math.PI / 2).rotateZ(turn).translate(
      turn ? -(legX - bend) : legX - bend,
      topY - bend,
      0,
    )),
  ]).translate(0, 0, z)
}

/** A parcel `width` × `height` × `depth` on a tray's top at `base`, its middle at (`x`, `z`): a cream box and the orange tape over its top and down its front. */
function parcel(width: number, height: number, depth: number, x: number, base: number, z: number): { box: BufferGeometry; tape: BufferGeometry[] } {
  const top = base + height
  return {
    box: pad(width, depth, height, 0.03, 0.02, base, 2).translate(x, 0, z),
    tape: [
      pad(TAPE.width, depth - 0.03, TAPE.thick, 0.004, 0, top - 0.002, 1).translate(x, 0, z),
      panel(TAPE.width, TAPE.down, TAPE.thick, 0.004, 0, 1).translate(x, top - TAPE.down / 2 - 0.004, z + depth / 2 + 0.001),
    ],
  }
}

const [lowTop, highTop] = TRAY.tops
const parcels = [
  parcel(0.36, 0.29, 0.3, -0.2, highTop, 0.01),
  parcel(0.33, 0.21, 0.28, 0.2, highTop, 0.0),
  parcel(0.7, 0.23, 0.38, 0, lowTop, 0.03),
]

// Every part made once, for every copy
const dark = join([
  // The two U's, and the two tubes joining them along the top, through the middle of their bends
  frameU(FRAME_Z.front),
  frameU(FRAME_Z.back),
  ...[-1, 1].map((side) =>
    rod(SIZE.tube, FRAME_Z.front - FRAME_Z.back, 10)
      .rotateX(Math.PI / 2)
      .translate(side * (legX - SIZE.bend * (1 - Math.SQRT1_2)), topY - SIZE.bend * (1 - Math.SQRT1_2), (FRAME_Z.front + FRAME_Z.back) / 2),
  ),
  // The capped feet under the U's
  ...[FRAME_Z.front, FRAME_Z.back].flatMap((z) =>
    [-1, 1].map((side) =>
      pad(FOOT.radius * 2, FOOT.radius * 2, FOOT.height + 0.01, FOOT.radius, 0.015, 0, 3).translate(side * legX, 0, z),
    ),
  ),
  // The two trays
  ...TRAY.tops.map((top) => pad(TRAY.width, trayDepth, TRAY.thick, TRAY.round, 0.018, top - TRAY.thick, 2).translate(0, 0, TRAY.front - trayDepth / 2)),
])
/** The blue-grey back panel, inside the back U. */
const back = panel(BACK.width, BACK.top - BACK.bottom, BACK.depth, BACK.round, 0.01, 3).translate(0, (BACK.top + BACK.bottom) / 2, FRAME_Z.back)
const boxes = join(parcels.map(({ box }) => box))
const tape = join(parcels.flatMap(({ tape }) => tape))

export function ParcelShelf(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={dark} material={toy('companyCharcoal')} castShadow receiveShadow />
      <mesh geometry={back} material={toy('companyBlue')} receiveShadow />
      <mesh geometry={boxes} material={toy('peach')} castShadow />
      <mesh geometry={tape} material={toy('tangerine')} />
    </group>
  )
}
