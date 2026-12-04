import type { GroupProps } from '@react-three/fiber'
import { Shape } from 'three'
import { extrudeLow } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { pad } from './parts'

// OF-STB-01 · side table: a soft cream top with an orange layer under it,
// held up from its left by a wide band of steel bent into a C: up from a
// flat foot on the floor, round a corner and in under the top. As wide, deep
// and tall as the side table it is to replace.
const SIZE = { width: 0.46, height: 0.47, depth: 0.42 } as const
const TOP = { cream: 0.055, orange: 0.03, round: 0.1, left: -0.2 } as const
const C = { thick: 0.06, round: 0.12, deep: 0.2, reach: 0.02, foot: 0.17 } as const

const left = -SIZE.width / 2
const under = SIZE.height - TOP.cream - TOP.orange + 0.005

/** The C seen from the front: the foot along the floor, the post up the left, the arm in under the top. */
function bend(): Shape {
  const [t, R, r, H] = [C.thick, C.round, C.round - C.thick, under]
  const shape = new Shape()
  const arc = (cx: number, cy: number, radius: number, from: number, to: number) => {
    for (let step = 1; step <= 4; step++) {
      const angle = from + ((to - from) * step) / 4
      shape.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius)
    }
  }
  shape.moveTo(C.foot, 0)
  shape.lineTo(left + R, 0)
  arc(left + R, R, R, -Math.PI / 2, -Math.PI)
  shape.lineTo(left, H - R)
  arc(left + R, H - R, R, Math.PI, Math.PI / 2)
  shape.lineTo(C.reach, H)
  shape.lineTo(C.reach, H - t)
  shape.lineTo(left + t + r, H - t)
  arc(left + t + r, H - t - r, r, Math.PI / 2, Math.PI)
  shape.lineTo(left + t, t + r)
  arc(left + t + r, t + r, r, Math.PI, Math.PI * 1.5)
  shape.lineTo(C.foot, t)
  shape.lineTo(C.foot, 0)
  return shape
}

const steel = extrudeLow(bend(), C.deep, 0.015)
const topX = (TOP.left + SIZE.width / 2) / 2
const cream = pad(SIZE.width / 2 - TOP.left, SIZE.depth, TOP.cream, TOP.round, 0.012, topX, 0, SIZE.height - TOP.cream)
const orange = pad(SIZE.width / 2 - TOP.left - 0.01, SIZE.depth - 0.01, TOP.orange + 0.005, TOP.round, 0.008, topX, 0, under - 0.005)

export function SideTable(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={steel} material={toy('steel')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
    </group>
  )
}
