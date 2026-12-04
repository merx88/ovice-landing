import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry, Shape, type BufferGeometry } from 'three'
import { extrudeLow, ringShape } from '../../../city/buildings/low'
import { toy } from '../../materials'
import { join } from './parts'

// OF-HUB-01 · meeting hub: a round orange table on a fat pedestal, seven
// orange stools round it, and out of the table's middle a cream column of
// ribs that bend apart overhead into eight beams carrying a ring (orange
// inside a cream rim) hung with small black spotlights.
const TABLE = { radius: 0.9, height: 0.58, thick: 0.1, pedestal: 0.5 } as const
const STOOL = { ring: 1.5, seat: 0.45, radius: 0.2, thick: 0.1, leg: 0.035, spread: 0.17 } as const
const STOOL_ANGLES = [0, 0.86, 1.72, 2.6, -2.6, -1.72, -0.86] as const
const RIB = { count: 8, width: 0.1, thick: 0.07, trunk: 0.1, rise: 1.8, bend: 0.85, reach: 2.38, tip: 2.4 } as const
const RING = { outer: 2.36, inner: 2.24, rim: 2.44, y: 2.33, thick: 0.07 } as const
const LAMP = { radius: 0.035, length: 0.08, count: 16 } as const

/** One rib in its own (out, up) plane: straight up from the table, bending out round a quarter circle into a beam that slopes down to the ring. */
function ribShape(): Shape {
  const shape = new Shape()
  const half = RIB.width / 2
  const [cx, cy] = [RIB.trunk + RIB.bend, RIB.rise]
  const quarter = (radius: number, from: number, to: number) => {
    for (let step = 0; step <= 4; step++) {
      const angle = from + ((to - from) * step) / 4
      shape.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius)
    }
  }
  shape.moveTo(RIB.trunk - half, TABLE.height - 0.02)
  quarter(RIB.bend + half, Math.PI, Math.PI / 2)
  shape.lineTo(RIB.reach, RIB.tip + half)
  shape.lineTo(RIB.reach, RIB.tip - half)
  shape.lineTo(cx, cy + RIB.bend - half)
  quarter(RIB.bend - half, Math.PI / 2, Math.PI)
  shape.lineTo(RIB.trunk + half, TABLE.height - 0.02)
  return shape
}

const rib = extrudeLow(ribShape(), RIB.thick, 0.02)
/** Cream: the ribs round the column, the cap over them, and the ring's outer rim. */
const capY = RIB.rise + RIB.bend + RIB.width / 2
const cream = join(
  new CylinderGeometry(0.42, 0.46, 0.06, 16, 1).translate(0, capY - 0.02, 0),
  ...Array.from({ length: RIB.count }, (_, index) => rib.clone().rotateY((index / RIB.count) * Math.PI * 2)),
  extrudeLow(ringShape(RING.rim, RING.outer - 0.01, 24), RING.thick, 0.015).rotateX(-Math.PI / 2).translate(0, RING.y + 0.005, 0),
)

/** A stool: a thick round seat on three legs that lean out. */
function stool(): BufferGeometry {
  const legHeight = STOOL.seat - STOOL.thick
  const lean = Math.atan2(STOOL.spread - 0.08, legHeight)
  const legs = [0, 1, 2].map((index) => {
    const angle = (index / 3) * Math.PI * 2
    return new CylinderGeometry(STOOL.leg, STOOL.leg * 1.2, legHeight + 0.02, 6, 1)
      .rotateZ(lean)
      .translate((0.08 + STOOL.spread) / 2, legHeight / 2, 0)
      .rotateY(angle)
  })
  return join(new CylinderGeometry(STOOL.radius, STOOL.radius * 0.94, STOOL.thick, 12, 1).translate(0, STOOL.seat - STOOL.thick / 2, 0), ...legs)
}
const oneStool = stool()

/** Orange: the table, its pedestal, the ring inside its rim, and the stools. */
const orange = join(
  new CylinderGeometry(TABLE.radius, TABLE.radius, TABLE.thick, 24, 1).translate(0, TABLE.height - TABLE.thick / 2, 0),
  new CylinderGeometry(TABLE.pedestal, TABLE.pedestal * 1.05, TABLE.height - TABLE.thick, 16, 1, true).translate(0, (TABLE.height - TABLE.thick) / 2, 0),
  extrudeLow(ringShape(RING.outer, RING.inner, 24), RING.thick, 0.015).rotateX(-Math.PI / 2).translate(0, RING.y, 0),
  ...STOOL_ANGLES.map((angle, index) =>
    oneStool
      .clone()
      .rotateY(angle + index * 0.7)
      .translate(Math.sin(angle) * STOOL.ring, 0, Math.cos(angle) * STOOL.ring),
  ),
)
/** Black: the spotlights hung under the ring. */
const lamps = join(
  ...Array.from({ length: LAMP.count }, (_, index) => {
    const angle = (index / LAMP.count) * Math.PI * 2
    const at = (RING.outer + RING.inner) / 2
    return new CylinderGeometry(LAMP.radius, LAMP.radius * 0.8, LAMP.length, 6, 1)
      .translate(Math.cos(angle) * at, RING.y - RING.thick / 2 - LAMP.length / 2 + 0.01, Math.sin(angle) * at)
  }),
)

export function OfficeHub(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={orange} material={toy('orange')} castShadow receiveShadow />
      <mesh geometry={cream} material={toy('cream')} castShadow />
      <mesh geometry={lamps} material={toy('charcoal')} />
    </group>
  )
}
