import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, CylinderGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { roundedRectShape } from '../../geometry'
import { glow, toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { blockLow, extrudeLow, lumps, type Lump } from './low'

// The green office, after its four-view sheet: a cream tower on the left, its
// front a tall strip of glass, an orange band and a cap with three antennas
// on top, an orange sign on its left side; on the right a wing of four floors
// of glass between cream slabs, its top two set back, a roof terrace on it
// behind a railing, with leaves hanging over its front; an entrance bay in
// the middle of its front under an orange canopy, a lamp either side of its
// door; an orange planter on the second floor; and a planter at either front
// corner of the plinth.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in 4 pieces, glass
// opaque and nothing behind it, leaves a few lumps of 20 faces each.

const W = 2.3
const D = 1.9
const PLINTH = 0.08
/** The tower: from the left edge, this wide, the whole depth. */
const TOWER = { width: 0.76, top: 2.3, corner: 0.2 } as const
const towerX = -W / 2 + TOWER.width / 2
/** The wing: from inside the tower's right side to the right edge. */
const WING = { left: -W / 2 + TOWER.width - 0.06, right: W / 2, corner: 0.2, setback: 0.24 } as const
const wingWidth = WING.right - WING.left
const wingX = (WING.left + WING.right) / 2

/** A rounded rectangle on the ground, `width` × `depth`, its middle at (x, z). */
const plan = (width: number, depth: number, corner: number) => roundedRectShape(width, depth, corner)
/** A block on the ground's plan, `width` × `depth` round its middle, from `base` up `height`, placed at (x, z). */
function slab(width: number, depth: number, corner: number, base: number, height: number, bevel: number, x: number, z: number): BufferGeometry {
  return blockLow(plan(width, depth, corner), base, height, bevel).translate(x, 0, z)
}

// The plinth, and the planters at its front corners
const plinth = slab(W + 0.1, D + 0.1, 0.24, 0, PLINTH, 0.03, 0, 0)
const planter = new BoxGeometry(0.34, 0.12, 0.26)

// The tower: its body, the glass strip on its front, the band and cap on top, the antennas, the sign
const tower = slab(TOWER.width, D, TOWER.corner, PLINTH, TOWER.top - PLINTH, 0.025, towerX, 0)
const STRIP = { width: 0.36, from: PLINTH + 0.1, to: 2.08 } as const
const strip = extrudeLow(roundedRectShape(STRIP.width, STRIP.to - STRIP.from, 0.16), 0.03, 0.01)
const stripBars = mergeGeometries([
  ...[0.34, 0.72, 1.1, 1.48].map((y) => new BoxGeometry(STRIP.width - 0.02, 0.018, 0.02).translate(0, y - (STRIP.to - STRIP.from) / 2, 0)),
  new BoxGeometry(0.018, STRIP.to - STRIP.from - 0.2, 0.02).translate(0, -0.05, 0),
])
const towerBand = slab(TOWER.width + 0.06, D * 0.72 + 0.06, TOWER.corner + 0.03, TOWER.top - 0.02, 0.08, 0.02, towerX, -D * 0.12)
const towerCap = slab(TOWER.width - 0.08, D * 0.72 - 0.1, TOWER.corner, TOWER.top + 0.06, 0.16, 0.025, towerX, -D * 0.12)
const capTop = slab(0.4, 0.5, 0.08, TOWER.top + 0.22, 0.06, 0.02, towerX, -D * 0.12)
const antennas = mergeGeometries([
  new CylinderGeometry(0.025, 0.025, 0.4, 8).translate(-0.1, 0.2, 0),
  new CylinderGeometry(0.022, 0.022, 0.28, 8).translate(0.02, 0.14, 0),
  new CylinderGeometry(0.02, 0.02, 0.16, 8).translate(0.12, 0.08, 0),
])
const sign = extrudeLow(roundedRectShape(0.28, 0.17, 0.04), 0.06, 0.02)
const signBars = mergeGeometries([new BoxGeometry(0.16, 0.025, 0.012).translate(0, 0.03, 0), new BoxGeometry(0.16, 0.025, 0.012).translate(0, -0.03, 0)])

// The wing: four floors, each a band of glass under a cream slab; the top two set back from the front
const backZ = -WING.setback / 2
const FLOORS = [
  { from: PLINTH, glassTo: 0.38, slabTo: 0.56, back: false },
  { from: 0.56, glassTo: 0.8, slabTo: 1.0, back: false },
  { from: 1.0, glassTo: 1.22, slabTo: 1.42, back: true },
] as const
const wingGlass = FLOORS.map(({ from, glassTo, back }) =>
  slab(wingWidth - 0.14, (back ? D - WING.setback : D) - 0.14, WING.corner - 0.07, from, glassTo - from, 0.01, wingX, back ? backZ : 0),
)
const wingSlabs = FLOORS.map(({ glassTo, slabTo, back }) => slab(wingWidth, back ? D - WING.setback : D, WING.corner, glassTo, slabTo - glassTo, 0.025, wingX, back ? backZ : 0))
/** The top floor: glass on its right, a cream wall on its left where the leaves hang, under a slab. */
const TOP = { from: 1.42, glassTo: 1.64, slabTo: 1.84, split: 0.18 } as const
const topRightWidth = WING.right - TOP.split
const topGlass = slab(topRightWidth - 0.14, D - WING.setback - 0.14, WING.corner - 0.07, TOP.from, TOP.glassTo - TOP.from, 0.01, (TOP.split + WING.right) / 2, backZ)
const topWall = slab(TOP.split - WING.left, D - WING.setback - 0.04, 0.06, TOP.from, TOP.glassTo - TOP.from, 0.02, (WING.left + TOP.split) / 2, backZ)
const topSlab = slab(wingWidth, D - WING.setback, WING.corner, TOP.glassTo, TOP.slabTo - TOP.glassTo, 0.025, wingX, backZ)
/** The mullions down the front of each band of glass. */
const mullions = mergeGeometries(
  [...FLOORS.map(({ from, glassTo, back }) => ({ from, to: glassTo, z: back ? D / 2 - WING.setback : D / 2, left: WING.left + 0.1 })), { from: TOP.from, to: TOP.glassTo, z: D / 2 - WING.setback, left: TOP.split + 0.1 }].flatMap(({ from, to, z, left }) => {
    const across = WING.right - 0.12 - left
    return [0, 1, 2, 3, 4].map((k) => new BoxGeometry(0.02, to - from, 0.02).translate(left + (across * k) / 4, (from + to) / 2, z - 0.062))
  }),
)

// The roof terrace: a deck in its rim, a railing round it
const TERRACE = { y: TOP.slabTo, width: wingWidth - 0.16, depth: D - WING.setback - 0.16 } as const
const deck = slab(TERRACE.width, TERRACE.depth, WING.corner - 0.08, TERRACE.y, 0.02, 0.005, wingX, backZ)
// Four straight bars: at the city's scale its rounded corners do not show
const rail = mergeGeometries([
  new BoxGeometry(TERRACE.width, 0.022, 0.022).translate(wingX, TERRACE.y + 0.15, backZ + TERRACE.depth / 2 - 0.015),
  new BoxGeometry(TERRACE.width, 0.022, 0.022).translate(wingX, TERRACE.y + 0.15, backZ - TERRACE.depth / 2 + 0.015),
  new BoxGeometry(0.022, 0.022, TERRACE.depth).translate(wingX - TERRACE.width / 2 + 0.015, TERRACE.y + 0.15, backZ),
  new BoxGeometry(0.022, 0.022, TERRACE.depth).translate(wingX + TERRACE.width / 2 - 0.015, TERRACE.y + 0.15, backZ),
])
const railPosts = mergeGeometries(
  [
    [-0.5, 0.5],
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [0, 0.5],
    [0, -0.5],
    [-0.5, 0],
    [0.5, 0],
  ].map(([fx, fz]) => new BoxGeometry(0.02, 0.14, 0.02).translate(wingX + fx * (TERRACE.width - 0.03), TERRACE.y + 0.08, backZ + fz * (TERRACE.depth - 0.03))),
)

// The entrance bay in the middle of the wing's front: a cream frame standing out, the door, its canopy and lamps
const BAY = { x: wingX - 0.05, width: 0.62, out: 0.14 } as const
const bay = slab(BAY.width, 0.3, 0.08, PLINTH, 0.5, 0.025, BAY.x, D / 2 - 0.15 + BAY.out)
const door = new BoxGeometry(0.3, 0.32, 0.02)
const canopy = extrudeLow(roundedRectShape(0.4, 0.06, 0.03), 0.16, 0.02)
const lamp = new BoxGeometry(0.035, 0.1, 0.02)
// The orange planter on the second floor, and the canopy over the third floor's window
const balcony = slab(0.7, 0.18, 0.05, 1.0, 0.07, 0.02, wingX - 0.1, D / 2 - WING.setback + 0.1)
const upperCanopy = slab(0.5, 0.12, 0.04, 1.24, 0.04, 0.015, wingX - 0.1, D / 2 - WING.setback + 0.04)

// The leaves: lumps of 20 faces, light on top and dark under (`docs/3d-asset-rules.md`)
const bush = (x: number, y: number, z: number, s = 1): Lump[] => [
  { at: [x - 0.07 * s, y + 0.05 * s, z], size: [0.08 * s, 0.07 * s, 0.08 * s] },
  { at: [x + 0.06 * s, y + 0.06 * s, z + 0.02 * s], size: [0.085 * s, 0.075 * s, 0.08 * s] },
  { at: [x, y + 0.11 * s, z - 0.01 * s], size: [0.08 * s, 0.07 * s, 0.075 * s] },
]
const bushShade = (x: number, y: number, z: number, s = 1): Lump[] => [{ at: [x, y + 0.03 * s, z + 0.01 * s], size: [0.13 * s, 0.05 * s, 0.09 * s] }]
/** A strand hanging from the terrace's edge: lumps stretched downward, longest in the middle. */
const strand = (x: number, length: number, z: number): Lump[] =>
  [0, 1, 2].map((k) => ({ at: [x + (k % 2 ? 0.015 : -0.015), TERRACE.y - 0.04 - k * (length / 3), z], size: [0.055, length / 4, 0.04] }) as Lump)
const frontZ = D / 2 - WING.setback + 0.02
const leafLight = lumps([
  ...bush(-W / 2 + 0.22, PLINTH + 0.12, D / 2 - 0.08),
  ...bush(W / 2 - 0.22, PLINTH + 0.12, D / 2 - 0.08),
  ...bush(wingX - 0.25, 1.07, frontZ + 0.08, 0.8),
  ...bush(wingX + 0.05, 1.07, frontZ + 0.08, 0.8),
  ...bush(WING.left + 0.2, TERRACE.y, backZ - 0.35, 1.1),
  { at: [WING.left + 0.18, TERRACE.y - 0.03, frontZ + 0.02], size: [0.11, 0.06, 0.06] },
  { at: [WING.left + 0.38, TERRACE.y - 0.03, frontZ + 0.02], size: [0.1, 0.06, 0.06] },
])
const leafDark = lumps([
  ...bushShade(-W / 2 + 0.22, PLINTH + 0.12, D / 2 - 0.08),
  ...bushShade(W / 2 - 0.22, PLINTH + 0.12, D / 2 - 0.08),
  ...strand(WING.left + 0.12, 0.3, frontZ + 0.02),
  ...strand(WING.left + 0.24, 0.4, frontZ + 0.025),
  ...strand(WING.left + 0.36, 0.26, frontZ + 0.02),
  ...strand(WING.left + 0.46, 0.34, frontZ + 0.02),
])

/** The green office: a cream tower with a strip of glass, a wing of glass floors stepping back to a roof terrace, leaves on its ledges. */
export function Office4FA(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={plinth} material={toy('cream')} receiveShadow />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={planter} material={toy('cream')} position={[s * (W / 2 - 0.22), PLINTH + 0.06, D / 2 - 0.08]} />
      ))}
      {/* The tower */}
      <mesh geometry={tower} material={toy('cream')} castShadow receiveShadow />
      <group position={[towerX, (STRIP.from + STRIP.to) / 2, D / 2 + 0.005]}>
        <mesh geometry={strip} material={toy('slateGlass')} userData={LIGHTS} />
        <mesh geometry={stripBars} material={toy('creamShade')} position-z={0.02} />
      </group>
      <mesh geometry={towerBand} material={toy('orange')} />
      <mesh geometry={towerCap} material={toy('cream')} castShadow />
      <mesh geometry={capTop} material={toy('orange')} />
      <mesh geometry={antennas} material={toy('orange')} position={[towerX, TOWER.top + 0.28, -D * 0.12]} />
      <group position={[-W / 2 - 0.02, 1.25, 0.45]} rotation-y={-Math.PI / 2}>
        <mesh geometry={sign} material={toy('orange')} />
        <mesh geometry={signBars} material={toy('cream')} position-z={0.035} />
      </group>
      {/* The wing */}
      {wingGlass.map((geometry, k) => (
        <mesh key={`g${k}`} geometry={geometry} material={toy('slateGlass')} userData={LIGHTS} />
      ))}
      {wingSlabs.map((geometry, k) => (
        <mesh key={`s${k}`} geometry={geometry} material={toy('cream')} castShadow receiveShadow />
      ))}
      <mesh geometry={topGlass} material={toy('slateGlass')} userData={LIGHTS} />
      <mesh geometry={topWall} material={toy('cream')} />
      <mesh geometry={topSlab} material={toy('cream')} castShadow />
      <mesh geometry={mullions} material={toy('creamShade')} />
      {/* The roof terrace */}
      <mesh geometry={deck} material={toy('deckWood')} />
      <mesh geometry={rail} material={toy('gunmetal')} />
      <mesh geometry={railPosts} material={toy('gunmetal')} />
      {/* The entrance, the planter on the second floor, the canopy over the third */}
      <mesh geometry={bay} material={toy('cream')} castShadow />
      <mesh geometry={door} material={toy('slateGlass')} position={[BAY.x, PLINTH + 0.17, D / 2 + BAY.out + 0.005]} userData={LIGHTS} />
      <mesh geometry={canopy} material={toy('orange')} rotation-x={-Math.PI / 2} position={[BAY.x, PLINTH + 0.37, D / 2 + BAY.out + 0.04]} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={lamp} material={glow('noteYellow', 0.7)} position={[BAY.x + s * 0.21, PLINTH + 0.2, D / 2 + BAY.out + 0.01]} />
      ))}
      <mesh geometry={balcony} material={toy('orange')} />
      <mesh geometry={upperCanopy} material={toy('orange')} />
      {/* The leaves */}
      <mesh geometry={leafLight} material={toy('leaf')} />
      <mesh geometry={leafDark} material={toy('leafDark')} />
    </group>
  )
}
