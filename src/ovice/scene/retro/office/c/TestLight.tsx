import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry } from 'three'
import { roundedCylinder } from '../../../geometry'
import { glow, toy } from '../../materials'
import { extrudeLow, roundTop } from '../../../city/buildings/low'
import { merged, rodZ } from './parts'

// OF-LGT-01 · test light: a stack of three round lamps (red on top under a domed cap, amber, green)
// with thin cream rings between them, set before a cream spine with a rounded top, on a round
// cream foot with two glowing orange dots at its front. Each lamp (`lampRed`, `lampAmber`,
// `lampGreen`) is its own mesh, for the state to light one of them.
const FOOT = { radius: 0.11, height: 0.07 } as const
const LAMP = { radius: 0.066, height: 0.13, ring: 0.012, z: 0.018 } as const
const lampY = (index: number) => FOOT.height + 0.006 + index * (LAMP.height + LAMP.ring)
const TOP = lampY(3) - LAMP.ring

// Every part made once, for every copy
const foot = roundedCylinder(FOOT.radius, FOOT.radius, FOOT.height, 0.009, 12)
const dots = merged([-0.025, 0.025].map((x) => rodZ(0.014, 0.01, 8).translate(x, FOOT.height / 2, FOOT.radius - 0.002)))
const spine = extrudeLow(roundTop(0.135, TOP - FOOT.height + 0.005, 0.06, 3), 0.07, 0.012).translate(0, FOOT.height, -0.04)
/** The lower lamps: their ends are hidden by the foot, the rings and the lamp above, so only their sides are drawn. */
const lamp = new CylinderGeometry(LAMP.radius, LAMP.radius, LAMP.height, 12, 1, true).translate(0, LAMP.height / 2, 0)
const topLamp = roundedCylinder(LAMP.radius, LAMP.radius, LAMP.height, 0.029, 10)
const rings = merged(
  [1, 2].map((index) =>
    roundedCylinder(LAMP.radius + 0.006, LAMP.radius + 0.006, LAMP.ring, 0.004, 12).translate(0, lampY(index) - LAMP.ring, LAMP.z),
  ),
)

/** How bright a lamp is when it is lit, and when it is not. */
const LIT = 0.9
const DIM = 0.12

/** The test light: its red lamp lit when the tests fail, its green when they pass, none when nothing has run. */
export function OfficeTestLight({ state = 'off', ...props }: GroupProps & { state?: 'red' | 'green' | 'off' }) {
  return (
    <group {...props}>
      <mesh geometry={foot} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={dots} material={glow('orange', 0.8)} />
      <mesh geometry={spine} material={toy('cream')} castShadow />
      <mesh name="lampGreen" geometry={lamp} material={glow('signalGreen', state === 'green' ? LIT : DIM)} position={[0, lampY(0), LAMP.z]} castShadow />
      <mesh name="lampAmber" geometry={lamp} material={glow('signalAmber', DIM)} position={[0, lampY(1), LAMP.z]} castShadow />
      <mesh name="lampRed" geometry={topLamp} material={glow('signalRed', state === 'red' ? LIT : DIM)} position={[0, lampY(2), LAMP.z]} castShadow />
      <mesh geometry={rings} material={toy('cream')} />
    </group>
  )
}
