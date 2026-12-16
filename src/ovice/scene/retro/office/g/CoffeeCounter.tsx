import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import { disc, extrudeLow } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { roundedOutline } from '../c/parts'
import { ball, join, pad, panel } from '../f/parts'
import { strut } from './strut'

// 커피 머신 카운터 (docs/reference/2026-12-06/11): a blue-grey cupboard of two doors with green
// handles on a dark plinth, under a thick cream top; on the top an espresso machine, a cream block
// bent like an upside-down L seen from the side: a column at the back and a head over the front with an
// orange strip of two buttons on its face. Under the head a dark group head with a steel spout and an
// orange handle out to the right, over a grey drip tray with dark slots; a grey hatch on the back.
// About as wide (1.5 m) as the long table it replaces and as high (0.86 m) as a counter; drawn much
// deeper on the sheet, it is cut to 0.65 m to stand against a wall.
const TOP = { width: 1.5, depth: 0.65, height: 0.86, thick: 0.14 } as const
const BODY = { width: 1.42, depth: 0.6, plinth: 0.095 } as const
const DOOR = { inset: 0.07, gap: 0.012, bottom: 0.125, top: 0.69, depth: 0.02 } as const
const MACHINE = { width: 0.92, height: 0.64, back: -0.29, front: 0.19, column: -0.05, head: 0.27 } as const
const TRAY = { width: 0.7, depth: 0.24, height: 0.045, z: 0.09 } as const

const bodyFront = BODY.depth / 2
const base = TOP.height
const headFoot = base + MACHINE.height - MACHINE.head
/** Where the group head hangs, under the middle of the head. */
const GROUP = { x: 0, z: 0.07, radius: 0.1, height: 0.09 } as const
const groupFoot = headFoot - GROUP.height

/** The machine's body seen from the side (z to the front, y up), standing on the counter. */
const machineSide = roundedOutline([
  [MACHINE.back, 0, 0],
  [MACHINE.column, 0, 0],
  [MACHINE.column, MACHINE.height - MACHINE.head, 0.03],
  [MACHINE.front, MACHINE.height - MACHINE.head, 0.05],
  [MACHINE.front, MACHINE.height, 0.09],
  [MACHINE.back, MACHINE.height, 0.2],
])

const doorWidth = (BODY.width - DOOR.inset * 2 - DOOR.gap) / 2
const doorHeight = DOOR.top - DOOR.bottom
/** Something flat facing the front, its back on the plane z = `z`. */
const onFace = (width: number, height: number, depth: number, round: number, bevel: number, x: number, y: number, z: number) =>
  panel(width, height, depth, round, bevel).translate(x, y, z + depth / 2)

// Every part made once, for every copy
const cream = join([
  pad(TOP.width, TOP.depth, TOP.thick, 0.06, 0.04, TOP.height - TOP.thick),
  // The machine, turned so that its side outline lies along z
  extrudeLow(machineSide, MACHINE.width, 0.04).rotateY(-Math.PI / 2).translate(0, base, 0),
])

const blue = join([
  pad(BODY.width, BODY.depth, TOP.height - TOP.thick - BODY.plinth + 0.02, 0.04, 0.02, BODY.plinth - 0.005),
  // The doors, proud of the front
  ...[-1, 1].map((side) =>
    onFace(doorWidth, doorHeight, DOOR.depth, 0.035, 0.008, side * (doorWidth + DOOR.gap) / 2, (DOOR.bottom + DOOR.top) / 2, bodyFront - 0.004),
  ),
])

const plinth = pad(BODY.width - 0.04, BODY.depth - 0.05, BODY.plinth, 0.03, 0.01)

const lime = join([-1, 1].map((side) => onFace(0.045, 0.16, 0.03, 0.022, 0.01, side * 0.07, 0.43, bodyFront + DOOR.depth - 0.006)))

const orange = join([
  // The strip on the head's face, and its two buttons
  onFace(0.66, 0.12, 0.03, 0.06, 0.012, 0, base + MACHINE.height - 0.135, MACHINE.front - 0.004),
  ...[0.12, 0.26].map((x) => extrudeLow(disc(0.048, 12), 0.04, 0.012).translate(x, base + MACHINE.height - 0.135, MACHINE.front + 0.035)),
  // The group head's handle, out to the right and toward the front, round at its end
  strut([GROUP.x + 0.06, groupFoot + 0.04, GROUP.z + 0.03], [GROUP.x + 0.24, groupFoot + 0.035, GROUP.z + 0.15], 0.026, 8),
  ball(0.026, 8).translate(GROUP.x + 0.24, groupFoot + 0.035, GROUP.z + 0.15),
])

const dark = join([
  // The group head under the machine's head
  roundedCylinder(GROUP.radius, GROUP.radius - 0.01, GROUP.height + 0.01, 0.02, 14).translate(GROUP.x, groupFoot, GROUP.z),
  // The drip tray's slots
  ...[-3, -2, -1, 0, 1, 2, 3].map((index) => new BoxGeometry(0.035, 0.006, TRAY.depth - 0.08).translate(index * 0.09, base + TRAY.height + 0.002, TRAY.z)),
  // The pull on the back hatch
  new BoxGeometry(0.1, 0.022, 0.02).translate(0, base + 0.39, MACHINE.back - 0.02),
])

const metal = join([
  pad(TRAY.width, TRAY.depth, TRAY.height, 0.03, 0.012, base - 0.002).translate(0, 0, TRAY.z),
  // The spout under the group head
  roundedCylinder(0.028, 0.024, 0.07, 0.008, 8).translate(GROUP.x, groupFoot - 0.06, GROUP.z),
  // The hatch on the machine's back
  panel(0.46, 0.32, 0.02, 0.05, 0.008).translate(0, base + 0.23, MACHINE.back - 0.006),
])

export function CoffeeCounter(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('companyCream')} castShadow receiveShadow />
      <mesh geometry={blue} material={toy('companyBlue')} castShadow receiveShadow />
      <mesh geometry={plinth} material={toy('companyCharcoal')} receiveShadow />
      <mesh geometry={lime} material={toy('companyLime')} castShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
      <mesh geometry={dark} material={toy('graphite')} castShadow />
      <mesh geometry={metal} material={toy('stone')} castShadow receiveShadow />
    </group>
  )
}
