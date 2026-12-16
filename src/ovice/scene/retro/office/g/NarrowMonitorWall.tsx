import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import { extrudeLow, roundTop } from '../../../city/buildings/low'
import { glow, toy } from '../../materials'
import { bar, frameRect, join, pad, panel } from '../f/parts'

// 좁은 모니터 벽 (docs/reference/2026-12-06/09): a tall cream stand, its top corners round, with two screens
// one over the other on its front, a wave on the upper and rising bars on the lower, drawn in pale
// orange; between them an orange shelf stands out; a dark plate with a bolt in each corner covers its
// back, and it stands on a dark base on four small dark feet. The sheet draws it narrow and tall (its
// width two fifths of its height), not 1.8 m across: it is made as drawn, as tall as the monitor wall
// (1.55 m, `f/MonitorWall`), its screens done as that wall's are (dark bezels, a dim glowing screen,
// the charts standing a little proud of it). Two of it side by side fill 1.6 m of a wall.
const HEIGHT = 1.55
const FOOT = { radius: 0.05, height: 0.036, x: 0.27, z: 0.14 } as const
const BASE = { width: 0.77, depth: 0.46, height: 0.143 } as const
const BODY = { width: 0.62, depth: 0.2, round: 0.1, bottom: FOOT.height + BASE.height - 0.01 } as const
const BACK = { width: 0.5, bottom: 0.23, top: 1.44, depth: 0.036, round: 0.04, bolt: 0.022, in: 0.055 } as const
const SCREEN = { width: 0.477, height: 0.395, round: 0.07, bezel: 0.016, out: 0.046, rows: [1.22, 0.645] } as const
const SHELF = { width: 0.56, height: 0.068, y: 0.937, out: 0.09 } as const
/** The face of a screen, where its chart is drawn, and how proud of it a mark stands. */
const FACE = BODY.depth / 2 + SCREEN.out
const MARK = 0.012

const [upper, lower] = SCREEN.rows
/** The upper screen's wave: one swing down and one up, left to right. */
const WAVE = Array.from({ length: 9 }, (_, index) => {
  const t = index / 8
  return [-0.17 + t * 0.34, upper + Math.sin(t * Math.PI * 2 + Math.PI) * 0.045] as const
})

// Every part made once, for every copy
const cream = join([
  // The stand, its top corners round, up from the base
  extrudeLow(roundTop(BODY.width, HEIGHT - BODY.bottom, BODY.round, 4), BODY.depth, 0.04).translate(0, BODY.bottom, 0),
])
const dark = join([
  // The four feet, the base on them
  ...[-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) =>
      pad(FOOT.radius * 2, FOOT.radius * 2, FOOT.height + 0.005, FOOT.radius, 0, 0, 2).translate(sx * FOOT.x, 0, sz * FOOT.z),
    ),
  ),
  pad(BASE.width, BASE.depth, BASE.height, 0.07, 0.035, FOOT.height, 3),
  // The plate over the back, and its four bolts
  panel(BACK.width, BACK.top - BACK.bottom, BACK.depth, BACK.round, 0.01, 2).translate(
    0,
    (BACK.top + BACK.bottom) / 2,
    -BODY.depth / 2 - BACK.depth / 2 + 0.004,
  ),
  ...[-1, 1].flatMap((sx) =>
    [BACK.bottom + BACK.in, BACK.top - BACK.in].map((y) =>
      pad(BACK.bolt * 2, BACK.bolt * 2, 0.012, BACK.bolt, 0.004, 0, 2)
        .rotateX(-Math.PI / 2)
        .translate(sx * (BACK.width / 2 - BACK.in), y, -BODY.depth / 2 - BACK.depth + 0.006),
    ),
  ),
  // A bezel round each screen
  ...SCREEN.rows.map((y) => extrudeLow(frameRect(SCREEN.width, SCREEN.height, SCREEN.round, SCREEN.bezel, 3), 0.024, 0).translate(0, y, FACE - 0.008)),
])
const screens = join(
  SCREEN.rows.map((y) =>
    panel(SCREEN.width - 0.004, SCREEN.height - 0.004, SCREEN.out, SCREEN.round, 0.012, 3).translate(0, y, BODY.depth / 2 + SCREEN.out / 2 - 0.006),
  ),
)
const orange = join([
  // The shelf between the screens
  panel(SHELF.width, SHELF.height, SHELF.out + 0.02, SHELF.height / 2, 0.014, 3).translate(0, SHELF.y, BODY.depth / 2 + SHELF.out / 2 - 0.01),
])
const charts = join([
  // The upper screen's wave
  ...WAVE.slice(1).map(([x, y], index) => bar(WAVE[index][0], WAVE[index][1], x, y, 0.024, MARK, FACE)),
  // The lower screen's three bars, rising to the right
  ...[
    [-0.094, 0.068],
    [0, 0.118],
    [0.094, 0.171],
  ].map(([x, height]) => new BoxGeometry(0.057, height, MARK).translate(x, lower - 0.078 + height / 2, FACE)),
])

export function NarrowMonitorWall(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('creamShade')} castShadow receiveShadow />
      <mesh geometry={dark} material={toy('companyCharcoal')} castShadow />
      <mesh geometry={screens} material={glow('companyBlue', 0.25)} />
      <mesh geometry={orange} material={toy('tangerine')} castShadow />
      <mesh geometry={charts} material={toy('deckWood')} />
    </group>
  )
}
