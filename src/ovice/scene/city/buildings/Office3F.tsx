import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { roundedRectShape } from '../../geometry'
import { toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { blockLow, boxes, disc, extrudeLow, ringShape } from './low'

// The three-storey office, after its four-view sheet: a cream block with
// rounded corners, wider than deep, a round band standing out over its ground
// floor and a cornice on top; on the ground floor a shop under an orange and
// white awning on the left and a tall window on the right; above it a wide
// band of slate glass for the two upper floors; an orange box at its front
// right corner. On the roof a gunmetal rail, a cream camera box with an
// orange lens, an air conditioner and an orange strip along the back and
// right of the rim. At the back slot windows and a meter box.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it.

const W = 2.2
const D = 1.5
const PLINTH = 0.07
const TOP = 1.4
const FRONT = D / 2
const BACK = -D / 2
const RIGHT = W / 2

/** A block on the ground's plan, `width` × `depth` round its middle, from `base` up `height`, placed at (x, z). */
function slab(width: number, depth: number, corner: number, base: number, height: number, bevel: number, x = 0, z = 0): BufferGeometry {
  return blockLow(roundedRectShape(width, depth, corner), base, height, bevel).translate(x, 0, z)
}
/** A flat pane facing +z, `width` × `height`, its middle at (x, y) on the plane z. */
const pane = (width: number, height: number, round: number, x: number, y: number, z: number) =>
  extrudeLow(roundedRectShape(width, height, round), 0.03, 0).translate(x, y, z)

// The plinth, the body, the band over the ground floor and the cornice
const plinth = slab(W + 0.18, D + 0.18, 0.3, 0, PLINTH, 0.025)
const body = slab(W, D, 0.28, PLINTH, TOP - PLINTH, 0.025)
const BAND = { from: 0.58, to: 0.7 } as const
const band = slab(W + 0.1, D + 0.1, 0.33, BAND.from, BAND.to - BAND.from, 0.025)
const CORNICE = { from: TOP - 0.06, to: TOP + 0.08 } as const
const cornice = slab(W + 0.1, D + 0.1, 0.33, CORNICE.from, CORNICE.to - CORNICE.from, 0.025)
/** The roof deck inside the rim, a step lower in colour only. */
const deck = slab(W - 0.16, D - 0.16, 0.22, CORNICE.to, 0.012, 0)

// The ground floor: the shop door on the left, a tall window on the right
const SHOP = { x: -0.52, width: 0.62, from: PLINTH + 0.03, to: 0.46 } as const
const WINDOW = { x: 0.36, width: 0.72, from: PLINTH + 0.05, to: 0.52 } as const
const groundGlass = mergeGeometries([
  pane(SHOP.width, SHOP.to - SHOP.from, 0.02, SHOP.x, (SHOP.from + SHOP.to) / 2, FRONT),
  pane(WINDOW.width, WINDOW.to - WINDOW.from, 0.03, WINDOW.x, (WINDOW.from + WINDOW.to) / 2, FRONT),
])
const groundBars = boxes([
  // The shop's two doors: the line between them and their frames' tops
  [0.02, SHOP.to - SHOP.from - 0.04, 0.02, SHOP.x, (SHOP.from + SHOP.to) / 2, FRONT + 0.02],
  [SHOP.width - 0.04, 0.02, 0.02, SHOP.x, SHOP.to - 0.1, FRONT + 0.02],
  // The tall window's mullions
  [0.02, WINDOW.to - WINDOW.from - 0.04, 0.02, WINDOW.x - WINDOW.width / 6, (WINDOW.from + WINDOW.to) / 2, FRONT + 0.02],
  [0.02, WINDOW.to - WINDOW.from - 0.04, 0.02, WINDOW.x + WINDOW.width / 6, (WINDOW.from + WINDOW.to) / 2, FRONT + 0.02],
])
const doorHandles = boxes([
  [0.015, 0.07, 0.02, SHOP.x - 0.04, 0.24, FRONT + 0.025],
  [0.015, 0.07, 0.02, SHOP.x + 0.04, 0.24, FRONT + 0.025],
])

// The awning over the shop: stripes sloping out and down, each with a flap at its front, orange and white in turn
const AWNING = { width: SHOP.width + 0.12, stripes: 6, topY: 0.57, out: 0.24, drop: 0.1, flap: 0.09 } as const
const slope = Math.atan2(AWNING.drop, AWNING.out)
const slopeLength = Math.hypot(AWNING.drop, AWNING.out)
function stripes(odd: boolean): BufferGeometry {
  const width = AWNING.width / AWNING.stripes
  return mergeGeometries(
    Array.from({ length: AWNING.stripes }, (_, k) => k)
      .filter((k) => k % 2 === (odd ? 1 : 0))
      .flatMap((k) => {
        const x = SHOP.x - AWNING.width / 2 + width * (k + 0.5)
        return [
          new BoxGeometry(width, 0.02, slopeLength).rotateX(slope).translate(x, AWNING.topY - AWNING.drop / 2, FRONT + AWNING.out / 2),
          new BoxGeometry(width, AWNING.flap, 0.02).translate(x, AWNING.topY - AWNING.drop - AWNING.flap / 2 + 0.01, FRONT + AWNING.out),
        ]
      }),
  )
}
const awningOrange = stripes(false)
const awningWhite = stripes(true)

// The upper floors: one wide band of glass, mullions down it and a transom between the two floors
const UPPER = { width: W - 0.42, from: 0.78, to: 1.3 } as const
const upperGlass = pane(UPPER.width, UPPER.to - UPPER.from, 0.04, 0, (UPPER.from + UPPER.to) / 2, FRONT)
const BAYS = 6
const upperBars = boxes([
  ...Array.from({ length: BAYS - 1 }, (_, k) => [0.025, UPPER.to - UPPER.from - 0.02, 0.02, -UPPER.width / 2 + (UPPER.width * (k + 1)) / BAYS, (UPPER.from + UPPER.to) / 2, FRONT + 0.02] as const),
  [UPPER.width - 0.04, 0.03, 0.02, 0, (UPPER.from + UPPER.to) / 2, FRONT + 0.02],
])

// The orange box at the front right corner, on the plinth
const cornerBox = slab(0.22, 0.34, 0.07, PLINTH, 0.3, 0.025, RIGHT - 0.02, FRONT - 0.12)

// The back: slot windows, one to a floor, and a meter box on the left
const slot = (y: number, width: number) => extrudeLow(roundedRectShape(width, 0.13, 0.065), 0.03, 0).rotateY(Math.PI).translate(0, y, BACK)
const backGlass = mergeGeometries([slot(0.34, 0.9), slot(0.92, 0.9), slot(1.16, 0.9)])
const meter = boxes([[0.4, 0.24, 0.1, -0.55, PLINTH + 0.18, BACK - 0.05]])
const meterSlats = boxes([0, 1, 2].map((k) => [0.18, 0.025, 0.02, -0.62, PLINTH + 0.24 - k * 0.05, BACK - 0.105] as const))
const meterDots = boxes([0, 1].map((k) => [0.035, 0.035, 0.02, -0.43, PLINTH + 0.24 - k * 0.07, BACK - 0.105] as const))

// The roof: the orange strip along the rim's back and right, the rail, the camera box and the air conditioner
const ROOF = CORNICE.to
const rimStrip = boxes([
  [W * 0.55, 0.05, 0.06, W / 2 - W * 0.275 - 0.02, ROOF + 0.025, BACK - 0.01],
  [0.06, 0.05, D * 0.7, RIGHT + 0.01, ROOF + 0.025, BACK + D * 0.35 - 0.02],
])
const RAIL = { from: -0.82, to: -0.24, z: 0.12, height: 0.16 } as const
const rail = boxes([
  [0.045, RAIL.height, 0.045, RAIL.from, ROOF + RAIL.height / 2, RAIL.z],
  [0.045, RAIL.height, 0.045, RAIL.to, ROOF + RAIL.height / 2, RAIL.z],
  [RAIL.to - RAIL.from + 0.045, 0.045, 0.045, (RAIL.from + RAIL.to) / 2, ROOF + RAIL.height, RAIL.z],
])
const CAMERA = { x: 0.12, z: 0.0, width: 0.5, depth: 0.42, height: 0.36 } as const
const camera = slab(CAMERA.width, CAMERA.depth, 0.1, ROOF, CAMERA.height, 0.025, CAMERA.x, CAMERA.z)
const lensAt = [CAMERA.x - 0.04, ROOF + CAMERA.height / 2, CAMERA.z + CAMERA.depth / 2] as const
const lensRing = extrudeLow(ringShape(0.13, 0.08, 12), 0.06, 0.015).translate(lensAt[0], lensAt[1], lensAt[2] + 0.01)
const lensWhite = extrudeLow(disc(0.08, 12), 0.03, 0.008).translate(lensAt[0], lensAt[1], lensAt[2] + 0.01)
const lensPupil = extrudeLow(disc(0.045, 10), 0.03, 0.008).translate(lensAt[0], lensAt[1], lensAt[2] + 0.03)
const lensTab = slab(0.12, 0.05, 0.02, ROOF + CAMERA.height - 0.005, 0.04, 0.012, CAMERA.x + 0.15, CAMERA.z + CAMERA.depth / 2 - 0.04)
const AC = { x: 0.6, z: -0.1, width: 0.4, depth: 0.5, height: 0.3 } as const
const aircon = slab(AC.width, AC.depth, 0.06, ROOF, AC.height, 0.025, AC.x, AC.z)
const acSlats = boxes([0, 1, 2, 3].map((k) => [0.24, 0.02, 0.035, AC.x, ROOF + AC.height + 0.005, AC.z - AC.depth / 2 + 0.11 + k * 0.09] as const))

/** The three-storey office: a cream block with a shop under a striped awning, a band of glass above, a camera on its roof. */
export function Office3F(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={plinth} material={toy('creamShade')} receiveShadow />
      <mesh geometry={body} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={band} material={toy('cream')} castShadow />
      <mesh geometry={cornice} material={toy('cream')} castShadow />
      <mesh geometry={deck} material={toy('creamShade')} />
      {/* The ground floor */}
      <mesh geometry={groundGlass} material={toy('slateGlass')} userData={LIGHTS} />
      <mesh geometry={groundBars} material={toy('creamShade')} />
      <mesh geometry={doorHandles} material={toy('gunmetal')} />
      <mesh geometry={awningOrange} material={toy('orange')} castShadow />
      <mesh geometry={awningWhite} material={toy('white')} castShadow />
      <mesh geometry={cornerBox} material={toy('orange')} castShadow />
      {/* The upper floors */}
      <mesh geometry={upperGlass} material={toy('slateGlass')} userData={LIGHTS} />
      <mesh geometry={upperBars} material={toy('creamShade')} />
      {/* The back */}
      <mesh geometry={backGlass} material={toy('slateGlass')} userData={LIGHTS} />
      <mesh geometry={meter} material={toy('cream')} />
      <mesh geometry={meterSlats} material={toy('gunmetal')} />
      <mesh geometry={meterDots} material={toy('orange')} />
      {/* The roof */}
      <mesh geometry={rimStrip} material={toy('orange')} />
      <mesh geometry={rail} material={toy('gunmetal')} />
      <mesh geometry={camera} material={toy('cream')} castShadow />
      <mesh geometry={lensRing} material={toy('orange')} />
      <mesh geometry={lensWhite} material={toy('white')} />
      <mesh geometry={lensPupil} material={toy('gunmetal')} />
      <mesh geometry={lensTab} material={toy('orange')} />
      <mesh geometry={aircon} material={toy('cream')} castShadow />
      <mesh geometry={acSlats} material={toy('gunmetal')} />
    </group>
  )
}
