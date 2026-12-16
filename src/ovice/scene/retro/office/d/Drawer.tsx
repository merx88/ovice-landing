import type { GroupProps } from '@react-three/fiber'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { merged, pad, placed } from './parts'

// OF-DRW-01 · drawer: a soft cream cabinet with rounded edges on four black
// casters, its front a powder blue panel of three drawers, each with a small
// black knob, the drawers parted by thin dark gaps. As large as the drawer
// cart it is to replace.
const BODY = { width: 0.44, depth: 0.44, from: 0.055, top: 0.51, round: 0.07, bevel: 0.04 } as const
const FACE = { border: 0.04, gap: 0.008, proud: 0.012 } as const
const CASTER = { radius: 0.028, width: 0.026, at: 0.16 } as const

const bodyFront = BODY.depth / 2
const faceWidth = BODY.width - FACE.border * 2
const faceHeight = BODY.top - BODY.from - FACE.border * 2
const drawerHeight = (faceHeight - FACE.gap * 4) / 3
const drawerY = (index: number) => BODY.top - FACE.border - FACE.gap - drawerHeight / 2 - index * (drawerHeight + FACE.gap)

/** Something flat on the front, standing up: a pad `width` × `height`, `deep` thick, its back on the body's front. */
const onFront = (width: number, height: number, deep: number, round: number, bevel: number, y: number, out = 0) =>
  placed(pad(width, height, deep, round, bevel), { at: [0, y, bodyFront + out - 0.002], turn: [Math.PI / 2, 0, 0] })

const body = pad(BODY.width, BODY.depth, BODY.top - BODY.from, BODY.round, BODY.bevel, 0, 0, BODY.from)
const drawers = merged([0, 1, 2].map((index) => onFront(faceWidth - FACE.gap * 2, drawerHeight, FACE.proud, 0.02, 0.005, drawerY(index), 0.003)))

const wheel = roundedCylinder(CASTER.radius, CASTER.radius, CASTER.width, 0.008, 12).translate(0, -CASTER.width / 2, 0)
const black = merged([
  // The dark panel the drawers are set in: it shows in the gaps between them
  onFront(faceWidth, faceHeight, 0.006, 0.025, 0, (BODY.top + BODY.from) / 2),
  // A knob in the middle of each drawer
  ...[0, 1, 2].map((index) => placed(
    roundedCylinder(0.011, 0.011, 0.016, 0.005, 8),
    { at: [0, drawerY(index), bodyFront + 0.012], turn: [Math.PI / 2, 0, 0] },
  )),
  // The four casters
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => placed(wheel, { at: [x * CASTER.at, CASTER.radius, z * CASTER.at], turn: [0, 0, Math.PI / 2] }))),
])

export function Drawer(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={body} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={drawers} material={toy('powderBlue')} castShadow />
      <mesh geometry={black} material={toy('charcoal')} castShadow />
    </group>
  )
}
