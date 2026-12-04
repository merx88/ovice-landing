import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, Shape } from 'three'
import { extrudeLow, lumps } from '../../../city/buildings/low'
import { roundedCylinder } from '../../../geometry'
import { glow, toy } from '../../materials'
import { ball, merged, rod, rodX, roundBox } from './parts'

// OF-RCP-01 · reception desk: a long cream counter whose ends come down to the floor as thick posts
// with big rounded outer corners, two orange dots on each post's outer side; between the posts an
// orange front panel with a glowing strip along its top, held off the floor on two steel legs. On
// the top a potted plant at the left, a small cream monitor facing whoever works behind it, and an
// orange bell at the right. Seen from above the top is cut back between the posts, for the one
// behind it.
const SIZE = { width: 2.3, depth: 1.05, top: 0.76 } as const
const POST = { width: 0.32, round: 0.24 } as const
const SLAB = { thick: 0.09, cut: 0.32 } as const
const PANEL = { bottom: 0.13, inset: 0.07, depth: 0.1 } as const
const FRONT = SIZE.depth / 2
const inner = SIZE.width / 2 - POST.width

/**
 * A post's outline from the front (x across, y up), from the panel's edge out to the `side` (1 right, -1
 * left): its outer top corner rounded big, its inner one a little.
 */
function postShape(side: number) {
  const shape = new Shape()
  const [w, h, r, steps] = [POST.width, SIZE.top, POST.round, 4]
  const at = (x: number, y: number) => [side * (inner + x), y] as const
  shape.moveTo(...at(0, 0))
  shape.lineTo(...at(w, 0))
  shape.lineTo(...at(w, h - r))
  for (let step = 1; step <= steps; step++) {
    const angle = (step / steps) * (Math.PI / 2)
    shape.lineTo(...at(w - r + Math.cos(angle) * r, h - r + Math.sin(angle) * r))
  }
  shape.lineTo(...at(0.03, h))
  shape.lineTo(...at(0, h - 0.03))
  shape.closePath()
  return shape
}

// Every part made once, for every copy
const posts = [1, -1].map((side) => extrudeLow(postShape(side), SIZE.depth, 0.03))
/** The top between the posts, cut back at the rear. */
const slab = roundBox(2 * inner + 0.06, SLAB.thick, SIZE.depth - SLAB.cut, 0.02, 0.02).translate(0, SIZE.top - SLAB.thick / 2, SLAB.cut / 2)
const panel = new BoxGeometry(2 * inner, SIZE.top - SLAB.thick - PANEL.bottom + 0.01, PANEL.depth).translate(
  0,
  (SIZE.top - SLAB.thick + PANEL.bottom) / 2,
  FRONT - PANEL.inset - PANEL.depth / 2,
)
const strip = new BoxGeometry(2 * inner - 0.24, 0.026, 0.014).translate(0, SIZE.top - SLAB.thick - 0.04, FRONT - PANEL.inset + 0.004)
const legs = merged([-1, 1].map((side) => rod(0.055, PANEL.bottom, 12).translate(side * (inner - 0.3), PANEL.bottom / 2, FRONT - PANEL.inset - 0.06)))
/** Two dots on each post's outer side. */
const dots = merged(
  [-1, 1].flatMap((side) => [0.3, 0.52].map((y) => rodX(0.07, 0.016, 16).translate(side * (SIZE.width / 2 + 0.004), y, 0.12))),
)

/** The plant at the left: a pot and a few lumps of leaves. */
const PLANT = { x: -0.8, z: 0.12 } as const
const pot = roundedCylinder(0.07, 0.055, 0.1, 0.012, 12).translate(PLANT.x, SIZE.top, PLANT.z)
/** Its leaves: bright on top, deep green low down. */
const leavesHigh = lumps([
  { at: [PLANT.x - 0.05, SIZE.top + 0.17, PLANT.z], size: [0.06, 0.03, 0.04] },
  { at: [PLANT.x + 0.05, SIZE.top + 0.17, PLANT.z + 0.01], size: [0.06, 0.03, 0.04] },
  { at: [PLANT.x, SIZE.top + 0.19, PLANT.z - 0.01], size: [0.03, 0.06, 0.03] },
])
const leavesLow = lumps([
  { at: [PLANT.x, SIZE.top + 0.13, PLANT.z + 0.01], size: [0.075, 0.04, 0.06] },
])

/** The monitor in the top's middle, its screen to the back. */
const MONITOR = { z: 0.02, y: SIZE.top + 0.09 } as const
const monitor = [
  roundBox(0.34, 0.2, 0.035, 0.03, 0.01).translate(0, MONITOR.y + 0.06, MONITOR.z),
  new BoxGeometry(0.04, 0.08, 0.03).translate(0, SIZE.top + 0.04, MONITOR.z - 0.01),
  new BoxGeometry(0.16, 0.012, 0.1).translate(0, SIZE.top + 0.006, MONITOR.z - 0.01),
]
const screen = roundBox(0.29, 0.155, 0.006, 0.02, 0).translate(0, MONITOR.y + 0.06, MONITOR.z - 0.019)

/** The bell at the right: a cream foot under an orange dome. */
const BELL = { x: 0.78, z: 0.1 } as const
const bellFoot = roundedCylinder(0.06, 0.06, 0.018, 0.006, 12).translate(BELL.x, SIZE.top, BELL.z)
const bellDome = [ball(0.045, 12).scale(1, 0.8, 1).translate(BELL.x, SIZE.top + 0.022, BELL.z), ball(0.012, 8).translate(BELL.x, SIZE.top + 0.064, BELL.z)]

/** All that is cream, and all that is orange, as one geometry each. */
const cream = merged([...posts, slab, pot, ...monitor, bellFoot])
const orange = merged([panel, dots, ...bellDome])

export function OfficeReception(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orange} material={toy('orange')} castShadow />
      <mesh geometry={strip} material={glow('noteYellow', 1)} />
      <mesh geometry={legs} material={toy('steel')} />
      <mesh geometry={leavesHigh} material={toy('leaf')} />
      <mesh geometry={leavesLow} material={toy('leafDark')} />
      <mesh geometry={screen} material={glow('screenTeal', 0.6)} />
    </group>
  )
}
