import type { GroupProps } from '@react-three/fiber'
import { Shape } from 'three'
import { disc, extrudeLow } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { merged, placed } from './parts'

// OF-PLT-01 · plant: a round cream pot with an orange dot on its front, and
// nine long pointed leaves springing out of it, the inner ones upright and
// bright, the outer ones leaning out and darker. Lumps would read as a bush,
// not as the sheet's long leaves, so each leaf is one flat, broad leaf shape. As large as the potted plant it is to replace.
const POT = { radius: 0.15, foot: 0.125, height: 0.24 } as const
const SIDES = 16

/** A leaf one long, its stalk on the origin, pointing up (y), flat in x-y. */
function leafShape() {
  const shape = new Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(0.22, 0.2, 0.2, 0.68, 0, 1)
  shape.bezierCurveTo(-0.2, 0.68, -0.22, 0.2, 0, 0)
  return shape
}
const leaf = extrudeLow(leafShape(), 0.01, 0)

/** Each leaf: which way it leans (about y, 0 to the front), how far it leans over, how long it is, and whether it is in the bright green. */
const LEAVES: readonly (readonly [number, number, number, boolean])[] = [
  [90, 50, 0.44, false],
  [-90, 50, 0.44, false],
  [150, 40, 0.42, false],
  [-150, 40, 0.42, false],
  [55, 32, 0.46, true],
  [-55, 32, 0.46, true],
  [0, 36, 0.4, true],
  [180, 18, 0.46, true],
  [20, 12, 0.48, true],
]
const degrees = Math.PI / 180

/** The leaves of one green, each from a little out from the middle of the soil. */
const leaves = (bright: boolean) =>
  merged(
    LEAVES.filter(([, , , light]) => light === bright).map(([yaw, lean, length], index) =>
      // Each turned about its own middle first, so that it shows its face, not its edge, from the sides
      placed(leaf.clone().rotateY((index % 2 ? -1 : 1) * 40 * degrees), {
        at: [Math.sin(yaw * degrees) * 0.03, POT.height - 0.03, Math.cos(yaw * degrees) * 0.03],
        turn: [lean * degrees, yaw * degrees, 0],
        size: [length, length, 1],
        order: 'YXZ',
      }),
    ),
  )

const pot = roundedCylinder(POT.radius, POT.foot, POT.height, 0.04, SIDES)
// The soil, just showing at the top of the pot
const soil = placed(extrudeLow(disc(POT.radius - 0.02, 12), 0.01, 0), { at: [0, POT.height, 0], turn: [-Math.PI / 2, 0, 0] })
// The dot on the pot's front
const dot = placed(extrudeLow(disc(0.03, 10), 0.006, 0), { at: [0, 0.12, (POT.radius + POT.foot) / 2 + 0.002] })
const bright = leaves(true)
const dark = leaves(false)

export function Plant(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={pot} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={soil} material={toy('soil')} />
      <mesh geometry={dot} material={toy('orange')} />
      <mesh geometry={bright} material={toy('leaf')} castShadow />
      <mesh geometry={dark} material={toy('leafDark')} castShadow />
    </group>
  )
}
