// The lift that stands on every floor's landing, after the owner's picture.
import { RoundedBox } from '@react-three/drei'
import { useFrame, type GroupProps } from '@react-three/fiber'
import { useRef } from 'react'
import { Shape, type Group, type Mesh } from 'three'
import { MAX_STEP } from '../../character/playback'
import { useSettings } from '../../store/settings'
import { tokens } from '../../theme/tokens'
import { useDrawOnChange, useKeepDrawing } from '../demand'
import { extrudeRounded, roundedFrameShape } from '../geometry'
import { chrome, glossy, silver } from '../materials'
import { LIFT } from './shellSpec'

const { box: BOX, door: DOOR } = LIFT
/** The chrome edge round the door: a frame of which the bottom bar is sunk into the floor, so that an arch is what shows. */
const DOOR_EDGE = 0.045
const EDGE_SUNK = 0.16
const doorEdgeGeometry = extrudeRounded(
  roundedFrameShape(DOOR.width + DOOR_EDGE * 2, DOOR.height + DOOR_EDGE + EDGE_SUNK, 0.14, DOOR_EDGE),
  0.08,
  0.02,
).translate(0, (DOOR.height + DOOR_EDGE - EDGE_SUNK) / 2, 0)
/** The arrow of the display: a small triangle that points up. */
const arrow = new Shape()
arrow.moveTo(-0.045, -0.03)
arrow.lineTo(0.045, -0.03)
arrow.lineTo(0, 0.04)
arrow.closePath()
const arrowGeometry = extrudeRounded(arrow, 0.012, 0.003)
const buttonGeometry = extrudeRounded(roundedFrameShape(0.11, 0.11, 0.055, 0.03), 0.03, 0.01)
/** How long (s) the doors take to open all the way, or to close. */
const DOOR_SLIDE = 0.45

/**
 * Puts the two door leaves as far apart as `open` says (0 shut, 1 open): each
 * slides away from the middle into the wall beside the door, which is drawn
 * as the leaf narrowing towards its outer edge. The dark inside shows only
 * while they are apart: behind shut doors it would show as a seam between them.
 */
function setLeaves(leaves: (Group | null)[], inside: Mesh | null, open: number) {
  if (inside) inside.visible = open > 0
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
 * The lift: a cream box with round shoulders, its steel doors in a chrome
 * edge, a display with an arrow over them and a ring of a button beside them.
 * `open` (0 shut, the default, to 1 open) is how far apart the doors are to
 * be: they slide there, at once with reduced motion; behind them it is dark.
 * The canvas draws while they slide, from the frame `open` changes in.
 * Origin: the middle of its footprint on the floor; its door faces +z.
 */
export function Lift({ open = 0, ...props }: GroupProps & { open?: number }) {
  const front = BOX.depth / 2
  const leaves = useRef<(Group | null)[]>([null, null])
  const inside = useRef<Mesh | null>(null)
  /** How far apart the doors are now. */
  const shown = useRef(0)
  const target = Math.min(1, Math.max(0, open))
  const take = (index: number, leaf: Group | null) => {
    leaves.current[index] = leaf
    setLeaves(leaves.current, inside.current, shown.current)
  }
  useFrame((_, delta) => {
    if (shown.current === target) return
    // The first frame after a still canvas comes late: the doors slide on from where they stood, not all the way at once.
    const step = useSettings.getState().reduceMotion ? 1 : Math.min(delta, MAX_STEP) / DOOR_SLIDE
    shown.current = shown.current < target ? Math.min(target, shown.current + step) : Math.max(target, shown.current - step)
    setLeaves(leaves.current, inside.current, shown.current)
  })
  useDrawOnChange(target)
  useKeepDrawing(() => shown.current !== target)
  return (
    <group {...props}>
      <RoundedBox args={[BOX.width, BOX.height, BOX.depth]} radius={0.24} smoothness={8} material={glossy(tokens.cream)} position={[0, BOX.height / 2 - 0.12, 0]} castShadow receiveShadow />
      <mesh geometry={doorEdgeGeometry} material={chrome} position={[0, 0, front]} />
      {/* The inside of the lift, seen between the doors as they open. */}
      <mesh ref={inside} visible={false} material={glossy(tokens.black)} position={[0, DOOR.height / 2, front + 0.006]}>
        <planeGeometry args={[DOOR.width, DOOR.height]} />
      </mesh>
      {[0, 1].map((index) => (
        // A leaf is drawn from its middle; its group is put where the leaf is (see `setLeaves`).
        <group key={index} ref={(leaf) => take(index, leaf)}>
          <RoundedBox args={[DOOR.width / 2 - 0.006, DOOR.height, 0.03]} radius={0.008} smoothness={2} material={silver} position={[0, DOOR.height / 2, front + 0.012]} />
        </group>
      ))}
      <RoundedBox args={[0.3, 0.12, 0.03]} radius={0.05} smoothness={4} material={glossy(tokens.black)} position={[0, DOOR.height + 0.21, front + 0.006]} />
      <mesh geometry={arrowGeometry} material={glossy(tokens.orange)} position={[0, DOOR.height + 0.208, front + 0.024]} />
      <mesh geometry={buttonGeometry} material={glossy(tokens.orange)} position={[DOOR.width / 2 + DOOR_EDGE + 0.17, 1, front + 0.012]} />
    </group>
  )
}
