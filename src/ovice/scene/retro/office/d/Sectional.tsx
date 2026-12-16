import type { GroupProps } from '@react-three/fiber'
import { Shape } from 'three'
import { blockLow } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { merged, pad } from './parts'

// OF-SOF-01 · sectional: a soft cream sofa of three seats with a chaise at
// its right reaching forward, a rolled back along its whole length, a fat arm
// at the left and a lower arm along the chaise's right side, two orange
// pillows against the back over the left seats, and an orange plinth just
// above the floor. Its seats are as high (0.495 m) and as deep from the back
// (0.66 m) as the sofa it is to replace, and its outline is that sofa's.
const SIZE = { width: 3.46, depth: 1.71, top: 0.86 } as const
const LEFT = -SIZE.width / 2
const RIGHT = SIZE.width / 2
const REAR = -SIZE.depth / 2
const FRONT = SIZE.depth / 2
/** The back's thickness, the seats' top and depth, the arms' top. */
const BACK = 0.28
const SEAT = { top: 0.495, depth: 0.66, from: 0.08 } as const
const ARM = { top: 0.7, left: 0.35, right: 0.28, rightFront: 0.4 } as const
/** Where the three seats end and the chaise begins. */
const CHAISE = 0.87
const PLINTH = { height: 0.09, inset: 0.04 } as const

const seatsLeft = LEFT + ARM.left
const seatWidth = (CHAISE - seatsLeft) / 3
const seatZ = REAR + BACK + SEAT.depth / 2

/** The plinth: an L under the seats and the chaise, set in a little from the sofa's outline (x across, y to the back). */
function plinthOutline(): Shape {
  const [l, r, back, front, seatsFront] = [
    LEFT + PLINTH.inset,
    RIGHT - PLINTH.inset,
    -(REAR + PLINTH.inset),
    -(FRONT - PLINTH.inset),
    -(REAR + BACK + SEAT.depth - PLINTH.inset),
  ]
  const shape = new Shape()
  shape.moveTo(l, back)
  shape.lineTo(l, seatsFront)
  shape.lineTo(CHAISE, seatsFront)
  shape.lineTo(CHAISE, front)
  shape.lineTo(r, front)
  shape.lineTo(r, back)
  shape.lineTo(l, back)
  return shape
}

const cream = merged([
  // The rolled back, the whole length of the sofa
  pad(SIZE.width, BACK, SIZE.top - PLINTH.height, 0.13, 0.08, 0, REAR + BACK / 2, PLINTH.height),
  // The fat arm at the left
  pad(ARM.left, BACK + SEAT.depth + 0.02, ARM.top - PLINTH.height, 0.16, 0.08, LEFT + ARM.left / 2, REAR + (BACK + SEAT.depth + 0.02) / 2, PLINTH.height),
  // The lower arm along the chaise's right side
  pad(ARM.right, ARM.rightFront - REAR, ARM.top - PLINTH.height, 0.13, 0.08, RIGHT - ARM.right / 2, (REAR + ARM.rightFront) / 2, PLINTH.height),
  // The three seat cushions
  ...[0, 1, 2].map((seat) => pad(seatWidth - 0.012, SEAT.depth, SEAT.top - SEAT.from, 0.07, 0.05, seatsLeft + seatWidth * (seat + 0.5), seatZ, SEAT.from)),
  // The chaise's long cushion
  pad(RIGHT - CHAISE - 0.006, FRONT - REAR - BACK, SEAT.top - SEAT.from, 0.1, 0.05, (CHAISE + RIGHT) / 2 + 0.003, (REAR + BACK + FRONT) / 2, SEAT.from),
])

const orange = merged([
  // The plinth just above the floor
  blockLow(plinthOutline(), 0, PLINTH.height, 0.02),
  // Two pillows leaning on the back, over the left and middle seats
  ...[0, 1].map((seat) => pad(0.48, 0.14, 0.2, 0.07, 0.05, seatsLeft + seatWidth * (seat + 0.5), REAR + BACK + 0.05, 0.63)),
])

export function Sectional(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow receiveShadow />
    </group>
  )
}
