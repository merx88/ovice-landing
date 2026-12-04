import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import { extrudeLow, roundTop } from '../../../city/buildings/low'
import { glow, toy } from '../../materials'
import { merged, rod, rodX, roundBox } from './parts'

// OF-MBX-01 · mailbox: a cream cabinet with a round-shouldered top on four short steel feet, its
// front an orange panel with a cream envelope sign at its head and three cream drawers, each with a
// dark letter slot, and two orange dots on either side. The envelope sign (`mailSign`) is what would
// show that mail has come.
const SIZE = { width: 0.56, height: 1.06, depth: 0.4, feet: 0.08 } as const
const BODY = SIZE.height - SIZE.feet
const FRONT = SIZE.depth / 2
const PANEL = { width: SIZE.width - 0.08, height: BODY - 0.08, round: 0.2 } as const
const DRAWER = { width: PANEL.width - 0.08, height: 0.14, gap: 0.035 } as const
const drawerY = (index: number) => SIZE.feet + 0.1 + DRAWER.height / 2 + index * (DRAWER.height + DRAWER.gap)
const SIGN = { y: drawerY(2) + DRAWER.height / 2 + 0.11, width: 0.17, height: 0.115 } as const

// Every part made once, for every copy
const feet = merged(
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([x, z]) => rod(0.03, SIZE.feet, 10).translate(x * (SIZE.width / 2 - 0.09), SIZE.feet / 2, z * (FRONT - 0.08))),
)
const body = extrudeLow(roundTop(SIZE.width, BODY, 0.24, 4), SIZE.depth, 0.04).translate(0, SIZE.feet, 0)
/** The orange front panel, and the two dots on either side. */
const orange = merged([
  extrudeLow(roundTop(PANEL.width, PANEL.height, PANEL.round, 4), 0.03, 0.01).translate(0, SIZE.feet + 0.04, FRONT),
  ...[-1, 1].flatMap((side) => [0.42, 0.62].map((y) => rodX(0.055, 0.014, 16).translate(side * (SIZE.width / 2 + 0.003), SIZE.feet + y, 0))),
])
/** The drawers and the envelope sign: cream on the orange panel. */
const fronts = merged([0, 1, 2].map((index) => roundBox(DRAWER.width, DRAWER.height, 0.04, 0.025, 0.01).translate(0, drawerY(index), FRONT + 0.025)))
const slots = merged([0, 1, 2].map((index) => new BoxGeometry(DRAWER.width - 0.1, 0.014, 0.01).translate(0, drawerY(index) + 0.01, FRONT + 0.047)))
/** The envelope: an outline of four bars and the two strokes of its flap meeting in a V. */
const flapStroke = (side: number) =>
  new BoxGeometry(Math.hypot(SIGN.width / 2, SIGN.height * 0.55), 0.014, 0.012)
    .rotateZ(-side * Math.atan2(SIGN.height * 0.55, SIGN.width / 2))
    .translate((-side * SIGN.width) / 4, SIGN.y + SIGN.height / 2 - (SIGN.height * 0.55) / 2 - 0.007, FRONT + 0.022)
const sign = merged([
  ...[-1, 1].flatMap((side) => [
    new BoxGeometry(SIGN.width, 0.014, 0.012).translate(0, SIGN.y + (side * (SIGN.height - 0.014)) / 2, FRONT + 0.022),
    new BoxGeometry(0.014, SIGN.height, 0.012).translate((side * (SIGN.width - 0.014)) / 2, SIGN.y, FRONT + 0.022),
  ]),
  flapStroke(1),
  flapStroke(-1),
])

/** The mailbox: its envelope sign lit while anything waits for the owner (`raised`). */
export function OfficeMailbox({ raised = false, ...props }: GroupProps & { raised?: boolean }) {
  return (
    <group {...props}>
      <mesh geometry={feet} material={toy('steel')} castShadow />
      <mesh geometry={body} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
      <mesh geometry={fronts} material={toy('cream')} castShadow />
      <mesh geometry={slots} material={toy('charcoal')} />
      <mesh name="mailSign" geometry={sign} material={raised ? glow('noteYellow', 0.9) : toy('cream')} />
    </group>
  )
}
