// The lift that stands on every floor's landing, after the owner's picture.
import { RoundedBox } from '@react-three/drei'
import { useFrame, type GroupProps } from '@react-three/fiber'
import { useRef } from 'react'
import { CylinderGeometry, Shape, type Group } from 'three'
import { MAX_STEP } from '../../character/playback'
import { useSettings } from '../../store/settings'
import { useDrawOnChange, useKeepDrawing } from '../demand'
import { extrudeRounded, roundedFrameShape } from '../geometry'
import { glossy } from '../materials'
import { LIFT } from './shellSpec'

const { box: BOX, door: DOOR } = LIFT
/** The colours of the owner's sheet: a dark grey base and cap, an orange band and door surround, a cream body, blue-grey doors. */
const COLOUR = {
  dark: '#5E5D5F',
  panel: '#3F3E42',
  orange: '#F5821F',
  body: '#F0E2D2',
  side: '#DCCBBA',
  door: '#7F93A0',
  inside: '#3A4048',
  arrow: '#F7C34A',
  green: '#93C24A',
  yellow: '#F7C94E',
} as const
/** Heights: the dark base, the cream body over it, the orange band and the dark cap on top. */
const BASE = 0.26
const BAND = { from: 2.0, to: 2.05 } as const
const CAP = BOX.height - BAND.to
/** The orange surround of the door: a frame, its bottom bar sunk into the floor, so that an arch is what shows. */
const SURROUND = { wall: 0.12, round: 0.16, sunk: 0.2 } as const
const surroundGeometry = extrudeRounded(
  roundedFrameShape(DOOR.width + SURROUND.wall * 2, DOOR.height + SURROUND.wall + SURROUND.sunk, SURROUND.round, SURROUND.wall),
  0.06,
  0.02,
).translate(0, (DOOR.height + SURROUND.wall - SURROUND.sunk) / 2, 0)
/** The arrow of the display: a small triangle that points up. */
const arrow = new Shape()
arrow.moveTo(-0.06, -0.04)
arrow.lineTo(0.06, -0.04)
arrow.lineTo(0, 0.055)
arrow.closePath()
const arrowGeometry = extrudeRounded(arrow, 0.012, 0.003)
/** A round button of the call panel, facing the front. */
const buttonGeometry = new CylinderGeometry(0.04, 0.04, 0.025, 14).rotateX(Math.PI / 2)
/** How long (s) the doors take to open all the way, or to close. */
const DOOR_SLIDE = 0.45

/**
 * Puts the two door leaves as far apart as `open` says (0 shut, 1 open): each
 * slides away from the middle into the wall beside the door, which is drawn
 * as the leaf narrowing towards its outer edge. The dark inside behind them
 * shows as a thin seam where they meet, and as the car while they are apart.
 */
function setLeaves(leaves: (Group | null)[], open: number) {
  leaves.forEach((leaf, index) => {
    if (!leaf) return
    const side = index === 0 ? -1 : 1
    const shut = 1 - open
    leaf.visible = shut > 0
    leaf.scale.x = Math.max(shut, 1e-3)
    leaf.position.x = side * (DOOR.width / 2) * (1 - shut / 2)
  })
}

/**
 * The lift's body, after the owner's sheet: a cream body on a dark grey base
 * under a dark grey cap, an orange band round its top, an orange surround with
 * the dark inside of the car in it, a display with a yellow arrow over it on
 * the cap, and a call panel of a green and a yellow button beside it. It never
 * moves: a floor draws it merged with its other still things (`FloorBody`).
 * Origin: the middle of its footprint on the floor; its door faces +z.
 */
export function LiftBody(props: GroupProps) {
  const front = BOX.depth / 2
  return (
    <group {...props}>
      {/* The dark base, the cream body over it, the orange band round its top and the dark cap */}
      <RoundedBox
        args={[BOX.width, BASE, BOX.depth]}
        radius={0.07}
        smoothness={3}
        material={glossy(COLOUR.dark)}
        position={[0, BASE / 2, 0]}
        castShadow
        receiveShadow
      />
      <RoundedBox
        args={[BOX.width - 0.05, BAND.from - BASE + 0.02, BOX.depth - 0.05]}
        radius={0.05}
        smoothness={3}
        material={glossy(COLOUR.body)}
        position={[0, (BASE + BAND.from) / 2, 0]}
        castShadow
        receiveShadow
      />
      <RoundedBox
        args={[BOX.width + 0.01, BAND.to - BAND.from, BOX.depth + 0.01]}
        radius={0.02}
        smoothness={2}
        material={glossy(COLOUR.orange)}
        position={[0, (BAND.from + BAND.to) / 2, 0]}
      />
      <RoundedBox
        args={[BOX.width, CAP, BOX.depth]}
        radius={0.1}
        smoothness={3}
        material={glossy(COLOUR.dark)}
        position={[0, BAND.to + CAP / 2, 0]}
        castShadow
        receiveShadow
      />
      {/* A panel let into each side */}
      {[-1, 1].map((side) => (
        <RoundedBox
          key={side}
          args={[0.02, 1.35, BOX.depth - 0.4]}
          radius={0.008}
          smoothness={2}
          material={glossy(COLOUR.side)}
          position={[side * (BOX.width / 2 - 0.02), (BASE + BAND.from) / 2, 0]}
        />
      ))}
      {/* The orange surround of the door */}
      <mesh geometry={surroundGeometry} material={glossy(COLOUR.orange)} position={[0, 0, front]} />
      {/* The inside of the lift, dark between the doors: a thin line where they meet, the car as they open */}
      <mesh material={glossy(COLOUR.inside)} position={[0, DOOR.height / 2, front + 0.006]}>
        <planeGeometry args={[DOOR.width, DOOR.height]} />
      </mesh>
      {/* The display on the cap over the door, its yellow arrow pointing up */}
      <RoundedBox args={[0.5, 0.16, 0.03]} radius={0.04} smoothness={3} material={glossy(COLOUR.panel)} position={[0, BAND.to + CAP / 2, front + 0.01]} />
      <mesh geometry={arrowGeometry} material={glossy(COLOUR.arrow)} position={[0, BAND.to + CAP / 2, front + 0.028]} />
      {/* The call panel beside the door: a green button over a yellow one */}
      <group position={[DOOR.width / 2 + SURROUND.wall + 0.16, 1.15, front]}>
        <RoundedBox args={[0.14, 0.27, 0.04]} radius={0.04} smoothness={3} material={glossy(COLOUR.panel)} position={[0, 0, 0.01]} />
        <mesh geometry={buttonGeometry} material={glossy(COLOUR.green)} position={[0, 0.055, 0.035]} />
        <mesh geometry={buttonGeometry} material={glossy(COLOUR.yellow)} position={[0, -0.055, 0.035]} />
      </group>
    </group>
  )
}

/**
 * The lift's blue-grey doors, at the lift's origin. `open` (0 shut, the
 * default, to 1 open) is how far apart they are to be: they slide there, at
 * once with reduced motion. The canvas draws while they slide, from the frame
 * `open` changes in.
 */
export function LiftDoors({ open = 0, ...props }: GroupProps & { open?: number }) {
  const front = BOX.depth / 2
  const leaves = useRef<(Group | null)[]>([null, null])
  /** How far apart the doors are now. */
  const shown = useRef(0)
  const target = Math.min(1, Math.max(0, open))
  const take = (index: number, leaf: Group | null) => {
    leaves.current[index] = leaf
    setLeaves(leaves.current, shown.current)
  }
  useFrame((_, delta) => {
    if (shown.current === target) return
    // The first frame after a still canvas comes late: the doors slide on from where they stood, not all the way at once.
    const step = useSettings.getState().reduceMotion ? 1 : Math.min(delta, MAX_STEP) / DOOR_SLIDE
    shown.current = shown.current < target ? Math.min(target, shown.current + step) : Math.max(target, shown.current - step)
    setLeaves(leaves.current, shown.current)
  })
  useDrawOnChange(target)
  useKeepDrawing(() => shown.current !== target)
  return (
    <group {...props}>
      {[0, 1].map((index) => (
        // A leaf is drawn from its middle; its group is put where the leaf is (see `setLeaves`).
        <group key={index} ref={(leaf) => take(index, leaf)}>
          <RoundedBox
            args={[DOOR.width / 2 - 0.008, DOOR.height, 0.03]}
            radius={0.008}
            smoothness={2}
            material={glossy(COLOUR.door)}
            position={[0, DOOR.height / 2, front + 0.012]}
          />
        </group>
      ))}
    </group>
  )
}

/** The whole lift, its body and its doors, `open` as `LiftDoors` takes it. */
export function Lift({ open, ...props }: GroupProps & { open?: number }) {
  return (
    <group {...props}>
      <LiftBody />
      <LiftDoors open={open} />
    </group>
  )
}
