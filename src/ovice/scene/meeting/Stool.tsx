import type { GroupProps } from '@react-three/fiber'
import { CapsuleGeometry, Quaternion, Vector3 } from 'three'
import { tokens } from '../../theme/tokens'
import { roundedCylinder } from '../geometry'
import { glossy } from '../materials'
import { STOOL } from './layout'

const { seatHeight: SEAT_HEIGHT, seatRadius: SEAT_RADIUS, seatThickness: SEAT_THICKNESS } = STOOL
const LEGS = 3
/**
 * A leg is a fat round peg that leans outwards: how thick it is, and how far
 * from the stool's axis its top (under the seat) and its foot are.
 */
const LEG = { radius: 0.06, top: 0.075, foot: 0.185 } as const
/** How far from its axis a stool reaches on the floor: to the outside of its feet. */
export const STOOL_REACH = LEG.foot + LEG.radius
/** The legs reach this far up into the seat, so that no gap shows between them. */
const LEG_INTO_SEAT = 0.03

const seatGeometry = roundedCylinder(SEAT_RADIUS, SEAT_RADIUS * 0.97, SEAT_THICKNESS, 0.038, 40)

/** One leg: a capsule from under the seat down to the floor, leaning out along +x. */
function legGeometry() {
  const top = new Vector3(LEG.top, SEAT_HEIGHT - SEAT_THICKNESS + LEG_INTO_SEAT - LEG.radius, 0)
  const foot = new Vector3(LEG.foot, LEG.radius, 0)
  const along = foot.clone().sub(top)
  const geometry = new CapsuleGeometry(LEG.radius, along.length(), 8, 20)
  // The capsule stands along y: turned onto the way from top to foot, and moved to between them.
  geometry.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), along.clone().normalize()))
  const middle = top.clone().add(foot).multiplyScalar(0.5)
  geometry.translate(middle.x, middle.y, middle.z)
  return geometry
}
const leg = legGeometry()

/** An orange stool: a thick round seat on three round legs that lean outwards. Origin: the middle of its footprint on the floor. */
export function Stool(props: GroupProps) {
  const orange = glossy(tokens.orange)
  return (
    <group {...props}>
      <mesh geometry={seatGeometry} material={orange} position={[0, SEAT_HEIGHT - SEAT_THICKNESS, 0]} castShadow receiveShadow />
      {Array.from({ length: LEGS }, (_, index) => (
        // One leg points at the front, as in the owner's picture.
        <mesh key={index} geometry={leg} material={orange} rotation={[0, -Math.PI / 2 + (index / LEGS) * Math.PI * 2, 0]} castShadow receiveShadow />
      ))}
    </group>
  )
}
