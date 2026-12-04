import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry, SphereGeometry } from 'three'
import { roundedRectShape } from '../../geometry'
import { glow, toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { blockLow, boxes, disc, doorFrame, extrudeLow, ringShape, roundTop } from './low'

// The dish office, after its four-view sheet: two storeys of cream, wide and
// low, its front two long bands of slate glass, an entrance bay standing out
// of the lower one with an orange frame round its door and a lamp beside it;
// on its right side an arched window of two storeys and an orange target; on
// its roof a raised deck with an orange slab and a satellite dish.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it.

const W = 2.3
const D = 1.8
const PLINTH = 0.06
const TOP = 1.18
const FRONT = D / 2
const RIGHT = W / 2

const plinth = blockLow(roundedRectShape(W + 0.16, D + 0.16, 0.2), 0, PLINTH, 0.02)
const body = blockLow(roundedRectShape(W, D, 0.26), PLINTH, TOP - PLINTH, 0.06)

// The front: two bands of glass, the upper with rounded top corners, and their mullions
const UPPER = { from: 0.66, to: 1.06 } as const
const LOWER = { from: PLINTH + 0.02, to: 0.58 } as const
const glassWidth = W - 0.3
const upperGlass = extrudeLow(roundTop(glassWidth, UPPER.to - UPPER.from, 0.1), 0.03, 0.01)
const lowerGlass = extrudeLow(roundedRectShape(glassWidth, LOWER.to - LOWER.from, 0.02), 0.03, 0.01)
const BAYS = 7
const mullions = boxes([
  ...Array.from({ length: BAYS - 1 }, (_, k) => [0.025, UPPER.to - UPPER.from - 0.02, 0.02, -glassWidth / 2 + (glassWidth * (k + 1)) / BAYS, (UPPER.from + UPPER.to) / 2, FRONT + 0.03] as const),
  ...Array.from({ length: BAYS - 1 }, (_, k) => [0.025, LOWER.to - LOWER.from - 0.02, 0.02, -glassWidth / 2 + (glassWidth * (k + 1)) / BAYS, (LOWER.from + LOWER.to) / 2, FRONT + 0.03] as const),
])

// The entrance bay, its door in an orange frame, a lamp beside it
const BAY = { x: -0.18, width: 0.6, height: 0.62, out: 0.16 } as const
const bay = blockLow(roundedRectShape(BAY.width, 0.3, 0.1), PLINTH, BAY.height - PLINTH, 0.04).translate(BAY.x, 0, FRONT - 0.15 + BAY.out)
const frame = extrudeLow(doorFrame(0.38, 0.46, 0.1, 0.06), 0.06, 0.015)
const door = extrudeLow(roundTop(0.27, 0.4, 0.05), 0.02, 0.006)
const handles = boxes([
  [0.018, 0.08, 0.02, -0.025, 0.2, 0.012],
  [0.018, 0.08, 0.02, 0.025, 0.2, 0.012],
])
// A few pixels across in the city: a plain box, not a rounded one of 284 triangles
const lamp = boxes([[0.06, 0.06, 0.02, 0, 0, 0]])

// The right side: an arched window of two storeys with a bar across it, and an orange target
const arched = extrudeLow(roundTop(0.42, 0.92, 0.2), 0.03, 0.01).rotateY(Math.PI / 2)
const archBars = boxes([
  [0.02, 0.02, 0.38, RIGHT + 0.03, 0.56, -0.38],
  [0.02, 0.86, 0.02, RIGHT + 0.03, PLINTH + 0.47, -0.38],
])
const targetRing = extrudeLow(ringShape(0.13, 0.08, 16), 0.04, 0.012).rotateY(Math.PI / 2)
const targetDot = extrudeLow(disc(0.04, 12), 0.05, 0.01).rotateY(Math.PI / 2)

// The roof: a raised deck, an orange slab on it, and a satellite dish
const deck = blockLow(roundedRectShape(1.5, 0.8, 0.12), TOP, 0.08, 0.025).translate(0.05, 0, -0.05)
const slabTop = blockLow(roundedRectShape(0.7, 0.52, 0.08), TOP + 0.08, 0.09, 0.025).translate(-0.3, 0, -0.05)
const dishBase = blockLow(roundedRectShape(0.24, 0.2, 0.04), TOP + 0.08, 0.05, 0.015)
const dishPost = new CylinderGeometry(0.03, 0.04, 0.16, 8)
// A shallow solid dish in 14 sides, wide at its top, before it is tilted: a single-sided bowl would vanish seen from behind
const dishBowl = new CylinderGeometry(0.3, 0.08, 0.1, 14)
const dishArm = new CylinderGeometry(0.012, 0.012, 0.28, 6)
const dishFeed = new SphereGeometry(0.04, 8, 6)

/** The dish office: two low storeys of glass under a cream roof with a satellite dish. */
export function Office2F(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={plinth} material={toy('cream')} receiveShadow />
      <mesh geometry={body} material={toy('cream')} castShadow receiveShadow />
      {/* The front glass */}
      <mesh geometry={upperGlass} material={toy('slateGlass')} position={[0, UPPER.from, FRONT + 0.005]} userData={LIGHTS} />
      <mesh geometry={lowerGlass} material={toy('slateGlass')} position={[0, (LOWER.from + LOWER.to) / 2, FRONT + 0.005]} userData={LIGHTS} />
      <mesh geometry={mullions} material={toy('gunmetal')} />
      {/* The entrance */}
      <mesh geometry={bay} material={toy('cream')} castShadow />
      <group position={[BAY.x + 0.06, PLINTH, FRONT + BAY.out]}>
        <mesh geometry={frame} material={toy('orange')} position-z={0.02} castShadow />
        <mesh geometry={door} material={toy('slateGlass')} position-z={0.01} userData={LIGHTS} />
        <mesh geometry={handles} material={toy('orange')} position-z={0.012} />
      </group>
      <mesh geometry={lamp} material={glow('noteYellow', 0.7)} position={[BAY.x - 0.2, 0.36, FRONT + BAY.out + 0.005]} />
      {/* The right side */}
      <mesh geometry={arched} material={toy('slateGlass')} position={[RIGHT + 0.005, PLINTH + 0.02, -0.38]} userData={LIGHTS} />
      <mesh geometry={archBars} material={toy('gunmetal')} />
      <group position={[RIGHT + 0.01, 0.72, 0.32]}>
        <mesh geometry={targetRing} material={toy('orange')} />
        <mesh geometry={targetDot} material={toy('orange')} />
      </group>
      {/* The roof */}
      <mesh geometry={deck} material={toy('cream')} />
      <mesh geometry={slabTop} material={toy('orange')} />
      <group position={[0.45, 0, -0.05]}>
        <mesh geometry={dishBase} material={toy('gunmetal')} />
        <mesh geometry={dishPost} material={toy('gunmetal')} position-y={TOP + 0.21} />
        <group position-y={TOP + 0.36} rotation={[0.35, 0, -0.55]}>
          <mesh geometry={dishBowl} material={toy('cream')} castShadow />
          <mesh geometry={dishArm} material={toy('gunmetal')} position={[-0.04, 0.17, 0]} rotation-z={0.3} />
          <mesh geometry={dishFeed} material={toy('orange')} position={[-0.08, 0.3, 0]} />
        </group>
      </group>
    </group>
  )
}
