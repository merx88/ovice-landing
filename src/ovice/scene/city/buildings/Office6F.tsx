import type { GroupProps } from '@react-three/fiber'
import { type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { roundedFrameShape, roundedRectShape } from '../../geometry'
import { toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { blockLow, boxes, doorFrame, extrudeLow } from './low'

// The six-storey office, after its four-view sheet: a cream tower with
// rounded corners on a wide plinth, six floors of slate glass wrapping its
// front and sides between round cream slabs standing out, the slab over the
// third floor orange; its back a cream wall. An orange pillar and a door at
// the front left of the ground floor, an orange handle on the left side near
// the top. On the roof an orange rail round the rim, a raised deck with a box
// carrying an orange handle and an air conditioner. At the back an orange
// canopy, a pipe down to a meter box, and a downpipe at the left corner.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it.

const W = 2.0
const D = 1.6
const PLINTH = 0.08
const FLOOR = 0.44
const FLOORS = 6
const SLAB = 0.1
const TOP = PLINTH + FLOOR * FLOORS
const FRONT = D / 2
const BACK = -D / 2
const LEFT = -W / 2
/** Where the glass ends and the cream back wall begins, front to back. */
const SPLIT = BACK + 0.55
const ORANGE_SLAB = 2

/** A block on the ground's plan, `width` × `depth` round its middle, from `base` up `height`, placed at (x, z). */
function slab(width: number, depth: number, corner: number, base: number, height: number, bevel: number, x = 0, z = 0): BufferGeometry {
  return blockLow(roundedRectShape(width, depth, corner), base, height, bevel).translate(x, 0, z)
}

// The plinth, and the cream back wall the whole height
const plinth = slab(W + 0.4, D + 0.4, 0.34, 0, PLINTH, 0.025)
const backWall = slab(W - 0.1, SPLIT - BACK - 0.05, 0.12, PLINTH, TOP - PLINTH - SLAB, 0.025, 0, (SPLIT + BACK + 0.05) / 2)

// The floors: glass from the split to the front, a slab over each; the third floor's slab orange and fatter
const glassDepth = FRONT - 0.05 - SPLIT
const glassZ = (FRONT - 0.05 + SPLIT) / 2
const floorBase = (f: number) => PLINTH + f * FLOOR
const glass = mergeGeometries(Array.from({ length: FLOORS }, (_, f) => slab(W - 0.1, glassDepth, 0.16, floorBase(f) + (f === 0 ? 0 : 0.005), FLOOR - SLAB - (f === 0 ? 0 : 0.005), 0, 0, glassZ)))
const slabAt = (f: number, out: number, thick: number) => slab(W + out, D + out, 0.18 + out / 2, floorBase(f + 1) - SLAB - (thick - SLAB) / 2, thick, 0.025)
const creamSlabs = mergeGeometries(Array.from({ length: FLOORS }, (_, f) => f).filter((f) => f !== ORANGE_SLAB).map((f) => slabAt(f, 0.16, SLAB)))
const orangeSlab = slabAt(ORANGE_SLAB, 0.24, 0.13)
/** Mullions on the glass: five across the front and two down each side, on every floor. */
const BAYS = 5
const mullions = boxes(
  Array.from({ length: FLOORS }, (_, f) => {
    const [from, to] = [floorBase(f), floorBase(f + 1) - SLAB]
    const [y, h] = [(from + to) / 2, to - from]
    const across = W - 0.4
    return [
      ...Array.from({ length: BAYS - 1 }, (_, k) => [0.025, h, 0.02, -across / 2 + (across * (k + 1)) / BAYS, y, FRONT - 0.04] as const).filter(([, , , x]) => f > 0 || x > -0.3),
      ...[-1, 1].flatMap((s) => [1, 2].map((k) => [0.02, h, 0.025, s * (W / 2 - 0.04), y, SPLIT + (glassDepth * k) / 3] as const)),
    ]
  }).flat(),
)

// The ground floor's front left: an orange pillar and the door in a gunmetal frame
const DOOR = { x: -0.5, width: 0.34, height: 0.32 } as const
const pillar = slab(0.12, 0.12, 0.04, PLINTH, FLOOR - SLAB, 0.02, -0.78, FRONT - 0.04)
const doorFrameGeometry = extrudeLow(doorFrame(DOOR.width, DOOR.height, 0.03, 0.035, 1), 0.03, 0.008).translate(DOOR.x, PLINTH, FRONT - 0.03)
const doorBars = boxes([
  [0.02, DOOR.height - 0.04, 0.02, DOOR.x, PLINTH + DOOR.height / 2, FRONT - 0.03],
  [0.015, 0.06, 0.02, DOOR.x - 0.04, PLINTH + 0.16, FRONT - 0.025],
  [0.015, 0.06, 0.02, DOOR.x + 0.04, PLINTH + 0.16, FRONT - 0.025],
])

// The orange handle on the left side near the top: a loop standing off the wall on two slabs
const LOOP = { z: FRONT - 0.3, from: floorBase(4) + 0.1, height: 0.62, width: 0.24 } as const
const loop = extrudeLow(roundedFrameShape(LOOP.width, LOOP.height, 0.11, 0.055), 0.06, 0.015)
  .translate(LEFT - LOOP.width / 2 + 0.01, LOOP.from + LOOP.height / 2, LOOP.z)

// The roof: a deck inside the rim, the orange rail round it, a raised deck, the box with its handle, the air conditioner
const deck = slab(W - 0.14, D - 0.14, 0.14, TOP, 0.015, 0)
const rimRail = extrudeLow(roundedFrameShape(W - 0.1, D - 0.1, 0.2, 0.05), 0.05, 0)
  .rotateX(-Math.PI / 2)
  .translate(0, TOP + 0.04, 0)
const RAISED = { width: 1.3, depth: 0.8, height: 0.1, z: -0.05 } as const
const raised = slab(RAISED.width, RAISED.depth, 0.12, TOP, RAISED.height, 0.025, 0, RAISED.z)
const UP = TOP + RAISED.height
const HANDLE_BOX = { x: -0.3, width: 0.52, depth: 0.46, height: 0.22 } as const
const handleBox = slab(HANDLE_BOX.width, HANDLE_BOX.depth, 0.08, UP, HANDLE_BOX.height, 0.025, HANDLE_BOX.x, RAISED.z)
const handle = extrudeLow(doorFrame(0.34, 0.22, 0.08, 0.055, 2), 0.07, 0.015).translate(HANDLE_BOX.x, UP + HANDLE_BOX.height, RAISED.z)
const AC = { x: 0.32, width: 0.4, depth: 0.46, height: 0.32 } as const
const aircon = slab(AC.width, AC.depth, 0.06, UP, AC.height, 0.025, AC.x, RAISED.z)
const acSlats = boxes([
  ...[0, 1, 2, 3].map((k) => [0.24, 0.025, 0.02, AC.x, UP + 0.08 + k * 0.055, RAISED.z + AC.depth / 2 + 0.005] as const),
  ...[0, 1, 2, 3].map((k) => [0.24, 0.02, 0.03, AC.x, UP + AC.height + 0.005, RAISED.z - 0.14 + k * 0.09] as const),
])

// The back: an orange canopy at the third floor's slab, a pipe down from it to a meter box, a downpipe at the left corner
const canopy = slab(0.7, 0.24, 0.08, floorBase(3) - SLAB - 0.015, 0.12, 0.025, 0.45, BACK - 0.09)
const METER = { x: 0.32, y: PLINTH + 0.06, width: 0.32, height: 0.26 } as const
const meter = boxes([[METER.width, METER.height, 0.08, METER.x, METER.y + METER.height / 2, BACK - 0.04]])
const meterDots = boxes([0, 1].map((k) => [0.035, 0.035, 0.02, METER.x - 0.07 + k * 0.07, METER.y + METER.height - 0.06, BACK - 0.085] as const))
const meterSlats = boxes([0, 1].map((k) => [0.18, 0.025, 0.02, METER.x, METER.y + 0.06 + k * 0.05, BACK - 0.085] as const))
const pipes = boxes([
  [0.04, floorBase(3) - SLAB - (METER.y + METER.height), 0.04, 0.38, (floorBase(3) - SLAB + METER.y + METER.height) / 2, BACK - 0.08],
  [0.04, TOP - PLINTH - 0.1, 0.04, LEFT + 0.08, (TOP + PLINTH) / 2, BACK - 0.06],
])

/** The six-storey office: a cream tower of glass floors between round slabs, one orange, a handle on its side and roof. */
export function Office6F(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={plinth} material={toy('creamShade')} receiveShadow />
      <mesh geometry={backWall} material={toy('cream')} castShadow receiveShadow />
      {/* The floors */}
      <mesh geometry={glass} material={toy('slateGlass')} userData={LIGHTS} />
      <mesh geometry={creamSlabs} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={orangeSlab} material={toy('orange')} castShadow />
      <mesh geometry={mullions} material={toy('creamShade')} />
      {/* The entrance */}
      <mesh geometry={pillar} material={toy('orange')} />
      <mesh geometry={doorFrameGeometry} material={toy('gunmetal')} />
      <mesh geometry={doorBars} material={toy('gunmetal')} />
      <mesh geometry={loop} material={toy('orange')} castShadow />
      {/* The roof */}
      <mesh geometry={deck} material={toy('putty')} />
      <mesh geometry={rimRail} material={toy('orange')} />
      <mesh geometry={raised} material={toy('cream')} castShadow />
      <mesh geometry={handleBox} material={toy('cream')} castShadow />
      <mesh geometry={handle} material={toy('orange')} castShadow />
      <mesh geometry={aircon} material={toy('cream')} castShadow />
      <mesh geometry={acSlats} material={toy('gunmetal')} />
      {/* The back */}
      <mesh geometry={canopy} material={toy('orange')} castShadow />
      <mesh geometry={meter} material={toy('cream')} />
      <mesh geometry={meterDots} material={toy('orange')} />
      <mesh geometry={meterSlats} material={toy('gunmetal')} />
      <mesh geometry={pipes} material={toy('gunmetal')} />
    </group>
  )
}
