import { RoundedBox } from '@react-three/drei'
import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry } from 'three'
import { extrudeRounded, roundedFrameShape } from '../geometry'
import { glass, toy } from '../retro/materials'

// 03 · glass cubicle divider: a tall pane of sky-blue glass in a slim charcoal
// frame, standing on two block feet.
export const DIVIDER = { width: 0.87, height: 1.4 } as const
const WIDTH = 0.87
const HEIGHT = 1.33
const BAR = 0.04
const DEPTH = 0.045
const FOOT = { width: 0.115, depth: 0.28, height: 0.07 }

const frame = extrudeRounded(roundedFrameShape(WIDTH, HEIGHT, 0.012, BAR), DEPTH, 0.008)
const pane = new BoxGeometry(WIDTH - BAR * 1.6, HEIGHT - BAR * 1.6, 0.012)
const charcoal = toy('graphite')
const tinted = glass('paneBlue', 0.9)

/** `opacity`: how much of the glass's blue is laid over what is behind it; the design sheet's by default. */
export function GlassCubicleDivider({ opacity = 0.9, ...props }: GroupProps & { opacity?: number }) {
  const middle = FOOT.height + HEIGHT / 2
  return (
    <group {...props}>
      <mesh geometry={frame} material={charcoal} position-y={middle} castShadow receiveShadow />
      <mesh geometry={pane} material={opacity === 0.9 ? tinted : glass('paneBlue', opacity)} position-y={middle} />
      {[-1, 1].map((side) => (
        <RoundedBox
          key={side}
          args={[FOOT.width, FOOT.height, FOOT.depth]}
          radius={0.012}
          smoothness={3}
          position={[side * (WIDTH / 2 - FOOT.width / 2 + 0.015), FOOT.height / 2, 0]}
          material={charcoal}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  )
}
