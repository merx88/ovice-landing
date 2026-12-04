import { RoundedBox } from '@react-three/drei'
import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, CapsuleGeometry, Shape } from 'three'
import { extrudeRounded, roundedCylinder, roundedRectShape } from '../geometry'
import { bandedToy, toy } from '../retro/materials'

// 27 · elevator: a tall cream cabinet with a softly rounded top, two pink
// stripes running round its head, a teal pill of a floor indicator with three
// orange bars over a doorway of two royal-blue leaves, an orange call button
// with a white arrow on the right jamb, and a teal plinth under the jambs and
// round the sides and back, with a teal threshold. `open` (0 closed … 1 open)
// slides the leaves apart into the jambs, showing the car inside.
export const ELEVATOR = { width: 1.71, height: 2.2, depth: 1.0 } as const
const { width: W, height: H, depth: D } = ELEVATOR
const FRONT = D / 2
const BOTTOM = 0.25
const TOP_RADIUS = 0.26
const FRAME_DEPTH = 0.22
const DOOR = { width: 1.08, top: 1.7, radius: 0.07 }
const PLINTH = 0.27
const STRIPES = [
  { from: 1.85, to: 1.9 },
  { from: 1.945, to: 1.995 },
]

/** The cabinet seen from the front, standing on y = BOTTOM: rounded top corners and the doorway cut up into it. */
function outline(): Shape {
  const s = new Shape()
  const w = W / 2
  s.moveTo(-w, BOTTOM)
  const d = DOOR.width / 2
  const r = DOOR.radius
  s.lineTo(-d, BOTTOM)
  s.lineTo(-d, DOOR.top - r)
  s.quadraticCurveTo(-d, DOOR.top, -d + r, DOOR.top)
  s.lineTo(d - r, DOOR.top)
  s.quadraticCurveTo(d, DOOR.top, d, DOOR.top - r)
  s.lineTo(d, BOTTOM)
  s.lineTo(w, BOTTOM)
  s.lineTo(w, H - TOP_RADIUS)
  s.absarc(w - TOP_RADIUS, H - TOP_RADIUS, TOP_RADIUS, 0, Math.PI / 2, false)
  s.lineTo(-w + TOP_RADIUS, H)
  s.absarc(-w + TOP_RADIUS, H - TOP_RADIUS, TOP_RADIUS, Math.PI / 2, Math.PI, false)
  s.lineTo(-w, BOTTOM)
  return s
}

/** An upward-pointing triangle with rounded tips, for the call button. */
function arrowShape(size: number): Shape {
  const s = new Shape()
  s.moveTo(-size, -size * 0.7)
  s.lineTo(size, -size * 0.7)
  s.lineTo(0, size * 0.85)
  s.lineTo(-size, -size * 0.7)
  return s
}

const cabinet = extrudeRounded(outline(), D, 0.075)
const filler = new BoxGeometry(DOOR.width, DOOR.top - BOTTOM - 0.01, D - FRAME_DEPTH - 0.002)
filler.translate(0, (DOOR.top - BOTTOM - 0.01) / 2, 0)
const indicator = extrudeRounded(roundedRectShape(0.62, 0.275, 0.1375), 0.07, 0.025)
const shortBar = new CapsuleGeometry(0.031, 0.1, 3, 8)
const tallBar = new CapsuleGeometry(0.031, 0.15, 3, 8)
const button = roundedCylinder(0.1, 0.1, 0.05, 0.02, 40)
button.rotateX(Math.PI / 2)
const arrow = extrudeRounded(arrowShape(0.036), 0.02, 0.006)

const body = bandedToy(
  'cream',
  STRIPES.map(({ from, to }) => ({ color: 'rose' as const, from, to })),
)
const teal = toy('jade')
const orange = toy('orange')
const leaf = toy('royalBlue')

/** Each leaf's width, closed: half the doorway and a little more, its edge tucked into the jamb. */
const LEAF = { width: DOOR.width / 2 + 0.035, height: DOOR.top - 0.06 + 0.035, depth: 0.045, z: FRONT - 0.12 }

export interface ElevatorProps extends GroupProps {
  /** How far the doors are open: 0 closed … 1 open. */
  open?: number
}

export function Elevator({ open = 0, ...props }: ElevatorProps) {
  const travel = Math.min(Math.max(open, 0), 1) * (DOOR.width / 2 - 0.005)
  // Each leaf slides into its jamb from its outer edge, so only the part still in the doorway is drawn.
  const leafWidth = LEAF.width - travel
  return (
    <group {...props}>
      <mesh geometry={cabinet} material={body} castShadow receiveShadow />
      {/* the doorway runs through the cabinet: filled behind the car */}
      <mesh geometry={filler} material={toy('cream')} position={[0, BOTTOM, (FRONT - FRAME_DEPTH - D / 2 + 0.002) / 2]} />
      {/* the car: its back wall and floor, seen when the doors open */}
      <RoundedBox args={[DOOR.width + 0.04, DOOR.top - 0.03, 0.02]} radius={0.008} smoothness={2} position={[0, (DOOR.top + 0.03) / 2, FRONT - FRAME_DEPTH + 0.005]} material={toy('creamShade')} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (LEAF.width + 0.006), 0.06, LEAF.z]}>
          <RoundedBox
            args={[leafWidth, LEAF.height, LEAF.depth]}
            radius={0.012}
            smoothness={3}
            position={[-side * (leafWidth / 2), LEAF.height / 2, 0]}
            material={leaf}
            castShadow
            receiveShadow
          />
        </group>
      ))}
      {/* plinth: round the sides and back, and a block under each jamb, with the threshold between */}
      <RoundedBox args={[W + 0.04, PLINTH, D - FRAME_DEPTH + 0.04]} radius={0.05} smoothness={4} position={[0, PLINTH / 2, -FRAME_DEPTH / 2]} material={teal} castShadow receiveShadow />
      {[-1, 1].map((side) => (
        <RoundedBox
          key={side}
          args={[(W - DOOR.width) / 2 + 0.02, PLINTH, FRAME_DEPTH + 0.08]}
          radius={0.05}
          smoothness={4}
          position={[side * ((W + DOOR.width) / 4 + 0.01), PLINTH / 2, FRONT - FRAME_DEPTH / 2 - 0.01]}
          material={teal}
          castShadow
          receiveShadow
        />
      ))}
      <RoundedBox args={[DOOR.width + 0.02, 0.06, FRAME_DEPTH + 0.02]} radius={0.02} smoothness={3} position={[0, 0.03, FRONT - FRAME_DEPTH / 2 - 0.01]} material={teal} receiveShadow />
      {/* the floor indicator over the door */}
      <group position={[0, 1.96, FRONT]}>
        <mesh geometry={indicator} material={teal} castShadow />
        <mesh geometry={tallBar} material={orange} position={[0, 0.006, 0.035]} castShadow />
        {[-1, 1].map((side) => (
          <mesh key={side} geometry={shortBar} material={orange} position={[side * 0.088, -0.019, 0.035]} castShadow />
        ))}
      </group>
      {/* the call button */}
      <group position={[0.685, 1.05, FRONT]}>
        <mesh geometry={button} material={orange} position-z={-0.005} castShadow />
        <mesh geometry={arrow} material={toy('white')} position-z={0.05} />
      </group>
    </group>
  )
}
