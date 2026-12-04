import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry } from 'three'
import { doorFrame, extrudeLow } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { join, panel, post, slab } from './parts'

// OF-DSK-01 · desk: one cream slab bent down at both ends into two panels that
// stand on the floor (a waterfall desk), with a powder blue drawer pedestal on
// four black castors under its left side.
const DESK = { width: 2.4, height: 0.58, depth: 0.8, wall: 0.09, round: 0.24 } as const
const PEDESTAL = { width: 0.48, height: 0.4, depth: 0.6, x: -0.7, z: -0.02, lift: 0.06 } as const

/** The cream top and its two end panels: an upside-down U, run along the desk's depth. */
const body = extrudeLow(doorFrame(DESK.width, DESK.height, DESK.round, DESK.wall), DESK.depth, 0.03)

const front = PEDESTAL.z + PEDESTAL.depth / 2
const top = PEDESTAL.lift + PEDESTAL.height
/** The pedestal's box and its two drawer fronts standing a little proud of it. */
const pedestal = join(
  slab(PEDESTAL.width, PEDESTAL.depth, 0.03, PEDESTAL.lift, PEDESTAL.height, 0.015, PEDESTAL.x, PEDESTAL.z),
  panel(PEDESTAL.width - 0.06, 0.15, 0.02, 0.02, 0.006, PEDESTAL.x, top - 0.1, front),
  panel(PEDESTAL.width - 0.06, 0.17, 0.02, 0.02, 0.006, PEDESTAL.x, top - 0.28, front),
)
/** A dark knob on each drawer, and the castors under the pedestal's corners. */
const dark = join(
  ...[0.1, 0.28].map((below) => new CylinderGeometry(0.018, 0.018, 0.03, 8).rotateX(Math.PI / 2).translate(PEDESTAL.x, top - below, front + 0.02)),
  ...[-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) => post(0.03, PEDESTAL.lift, PEDESTAL.x + sx * (PEDESTAL.width / 2 - 0.05), PEDESTAL.z + sz * (PEDESTAL.depth / 2 - 0.05), 0, 8)),
  ),
)

export function OfficeDesk(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={body} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={pedestal} material={toy('powderBlue')} castShadow />
      <mesh geometry={dark} material={toy('charcoal')} castShadow />
    </group>
  )
}
