import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, Shape } from 'three'
import { disc, extrudeLow, ringShape, roundTop } from '../../../city/buildings/low'
import { glow, toy } from '../../materials'
import { bar, frameRect, join, pad, panel } from './parts'

// Monitor wall, for a control room: a thick cream frame topped by a rounded orange cap, an orange
// panel on its front holding six dark screens (three across, two high) in dark grey bezels, each with
// a chart drawn on it in orange, cream and pale blue (a line, bars, a ring, a list, an area, more
// bars); the frame stands on three dark grey feet on a long cream base, and a sign on its top shows an
// orange monitor on cream in an orange surround.
const W = 2.2
const BASE = { depth: 0.46, height: 0.11 } as const
const FEET = { width: 0.26, depth: 0.2, height: 0.12, x: 0.72 } as const
const BODY = { bottom: BASE.height + FEET.height, top: 1.3, depth: 0.26 } as const
const CAP = { bottom: 1.17, height: 0.24, depth: 0.3 } as const
const PANEL = { width: 2.0, height: 0.9, y: 0.73, z: BODY.depth / 2 + 0.015 } as const
const SCREEN = { width: 0.62, height: 0.39, x: 0.655, rows: [0.955, 0.505], z: PANEL.z + 0.04 } as const
const SIGN = { width: 0.6, height: 0.29, y: 1.405, z: 0.05, depth: 0.17 } as const
/** The face of a screen, where its chart is drawn, and how proud of it a mark stands. */
const FACE = SCREEN.z + 0.03
const MARK = 0.012

/** The six screens' middles, top row first, left to right. */
const SCREENS = SCREEN.rows.flatMap((y) => [-1, 0, 1].map((column) => [column * SCREEN.x, y] as const))

/** A flat outline through `points`, `depth` thick, on the face of the screen at (`x`, `y`). */
function outline(points: readonly (readonly [number, number])[], x: number, y: number, depth = MARK, z = FACE): ReturnType<typeof extrudeLow> {
  const shape = new Shape()
  points.forEach(([px, py], index) => (index === 0 ? shape.moveTo(px, py) : shape.lineTo(px, py)))
  return extrudeLow(shape, depth, 0).translate(x, y, z)
}
/** A dot of `radius` on a screen's face. */
const dot = (radius: number, x: number, y: number) => extrudeLow(disc(radius, 8), MARK, 0).translate(x, y, FACE)
/** Bars standing on `floor` of a screen at (`x`, `y`): their middles across and heights. */
const bars = (x: number, y: number, floor: number, width: number, of: readonly (readonly [number, number])[]) =>
  of.map(([bx, height]) => new BoxGeometry(width, height, MARK).translate(x + bx, y + floor + height / 2, FACE))

const [s1, s2, s3, s4, s5, s6] = SCREENS
/** The first screen's rising line, left to right. */
const LINE = [
  [-0.21, -0.08],
  [-0.12, 0.0],
  [-0.04, -0.04],
  [0.06, 0.04],
  [0.12, 0.0],
  [0.2, 0.08],
] as const
/** A quarter and a bit of the ring chart, in orange over its cream ring. */
function ringPart(x: number, y: number) {
  const shape = new Shape()
  const [outer, inner, from, to, steps] = [0.09, 0.05, -0.35, Math.PI / 2, 4]
  for (let step = 0; step <= steps; step++) {
    const angle = from + ((to - from) * step) / steps
    if (step === 0) shape.moveTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
    else shape.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
  }
  for (let step = steps; step >= 0; step--) {
    const angle = from + ((to - from) * step) / steps
    shape.lineTo(Math.cos(angle) * inner, Math.sin(angle) * inner)
  }
  return extrudeLow(shape, MARK, 0).translate(x, y, FACE + 0.004)
}

// Every part made once, for every copy
const cream = join([
  // The long base on the floor
  pad(W, BASE.depth, BASE.height, 0.07, 0.03),
  // The frame's body
  panel(W, BODY.top - BODY.bottom, BODY.depth, 0.14, 0.04, 3).translate(0, (BODY.top + BODY.bottom) / 2, 0),
  // The sign's cream face
  panel(SIGN.width - 0.13, SIGN.height - 0.1, 0.02, 0.04, 0.006, 2).translate(0, SIGN.y, SIGN.z + SIGN.depth / 2),
  // Charts: the second screen's rising bars
  ...bars(s2[0], s2[1], -0.11, 0.05, [
    [-0.15, 0.05],
    [-0.05, 0.1],
    [0.05, 0.15],
    [0.15, 0.21],
  ]),
  // ... the third's ring, under its orange part
  extrudeLow(ringShape(0.09, 0.05, 12), MARK, 0).translate(s3[0] - 0.1, s3[1], FACE),
  // ... the fifth's paler hill behind its orange one
  outline(
    [
      [-0.22, -0.12],
      [-0.2, -0.08],
      [-0.12, -0.02],
      [-0.05, 0.03],
      [0.02, 0.0],
      [0.08, -0.06],
      [0.08, -0.12],
    ],
    s5[0],
    s5[1],
  ),
  // ... the sixth's row of bars
  ...bars(s6[0], s6[1], -0.11, 0.032, [
    [-0.18, 0.08],
    [-0.12, 0.12],
    [-0.06, 0.1],
    [0.0, 0.17],
    [0.06, 0.13],
    [0.12, 0.2],
    [0.18, 0.11],
  ]),
])

const orange = join([
  // The rounded cap along the frame's top
  extrudeLow(roundTop(W + 0.02, CAP.height, 0.12, 3), CAP.depth, 0.04).translate(0, CAP.bottom, 0),
  // The panel the screens are set in
  panel(PANEL.width, PANEL.height, 0.04, 0.06, 0.012, 2).translate(0, PANEL.y, PANEL.z),
  // The sign's surround
  panel(SIGN.width, SIGN.height, SIGN.depth, 0.08, 0.03, 3).translate(0, SIGN.y, SIGN.z),
  // The monitor drawn on the sign: its outline, neck and foot
  extrudeLow(frameRect(0.15, 0.1, 0.02, 0.016, 2), 0.014, 0).translate(0, SIGN.y + 0.025, SIGN.z + SIGN.depth / 2 + 0.014),
  bar(0, SIGN.y - 0.025, 0, SIGN.y - 0.05, 0.016, 0.014, SIGN.z + SIGN.depth / 2 + 0.014),
  bar(-0.035, SIGN.y - 0.055, 0.035, SIGN.y - 0.055, 0.014, 0.014, SIGN.z + SIGN.depth / 2 + 0.014),
  // Charts: the first screen's rising line and the dot at its end
  ...LINE.slice(1).map(([x, y], index) => bar(s1[0] + LINE[index][0], s1[1] + LINE[index][1], s1[0] + x, s1[1] + y, 0.02, MARK, FACE)),
  dot(0.024, s1[0] + 0.2, s1[1] + 0.08),
  // ... the third's ring part
  ringPart(s3[0] - 0.1, s3[1]),
  // ... the fourth's list bullets
  ...[0.075, 0, -0.075].map((y) => dot(0.022, s4[0] - 0.19, s4[1] + y)),
  // ... the fifth's hill
  outline(
    [
      [-0.22, -0.12],
      [-0.15, -0.07],
      [-0.04, -0.05],
      [0.06, -0.03],
      [0.13, 0.04],
      [0.17, 0.1],
      [0.22, 0.06],
      [0.22, -0.12],
    ],
    s5[0],
    s5[1],
    MARK,
    FACE + 0.004,
  ),
])

const paleBlue = join([
  // The third screen's legend lines and the fourth's list lines
  ...[0.03, -0.03].map((y) => new BoxGeometry(0.1, 0.025, MARK).translate(s3[0] + 0.13, s3[1] + y, FACE)),
  ...[0.075, 0, -0.075].map((y) => new BoxGeometry(0.32, 0.026, MARK).translate(s4[0] + 0.03, s4[1] + y, FACE)),
])

const dark = join([
  // The three feet under the frame
  ...[-1, 0, 1].map((column) => pad(FEET.width, FEET.depth, FEET.height, 0.03, 0.01, BASE.height - 0.01, 2).translate(column * FEET.x, 0, 0)),
  // A thick bezel round each screen
  ...SCREENS.map(([x, y]) => extrudeLow(frameRect(SCREEN.width, SCREEN.height, 0.06, 0.04, 2), 0.05, 0).translate(x, y, SCREEN.z)),
])

const screens = join(SCREENS.map(([x, y]) => panel(SCREEN.width - 0.07, SCREEN.height - 0.07, 0.02, 0.03, 0, 2).translate(x, y, FACE - 0.016)))

export function MonitorWall(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
      <mesh geometry={dark} material={toy('graphite')} castShadow />
      <mesh geometry={screens} material={glow('gunmetal', 0.25)} />
      <mesh geometry={paleBlue} material={toy('powderBlue')} />
    </group>
  )
}
