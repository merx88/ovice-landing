import type { GroupProps } from '@react-three/fiber'
import { Shape } from 'three'
import { boxes, extrudeLow, ringShape } from '../../../city/buildings/low'
import { glow, toy } from '../../materials'
import { join, panel, roundFrame, roundRect, slab } from './parts'

// OF-PC-01 · computer: a wide monitor in a fat orange bezel over a cream back
// shell, held from behind by an orange arm that bends down into a cream foot
// with an orange ring on its front; before it an orange keyboard tray with rows
// of cream keys, and a cream mouse on an orange sole to its right.
const MONITOR = { width: 0.38, height: 0.27, bottom: 0.1, z: -0.07, bezel: 0.035, corner: 0.06 } as const
const FOOT = { width: 0.17, height: 0.06, depth: 0.12 } as const
const ARM = { width: 0.035, thick: 0.04, attach: 0.17 } as const
const KEYBOARD = { width: 0.29, depth: 0.13, x: -0.04, z: 0.2 } as const
const MOUSE = { x: 0.17, z: 0.2 } as const

const monitorY = MONITOR.bottom + MONITOR.height / 2
const monitorBack = MONITOR.z - 0.044
/** The arm bends from level (out of the monitor's back) to straight down (into the foot) round this radius. */
const bend = ARM.attach - FOOT.height
const footZ = monitorBack - bend

/** The arm's side outline (back, up from the foot): a quarter of a ring round the foot's top, a short stub into the monitor. */
function armShape(): Shape {
  const shape = new Shape()
  const [inner, outer] = [bend - ARM.width / 2, bend + ARM.width / 2]
  const quarter = (radius: number, from: number, to: number) => {
    for (let step = 0; step <= 4; step++) {
      const angle = from + ((to - from) * step) / 4
      shape.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
    }
  }
  shape.moveTo(-0.03, outer)
  quarter(outer, Math.PI / 2, 0)
  shape.lineTo(outer, -0.01)
  shape.lineTo(inner, -0.01)
  quarter(inner, 0, Math.PI / 2)
  shape.lineTo(-0.03, inner)
  return shape
}

/** Cream: the monitor's back shell, the foot, the keys and the mouse's top. */
const cream = join(
  panel(MONITOR.width + 0.016, MONITOR.height + 0.016, MONITOR.corner + 0.01, 0.065, 0.025, 0, monitorY, MONITOR.z - 0.012, 3),
  slab(FOOT.width, FOOT.depth, 0.035, 0, FOOT.height, 0.015, 0, footZ, 2),
  boxes([0, 1, 2, 3].map((row) => [KEYBOARD.width - 0.05, 0.014, 0.018, KEYBOARD.x, 0.027, KEYBOARD.z - 0.042 + row * 0.028] as const)),
  slab(0.05, 0.075, 0.024, 0.012, 0.022, 0.01, MOUSE.x, MOUSE.z, 2),
)
/** Orange: the bezel, the arm, the foot's ring, the keyboard's tray and the mouse's sole. */
const orange = join(
  extrudeLow(roundFrame(MONITOR.width, MONITOR.height, MONITOR.corner, MONITOR.bezel, 3), 0.03, 0.01).translate(0, monitorY, MONITOR.z + 0.02),
  extrudeLow(armShape(), ARM.thick, 0.008).rotateY(Math.PI / 2).translate(0, FOOT.height, monitorBack),
  extrudeLow(ringShape(0.022, 0.011, 8), 0.012, 0).translate(0, FOOT.height / 2, footZ + FOOT.depth / 2),
  slab(KEYBOARD.width, KEYBOARD.depth, 0.025, 0, 0.022, 0.008, KEYBOARD.x, KEYBOARD.z, 2),
  slab(0.058, 0.085, 0.028, 0, 0.014, 0, MOUSE.x, MOUSE.z, 2),
)
/** The dark screen in the bezel. */
const screen = extrudeLow(
  roundRect(MONITOR.width - MONITOR.bezel * 2 + 0.01, MONITOR.height - MONITOR.bezel * 2 + 0.01, 0.025, 2),
  0.01,
  0,
).translate(0, monitorY, MONITOR.z + 0.02)

export function OfficeComputer(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
      <mesh geometry={screen} material={glow('charcoal', 0.15)} />
    </group>
  )
}
