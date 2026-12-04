import type { GroupProps } from '@react-three/fiber'
import { TorusGeometry } from 'three'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { ball, merged, rod, rodX } from './parts'

// OF-CST-01 · coat stand: a thin steel pole on a low round cream foot, an orange ball on its head and
// two tiers of four hooks below it (to the front, back and sides, one tier over the other), each hook
// a short steel arm out from the pole that curls up into an orange ball.
const HEIGHT = 1.62
const FOOT = { radius: 0.23, height: 0.085 } as const
const POLE = 0.022
const HOOK = { reach: 0.12, curl: 0.085, rod: 0.011, ball: 0.034 } as const
/** The heights of the two tiers; each has a hook to the front, back, left and right, the lower under the upper. */
const TIERS = [1.38, 1.16] as const

/** A hook pointing along +x from the pole at height 0: an arm out, a quarter curl up, its ball on its end. */
function hookParts() {
  const arm = rodX(HOOK.rod, HOOK.reach, 6).translate(HOOK.reach / 2, 0, 0)
  // A quarter of a ring from straight out to straight up: its start on the arm's end
  const curl = new TorusGeometry(HOOK.curl, HOOK.rod, 6, 4, Math.PI / 2).rotateZ(-Math.PI / 2).translate(HOOK.reach, HOOK.curl, 0)
  const tip = ball(HOOK.ball, 8).translate(HOOK.reach + HOOK.curl, HOOK.curl + HOOK.ball * 0.6, 0)
  return { steel: [arm, curl], orange: tip }
}

/** Every hook of both tiers, turned to its place round the pole. */
const hooks = TIERS.flatMap((y) =>
  [0, 1, 2, 3].map((quarter) => {
    const angle = (quarter * Math.PI) / 2
    const { steel, orange } = hookParts()
    const place = <T extends { rotateY(a: number): T; translate(x: number, y: number, z: number): T }>(part: T) => part.rotateY(angle).translate(0, y, 0)
    return { steel: steel.map(place), orange: place(orange) }
  }),
)

// Every part made once, for every copy
const foot = roundedCylinder(FOOT.radius, FOOT.radius, FOOT.height, 0.025, 20)
const steel = merged([rod(POLE, HEIGHT - 0.06 - FOOT.height, 8).translate(0, (HEIGHT - 0.06 + FOOT.height) / 2, 0), ...hooks.flatMap(({ steel }) => steel)])
const orange = merged([ball(0.045, 12).translate(0, HEIGHT - 0.045, 0), ...hooks.map(({ orange }) => orange)])

export function OfficeCoatStand(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={foot} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={steel} material={toy('steel')} castShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
    </group>
  )
}
