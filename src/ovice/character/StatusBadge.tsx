import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { useAmbientDrawing, useDrawOnChange, useKeepDrawing } from '../scene/demand'
import { matte } from '../scene/materials'
import { useSettings } from '../store/settings'
import { MAX_STEP } from './playback'
import { colorFor, LEAN, POP, swaysFor, symbolFor, symbolGeometry, symbolPose, type BadgeStatus } from './statusSymbols'

export interface StatusBadgeProps {
  status: BadgeStatus
  /** Whether it is seen (true by default): out of view it keeps no canvas drawing. */
  active?: boolean
  /** How large it is drawn, 1 (the default) being its own size; it drifts as much larger. */
  size?: number
}

/**
 * The status symbol that floats above the character's head. It always faces
 * the camera, turned a little to one side so that its depth shows; it sways
 * and drifts gently and swells for a moment when the status changes. The
 * resting Z's do not sway (`swaysFor`). With reduced motion it stands still.
 * A status without a symbol draws nothing. While a symbol sways it keeps the
 * canvas drawing (at most `AMBIENT_FPS` frames a second for it), and while it
 * pops every frame; a change draws at once. Out of view (`active` false) it
 * keeps nothing drawing.
 */
export function StatusBadge({ status, active = true, size = 1 }: StatusBadgeProps) {
  const reduceMotion = useSettings((state) => state.reduceMotion)
  const facing = useRef<Group>(null)
  const moving = useRef<Group>(null)
  /** How long the symbol has been there, and how long ago the status it shows last changed (s). */
  const motion = useRef({ time: 0, sinceChange: Infinity, shown: status })

  useFrame(({ camera }, frameDelta) => {
    const state = motion.current
    const delta = Math.min(frameDelta, MAX_STEP)
    state.time += delta
    if (state.shown === status) state.sinceChange += delta
    else {
      state.shown = status
      state.sinceChange = 0
    }
    if (!facing.current || !moving.current) return

    const { turn, lift, scale } = symbolPose(state.time, state.sinceChange, reduceMotion, swaysFor(status))
    facing.current.quaternion.copy(camera.quaternion)
    moving.current.rotation.set(LEAN, turn, 0)
    moving.current.position.y = lift * size
    moving.current.scale.setScalar(scale * size)
  })

  const symbol = symbolFor(status)
  const color = colorFor(status)
  useDrawOnChange(status)
  useAmbientDrawing(active && swaysFor(status) && !reduceMotion)
  useKeepDrawing(() => active && !reduceMotion && symbol !== null && motion.current.sinceChange < POP.duration)
  if (symbol === null || color === null) return null
  return (
    <group ref={facing}>
      <group ref={moving}>
        <mesh geometry={symbolGeometry(symbol)} material={matte(color)} />
      </group>
    </group>
  )
}
