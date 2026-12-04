import type { GroupProps } from '@react-three/fiber'
import { Shape } from 'three'
import { extrudeLow } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { ball, merged, rod, rodX } from './parts'

// OF-BDP-01 · backdrop: a wide cream paper sheet hanging from an orange roller between two steel
// stands at the back, falling straight down and sweeping forward in a soft curve onto the floor,
// each stand a pole on a round grey foot with an orange knob at its head.
const SIZE = { width: 2.7, height: 2.36, depth: 2.04 } as const
const STAND = { x: SIZE.width / 2 - 0.18, z: -SIZE.depth / 2 + 0.18, foot: 0.18, pole: 0.025 } as const
const ROLLER = { radius: 0.06, y: SIZE.height - 0.1 } as const
const SHEET = { width: SIZE.width - 0.46, thick: 0.016, sweep: 0.42 } as const

/**
 * The sheet seen from its side (x: to the front, y: up): down from the roller's front, round a
 * curve of `sweep` onto the floor and out to the front. Its outline goes down its back and comes
 * back up its front; each curve in 4 pieces.
 */
function sheetProfile() {
  const [top, start, end, t, r] = [ROLLER.y, STAND.z + ROLLER.radius, SIZE.depth / 2, SHEET.thick, SHEET.sweep]
  const shape = new Shape()
  const steps = 4
  shape.moveTo(start, top)
  shape.lineTo(start, r)
  for (let step = 1; step <= steps; step++) {
    const angle = Math.PI + (step / steps) * (Math.PI / 2)
    shape.lineTo(start + r + Math.cos(angle) * r, r + Math.sin(angle) * r)
  }
  shape.lineTo(end, 0)
  shape.lineTo(end, t)
  shape.lineTo(start + r, t)
  for (let step = 1; step <= steps; step++) {
    const angle = Math.PI * 1.5 - (step / steps) * (Math.PI / 2)
    shape.lineTo(start + r + Math.cos(angle) * (r - t), r + Math.sin(angle) * (r - t))
  }
  shape.lineTo(start + t, top)
  shape.closePath()
  return shape
}

// Every part made once, for every copy
const sheet = extrudeLow(sheetProfile(), SHEET.width, 0).rotateY(-Math.PI / 2)
/** The two stands: a round foot and a pole each. */
const stands = merged(
  [-1, 1].flatMap((side) => [
    roundedCylinder(STAND.foot, STAND.foot, 0.04, 0.015, 16).translate(side * STAND.x, 0, STAND.z),
    rod(STAND.pole, ROLLER.y, 8).translate(side * STAND.x, ROLLER.y / 2 + 0.02, STAND.z),
  ]),
)
/** The roller and the knobs on the stands' heads. */
const roller = merged([
  rodX(ROLLER.radius, 2 * STAND.x, 12).translate(0, ROLLER.y, STAND.z),
  ...[-1, 1].map((side) => ball(0.055, 10).translate(side * STAND.x, ROLLER.y, STAND.z)),
])

export function OfficeBackdrop(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={sheet} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={stands} material={toy('steel')} castShadow receiveShadow />
      <mesh geometry={roller} material={toy('orange')} castShadow />
    </group>
  )
}
