import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three'
import { disc, extrudeLow } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { merged, pad } from '../d/parts'

// 탁구대 (docs/reference/2026-12-06/01): a blue-grey playing top with a white line down its length, set in
// a thick cream rim with rounded corners; a dark grey net with a square mesh across its middle between two
// orange posts; four thick dark grey legs splayed out to the corners, each with a pale bolt on its two
// outer faces near its foot, two bars between the legs at each end and one long bar down the middle. The
// players' ends face the front and back (+z, -z), as in the sheet's front view. Cut smaller than a real
// table (1.16 × 2.0 m, the sheet's proportions) so that it fits a lounge's cell with room round it to
// stand, and as high as the office table's top (0.58 m) and a little more.
const TABLE = { width: 1.16, length: 2.0, top: 0.62, rim: 0.06, round: 0.07 } as const
/** The playing top, set in from the rim's edge and standing just proud of it. */
const PLAY = { inset: 0.04, proud: 0.006, line: 0.02 } as const
const PLAY_TOP = TABLE.top + PLAY.proud
/** Each leg: its square side, where its top meets the rim and where its foot stands (both out from the middle). */
const LEG = { side: 0.14, top: [0.34, 0.65], foot: [0.43, 0.76], bolt: 0.22 } as const
const LEG_TOP = TABLE.top - TABLE.rim + 0.02
/** The bars: their square side, the heights of the two at each end and of the long one down the middle. */
const BAR = { side: 0.065, upper: 0.4, lower: 0.25, long: 0.25 } as const
/** The net: how far it reaches to each side, how high it stands, its posts and its mesh. */
const NET = { half: 0.49, height: 0.13, columns: 26, rows: 4, post: 0.52 } as const

const UP = new Vector3(0, 1, 0)

/** Where a leg's middle is at height `y`, out from the table's middle along x and along z. */
function legAt(y: number): [number, number] {
  const t = y / LEG_TOP
  return [LEG.foot[0] + (LEG.top[0] - LEG.foot[0]) * t, LEG.foot[1] + (LEG.top[1] - LEG.foot[1]) * t]
}

/** The matrix that stands a leg (made round the origin, along y) from its foot to its top at the corner (`sx`, `sz`). */
function legMatrix(sx: number, sz: number): { matrix: Matrix4; length: number } {
  const foot = new Vector3(sx * LEG.foot[0], 0, sz * LEG.foot[1])
  const top = new Vector3(sx * LEG.top[0], LEG_TOP, sz * LEG.top[1])
  const along = top.clone().sub(foot)
  const length = along.length()
  const matrix = new Matrix4().compose(
    foot.clone().add(top).multiplyScalar(0.5),
    new Quaternion().setFromUnitVectors(UP, along.normalize()),
    new Vector3(1, 1, 1),
  )
  return { matrix, length }
}

const CORNERS = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => [sx, sz] as const))
const LEG_LENGTH = legMatrix(1, 1).length
const legShape = pad(LEG.side, LEG.side, LEG_LENGTH, 0.04, 0.02, 0, 0, -LEG_LENGTH / 2)
const bolt = extrudeLow(disc(0.018, 8), 0.008, 0)

/** A leg's two pale bolts, on its outer faces near its foot, in the leg's own space. */
function bolts(sx: number, sz: number): BufferGeometry[] {
  const y = -LEG_LENGTH / 2 + LEG.bolt
  const out = LEG.side / 2 + 0.002
  return [bolt.clone().rotateY(Math.PI / 2).translate(sx * out, y, 0), bolt.clone().translate(0, y, sz * out)]
}

const [upperX, upperZ] = legAt(BAR.upper)
const [lowerX, lowerZ] = legAt(BAR.lower)
const [, longZ] = legAt(BAR.long)

const grey = merged([
  ...CORNERS.map(([sx, sz]) => legShape.clone().applyMatrix4(legMatrix(sx, sz).matrix)),
  // Two bars between the legs at each end, their ends in the legs
  ...[-1, 1].flatMap((sz) => [
    pad(upperX * 2, BAR.side, BAR.side, 0.02, 0.01, 0, sz * upperZ, BAR.upper - BAR.side / 2),
    pad(lowerX * 2, BAR.side, BAR.side, 0.02, 0.01, 0, sz * lowerZ, BAR.lower - BAR.side / 2),
  ]),
  // The long bar down the middle, from the lower bar at one end to the other's, as high
  pad(BAR.side, longZ * 2, BAR.side, 0.02, 0.01, 0, 0, BAR.long - BAR.side / 2),
])

const boltsAll = merged(CORNERS.flatMap(([sx, sz]) => bolts(sx, sz).map((part) => part.applyMatrix4(legMatrix(sx, sz).matrix))))

const rim = pad(TABLE.width, TABLE.length, TABLE.rim, TABLE.round, 0.025, 0, 0, TABLE.top - TABLE.rim)
const play = pad(TABLE.width - PLAY.inset * 2, TABLE.length - PLAY.inset * 2, 0.012, TABLE.round - PLAY.inset, 0.004, 0, 0, PLAY_TOP - 0.012)
const line = new BoxGeometry(PLAY.line, 0.004, TABLE.length - PLAY.inset * 2 - 0.02).translate(0, PLAY_TOP + 0.001, 0)

/** The net's mesh: a frame round it and the bars between its square holes, all in the plane z = 0. */
const net = merged([
  new BoxGeometry(NET.half * 2, 0.02, 0.016).translate(0, PLAY_TOP + NET.height - 0.01, 0),
  new BoxGeometry(NET.half * 2, 0.014, 0.012).translate(0, PLAY_TOP + 0.007, 0),
  ...Array.from(
    { length: NET.rows - 1 },
    (_, row) => new BoxGeometry(NET.half * 2, 0.008, 0.01).translate(0, PLAY_TOP + ((row + 1) / NET.rows) * NET.height, 0),
  ),
  ...Array.from({ length: NET.columns + 1 }, (_, column) =>
    new BoxGeometry(0.008, NET.height, 0.01).translate(-NET.half + (column / NET.columns) * NET.half * 2, PLAY_TOP + NET.height / 2, 0),
  ),
])

/** The net's two posts, clamped on the rim at its ends. */
const posts = merged([-1, 1].map((sx) => pad(0.05, 0.055, NET.height + 0.05, 0.018, 0.014, sx * NET.post, 0, TABLE.top - 0.03)))

export function PingPongTable(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={rim} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={play} material={toy('companyBlue')} receiveShadow />
      <mesh geometry={line} material={toy('white')} />
      <mesh geometry={grey} material={toy('companyCharcoal')} castShadow receiveShadow />
      <mesh geometry={boltsAll} material={toy('plantGray')} />
      <mesh geometry={net} material={toy('graphite')} castShadow />
      <mesh geometry={posts} material={toy('orange')} castShadow />
    </group>
  )
}
