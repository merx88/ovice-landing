import type { GroupProps } from '@react-three/fiber'
import { Path, Shape } from 'three'
import { blockLow } from '../../../city/buildings/low'
import { roundSegments } from '../../../geometry'
import { toy } from '../../materials'
import { join, pad, roundRect, rod } from '../f/parts'

// 출고대 (docs/reference/2026-12-06/07): a long blue-grey counter, closed all round, on a dark plinth set
// in under it, an orange stripe round its front and both ends (its back is plain), under a thick cream
// top that overhangs it; a long opening in the top holds four dark rollers lying front to back, for a
// parcel to be rolled along. As long as the reception desk the 출시방 had (2.3 m) less a little, 2.0 m,
// its depth and height the drawing's proportions: a counter to stand at (0.92 m). Its front (+z) is the
// striped side; whoever works it stands behind it (−z), at its plain back, as at the reception desk.
const SIZE = { width: 2.0, depth: 0.94, height: 0.92 } as const
const TOP = { thick: 0.105, round: 0.1, bevel: 0.04 } as const
const BODY = { width: 1.915, depth: 0.86, round: 0.08 } as const
const PLINTH = { width: 1.88, depth: 0.82, height: 0.118, round: 0.06 } as const
const STRIPE = { middle: 0.553, height: 0.11, out: 0.008 } as const
const OPENING = { width: 1.25, depth: 0.5, round: 0.06 } as const
const ROLLER = { count: 4, radius: 0.12, length: 0.47, sink: 0.03 } as const

const topBase = SIZE.height - TOP.thick

/**
 * The stripe's outline seen from above (x across, y to the back): a band `STRIPE.out` thick round the
 * body's front and both its ends, round its back corners, stopping where its plain back begins.
 */
function stripeShape(): Shape {
  const [w, d, r, t, steps] = [BODY.width / 2, BODY.depth / 2, BODY.round, STRIPE.out, 3]
  const shape = new Shape()
  // Out from the back's right end round the right end, the front and the left end to the back's left end (the front is at y = −d), then back in
  const trace = (grow: number) => {
    const points: [number, number][] = []
    for (const [cx, cy, from] of [
      [w - r, d - r, Math.PI / 2],
      [w - r, -d + r, 0],
      [-w + r, -d + r, -Math.PI / 2],
      [-w + r, d - r, -Math.PI],
    ] as const) {
      for (let step = 0; step <= steps; step++) {
        const angle = from - (step / steps) * (Math.PI / 2)
        points.push([cx + Math.cos(angle) * (r + grow), cy + Math.sin(angle) * (r + grow)])
      }
    }
    return points
  }
  const outer = trace(t)
  const inner = trace(-0.001).reverse()
  ;[...outer, ...inner].forEach(([x, y], index) => (index === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)))
  return shape
}

/** The top: its outline with the opening cut through it. */
function topShape(): Shape {
  const shape = roundRect(SIZE.width, SIZE.depth, TOP.round, 4)
  shape.holes.push(new Path(roundRect(OPENING.width, OPENING.depth, OPENING.round, 2).getPoints().reverse()))
  return shape
}

// Every part made once, for every copy
const cream = blockLow(topShape(), topBase, TOP.thick, TOP.bevel)
const blue = pad(BODY.width, BODY.depth, topBase - PLINTH.height + 0.01, BODY.round, 0.03, PLINTH.height - 0.005, 3)
const stripe = blockLow(stripeShape(), STRIPE.middle - STRIPE.height / 2, STRIPE.height, 0)
const pitch = OPENING.width / ROLLER.count
const dark = join([
  // The plinth under the body
  pad(PLINTH.width, PLINTH.depth, PLINTH.height, PLINTH.round, 0.02, 0, 3),
  // The floor of the opening, dark between the rollers
  pad(OPENING.width - 0.01, OPENING.depth - 0.01, 0.01, OPENING.round, 0, topBase + 0.004, 2),
  // The rollers, front to back, their tops a little under the top's
  ...Array.from({ length: ROLLER.count }, (_, index) =>
    rod(ROLLER.radius, ROLLER.length, roundSegments(ROLLER.radius, 16))
      .rotateX(Math.PI / 2)
      .translate(-OPENING.width / 2 + pitch * (index + 0.5), SIZE.height - ROLLER.sink - ROLLER.radius, 0),
  ),
])

export function ShippingCounter(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={cream} material={toy('creamShade')} castShadow receiveShadow />
      <mesh geometry={blue} material={toy('companyBlue')} castShadow receiveShadow />
      <mesh geometry={stripe} material={toy('tangerine')} />
      <mesh geometry={dark} material={toy('companyCharcoal')} castShadow />
    </group>
  )
}
