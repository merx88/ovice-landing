import type { GroupProps } from '@react-three/fiber'
import { LatheGeometry, Vector2 } from 'three'
import { roundedCylinder } from '../../../geometry'
import { toy } from '../../materials'
import { merged, placed } from './parts'

// OF-STL-01 · stool: a thick round orange seat on three fat orange legs that
// splay out to round feet, one to the front and two behind. All orange. Its
// seat is as high (0.41 m) as the stool's it is to replace.
const SEAT = { top: 0.41, radius: 0.215, height: 0.105 } as const
const LEG = { length: 0.34, foot: 0.068, top: 0.05, lean: 20 * (Math.PI / 180), out: 0.24 } as const

/** A leg standing on its round foot, a little narrower at its top. */
function legProfile() {
  const points = [new Vector2(0, 0)]
  for (let step = 1; step <= 3; step++) {
    const angle = -Math.PI / 2 + (step / 3) * (Math.PI / 2)
    points.push(new Vector2(Math.cos(angle) * LEG.foot, LEG.foot + Math.sin(angle) * LEG.foot))
  }
  points.push(new Vector2(LEG.top, LEG.length), new Vector2(0, LEG.length))
  return points
}
const leg = new LatheGeometry(legProfile(), 10)

const stool = merged([
  roundedCylinder(SEAT.radius, SEAT.radius - 0.008, SEAT.height, 0.03, 16).translate(0, SEAT.top - SEAT.height, 0),
  // Each leg's foot out on the floor, its top leaning in under the seat
  ...[0, 120, 240].map((degrees) => {
    const yaw = degrees * (Math.PI / 180)
    return placed(leg, { at: [Math.sin(yaw) * LEG.out, 0, Math.cos(yaw) * LEG.out], turn: [-LEG.lean, yaw, 0], order: 'YXZ' })
  }),
])

export function Stool(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={stool} material={toy('orange')} castShadow receiveShadow />
    </group>
  )
}
