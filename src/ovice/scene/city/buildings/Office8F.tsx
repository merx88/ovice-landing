import type { GroupProps } from '@react-three/fiber'
import { CylinderGeometry, Path, Shape, SphereGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { blockLow, boxes, disc, doorFrame, extrudeLow, ringShape, roundTop } from './low'

// The eight-storey office, after its four-view sheet: a cream block whose
// left part is eight bands of slate glass between cream ledges that stand out
// past its left side; its right part a cream wall with a tall strip of glass
// in an orange arch, three orange portholes on its right side; a cream porch
// round the door at its foot; on its back a column of long rounded windows,
// a grey pipe and an orange one down to a service box, and a grey pipe down
// its back corner from the roof; on the roof an orange rim, a satellite dish
// on an orange drum, a box with two orange lights and an air unit.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it.

const W = 2.2
const D = 1.7
const PLINTH = 0.06
const STOREY = 0.415
const STOREYS = 8
const TOP = PLINTH + STOREY * STOREYS
const FRONT = D / 2
const BACK = -D / 2
const RIGHT = W / 2
/** How far the glass bands stand back from the front of the right wall. */
const RECESS = 0.1
/** The right part's wall: from here to the right edge, the whole height. */
const WALL_LEFT = -0.08
const wallX = (WALL_LEFT + RIGHT) / 2
/** The height of the floor line `k` storeys up. */
const floor = (k: number) => PLINTH + STOREY * k

/** A rounded rectangle `width` × `height` round the origin, each corner in `steps` straight pieces: fewer than the shared one's. */
function rect(width: number, height: number, round: number, steps = 2): Shape {
  return traceRect(new Shape(), width, height, round, steps, false)
}
/** A frame: `rect` with a hole `wall` in from its edge. */
function frame(width: number, height: number, round: number, wall: number, steps = 2): Shape {
  const shape = rect(width, height, round, steps)
  shape.holes.push(traceRect(new Path(), width - wall * 2, height - wall * 2, Math.max(0.01, round - wall), steps, true))
  return shape
}
function traceRect<T extends Path>(path: T, width: number, height: number, round: number, steps: number, clockwise: boolean): T {
  const [x, y] = [width / 2, height / 2]
  const r = Math.min(round, x, y)
  const corners = [
    [x - r, -y + r, -Math.PI / 2],
    [x - r, y - r, 0],
    [-x + r, y - r, Math.PI / 2],
    [-x + r, -y + r, Math.PI],
  ] as const
  const points: [number, number][] = []
  for (const [cx, cy, from] of corners)
    for (let step = 0; step <= steps; step++) {
      const angle = from + ((Math.PI / 2) * step) / steps
      points.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r])
    }
  if (clockwise) points.reverse()
  points.forEach(([px, py], k) => (k === 0 ? path.moveTo(px, py) : path.lineTo(px, py)))
  return path
}
/** A block on a rounded plan `width` × `depth` round (x, z), from `base` up `height`. */
function slab(width: number, depth: number, corner: number, base: number, height: number, bevel: number, x: number, z: number): BufferGeometry {
  return blockLow(rect(width, depth, corner), base, height, Math.min(bevel, 0.025)).translate(x, 0, z)
}
/** A pipe of `radius` from `a` to `b`, straight along one axis. */
function pipe(a: readonly [number, number, number], b: readonly [number, number, number], radius = 0.025): BufferGeometry {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const geometry = new CylinderGeometry(radius, radius, Math.hypot(dx, dy, dz), 6)
  if (Math.abs(dx) > 1e-6) geometry.rotateZ(Math.PI / 2)
  else if (Math.abs(dz) > 1e-6) geometry.rotateX(Math.PI / 2)
  return geometry.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
}

// The plinth
const plinth = slab(W + 0.18, D + 0.18, 0.26, 0, PLINTH, 0.02, 0, 0)

// The body: the left block, its front set back behind the ledges, and the right wall standing to the front
const coreDepth = D - RECESS
const coreZ = -RECESS / 2
const coreFront = coreZ + coreDepth / 2
const coreRight = WALL_LEFT + 0.3
const core = slab(coreRight + W / 2, coreDepth, 0.24, PLINTH, TOP - PLINTH, 0.03, (coreRight - W / 2) / 2, coreZ)
const wall = slab(RIGHT - WALL_LEFT, D, 0.2, PLINTH, TOP - PLINTH, 0.03, wallX, 0)

// The glass: a sheet up the left block's front and one up its left side, cut into bands by the ledges, and the ground floor's
const glassLeft = -W / 2 + 0.25
const frontGlass = extrudeLow(rect(WALL_LEFT - glassLeft, TOP - PLINTH - 0.12, 0.02), 0.02, 0)
const sideGlass = extrudeLow(rect(coreDepth - 0.52, TOP - floor(1) - 0.12, 0.02), 0.02, 0).rotateY(-Math.PI / 2)
const wallGroundGlass = extrudeLow(rect(RIGHT - WALL_LEFT - 0.42, STOREY - 0.08, 0.02), 0.02, 0)
const mullions = boxes(
  [-0.7, -0.4].flatMap((x) => Array.from({ length: STOREYS }, (_, k) => [0.022, STOREY - 0.12, 0.02, x, floor(k) + STOREY / 2 + 0.01, coreFront + 0.02] as const)),
)

// The ledges between the bands, standing out past the left side and over the arch's left leg
const LEDGE = { right: 0.34, back: BACK + 0.32, front: FRONT + 0.07, out: 0.12 } as const
const ledges = mergeGeometries([
  ...Array.from({ length: STOREYS - 1 }, (_, k) =>
    slab(LEDGE.right + W / 2 + LEDGE.out, LEDGE.front - LEDGE.back, 0.24, floor(k + 1) - 0.065, 0.13, 0.025, (LEDGE.right - W / 2 - LEDGE.out) / 2, (LEDGE.front + LEDGE.back) / 2),
  ),
  // The lip round the roof
  slab(W + 0.06, D + 0.06, 0.26, TOP - 0.05, 0.1, 0.03, 0, 0),
])
const roofRim = blockLow(frame(W - 0.06, D - 0.06, 0.22, 0.05), TOP + 0.05, 0.03, 0.01)

// The right wall's front: a tall strip of glass in an orange arch, with bars
const STRIP = { x: wallX + 0.06, width: 0.42, from: floor(1) + 0.04, to: TOP - 0.16 } as const
const strip = extrudeLow(roundTop(STRIP.width, STRIP.to - STRIP.from, 0.2), 0.03, 0)
const arch = extrudeLow(doorFrame(STRIP.width + 0.14, STRIP.to - STRIP.from + 0.08, 0.28, 0.07, 4), 0.05, 0.015)
const stripBars = boxes([
  [0.022, STRIP.to - STRIP.from - 0.2, 0.02, STRIP.x, (STRIP.from + STRIP.to) / 2 - 0.1, FRONT + 0.03],
  ...Array.from({ length: STOREYS - 2 }, (_, k) => [STRIP.width - 0.02, 0.022, 0.02, STRIP.x, floor(k + 2), FRONT + 0.03] as const),
])

// The porch round the door: a cream frame standing out, glass doors in it, orange handles
const PORCH = { x: 0.3, width: 0.86, height: floor(1) + 0.04 } as const
const porch = extrudeLow(doorFrame(PORCH.width, PORCH.height - PLINTH, 0.08, 0.09), 0.22, 0.025)
const porchGlass = extrudeLow(rect(PORCH.width - 0.18, PORCH.height - PLINTH - 0.1, 0.02), 0.02, 0)
const doorBars = boxes([
  [0.022, PORCH.height - PLINTH - 0.12, 0.02, -0.2, (PORCH.height - PLINTH) / 2 - 0.04, 0.012],
  [0.022, PORCH.height - PLINTH - 0.12, 0.02, 0.2, (PORCH.height - PLINTH) / 2 - 0.04, 0.012],
])
const handles = boxes([
  [0.022, 0.1, 0.025, -0.04, 0.2, 0.015],
  [0.022, 0.1, 0.025, 0.04, 0.2, 0.015],
])

// The right side: three orange portholes
const PORTS = [floor(4), floor(5) + 0.2, floor(6) + 0.4] as const
const portRing = extrudeLow(ringShape(0.13, 0.08, 12), 0.05, 0.012).rotateY(Math.PI / 2)
const portGlass = extrudeLow(disc(0.085, 12), 0.02, 0).rotateY(Math.PI / 2)

// The back: long rounded windows up the left half
const BACK_X = -0.5
const pillFrame = extrudeLow(frame(0.62, 0.26, 0.13, 0.05), 0.04, 0.012).rotateY(Math.PI)
const pillGlass = extrudeLow(rect(0.54, 0.18, 0.09), 0.02, 0).rotateY(Math.PI)

// The back's right half: a grey pipe with a bar on top, an orange one down to a service box, and a grey pipe down the corner from the roof
const PIPE_X = 0.42
const greyPipes = mergeGeometries([
  pipe([PIPE_X, floor(3), BACK - 0.04], [PIPE_X, floor(7) + 0.1, BACK - 0.04]),
  pipe([RIGHT - 0.12, 0.3, BACK - 0.05], [RIGHT - 0.12, TOP + 0.12, BACK - 0.05], 0.03),
  pipe([RIGHT - 0.12, TOP + 0.12, BACK - 0.05], [RIGHT - 0.12, TOP + 0.12, -0.05], 0.03),
  pipe([0.2, TOP + 0.12, -0.05], [RIGHT - 0.12, TOP + 0.12, -0.05], 0.03),
])
const pipeBar = boxes([[0.32, 0.05, 0.05, PIPE_X - 0.02, floor(7) + 0.12, BACK - 0.04]])
const orangePipe = mergeGeometries([
  pipe([0.7, 0.42, BACK - 0.04], [0.7, floor(3), BACK - 0.04]),
  pipe([PIPE_X, floor(3), BACK - 0.04], [0.7, floor(3), BACK - 0.04]),
])
const serviceBox = slab(0.4, 0.14, 0.04, PLINTH, 0.34, 0.02, 0.72, BACK - 0.04)
const serviceSlats = boxes([0, 1, 2].map((k) => [0.22, 0.025, 0.02, 0.68, PLINTH + 0.09 + k * 0.08, BACK - 0.115] as const))
const serviceDots = boxes([
  [0.04, 0.04, 0.02, 0.86, PLINTH + 0.26, BACK - 0.115],
  [0.04, 0.04, 0.02, 0.86, PLINTH + 0.1, BACK - 0.115],
])

// The roof: a satellite dish on an orange drum, a box with two orange lights, an air unit with a grille
const DISH = { x: -0.5, z: 0.05 } as const
const dishDrum = blockLow(disc(0.24, 12), TOP + 0.05, 0.14, 0.03).translate(DISH.x, 0, DISH.z)
const dishPost = new CylinderGeometry(0.03, 0.04, 0.16, 8)
// A shallow solid dish in 12 sides, wide at its top, before it is tilted: a single-sided bowl would vanish seen from behind
const dishBowl = new CylinderGeometry(0.28, 0.07, 0.1, 12)
const dishArm = new CylinderGeometry(0.012, 0.012, 0.26, 6)
const dishFeed = new SphereGeometry(0.04, 8, 6)
const lightBox = slab(0.16, 0.24, 0.03, TOP + 0.05, 0.2, 0.02, -0.05, 0.0)
const lightDots = boxes([
  [0.05, 0.05, 0.02, -0.05, TOP + 0.2, 0.12],
  [0.05, 0.05, 0.02, -0.05, TOP + 0.12, 0.12],
])
const airUnit = slab(0.5, 0.4, 0.08, TOP + 0.05, 0.3, 0.03, 0.5, -0.1)
const grille = boxes([
  ...[0, 1, 2, 3].map((k) => [0.32, 0.025, 0.02, 0.5, TOP + 0.13 + k * 0.05, 0.105] as const),
  ...[0, 1, 2, 3].map((k) => [0.32, 0.02, 0.03, 0.5, TOP + 0.355, -0.22 + k * 0.08] as const),
])

/** The eight-storey office: banded glass on the left, a glass strip in an orange arch on the right, a dish on its roof. */
export function Office8F(props: GroupProps) {
  return (
    <group {...props}>
      <mesh geometry={plinth} material={toy('putty')} receiveShadow />
      <mesh geometry={core} material={toy('cream')} castShadow receiveShadow />
      <mesh geometry={wall} material={toy('cream')} castShadow receiveShadow />
      {/* The glass bands and their bars */}
      <mesh
        geometry={frontGlass}
        material={toy('slateGlass')}
        position={[(glassLeft + WALL_LEFT) / 2, (PLINTH + TOP) / 2 - 0.02, coreFront + 0.005]}
        userData={LIGHTS}
      />
      <mesh geometry={sideGlass} material={toy('slateGlass')} position={[-W / 2 - 0.005, (floor(1) + TOP) / 2, coreZ]} userData={LIGHTS} />
      <mesh geometry={wallGroundGlass} material={toy('slateGlass')} position={[wallX, PLINTH + STOREY / 2, FRONT + 0.005]} userData={LIGHTS} />
      <mesh geometry={mullions} material={toy('gunmetal')} />
      <mesh geometry={ledges} material={toy('cream')} castShadow />
      <mesh geometry={roofRim} material={toy('orange')} />
      {/* The right wall's strip of glass in its arch */}
      <mesh geometry={strip} material={toy('slateGlass')} position={[STRIP.x, STRIP.from, FRONT + 0.005]} userData={LIGHTS} />
      <mesh geometry={arch} material={toy('orange')} position={[STRIP.x, STRIP.from - 0.04, FRONT + 0.02]} />
      <mesh geometry={stripBars} material={toy('gunmetal')} />
      {/* The porch and its doors */}
      <group position={[PORCH.x, PLINTH, FRONT + 0.1]}>
        <mesh geometry={porch} material={toy('cream')} castShadow />
        <mesh geometry={porchGlass} material={toy('slateGlass')} position={[0, (PORCH.height - PLINTH - 0.1) / 2, -0.06]} userData={LIGHTS} />
        <group position-z={-0.06}>
          <mesh geometry={doorBars} material={toy('gunmetal')} />
          <mesh geometry={handles} material={toy('orange')} />
        </group>
      </group>
      {/* The right side's portholes */}
      {PORTS.map((y) => (
        <group key={y} position={[RIGHT, y, 0.15]}>
          <mesh geometry={portRing} material={toy('orange')} position-x={0.02} castShadow />
          <mesh geometry={portGlass} material={toy('slateGlass')} position-x={0.01} userData={LIGHTS} />
        </group>
      ))}
      {/* The back */}
      {Array.from({ length: STOREYS - 1 }, (_, k) => (
        <group key={k} position={[BACK_X, floor(k + 1) + STOREY / 2 + 0.02, BACK]}>
          <mesh geometry={pillFrame} material={toy('cream')} position-z={-0.02} />
          <mesh geometry={pillGlass} material={toy('slateGlass')} position-z={-0.01} userData={LIGHTS} />
        </group>
      ))}
      <mesh geometry={greyPipes} material={toy('gunmetal')} />
      <mesh geometry={pipeBar} material={toy('creamShade')} />
      <mesh geometry={orangePipe} material={toy('orange')} />
      <mesh geometry={serviceBox} material={toy('creamShade')} />
      <mesh geometry={serviceSlats} material={toy('gunmetal')} />
      <mesh geometry={serviceDots} material={toy('orange')} />
      {/* The roof */}
      <mesh geometry={dishDrum} material={toy('orange')} castShadow />
      <group position={[DISH.x, 0, DISH.z]}>
        <mesh geometry={dishPost} material={toy('gunmetal')} position-y={TOP + 0.27} />
        <group position-y={TOP + 0.42} rotation={[0.45, 0, -0.45]}>
          <mesh geometry={dishBowl} material={toy('cream')} castShadow />
          <mesh geometry={dishArm} material={toy('gunmetal')} position={[-0.04, 0.16, 0]} rotation-z={0.3} />
          <mesh geometry={dishFeed} material={toy('orange')} position={[-0.08, 0.28, 0]} />
        </group>
      </group>
      <mesh geometry={lightBox} material={toy('cream')} />
      <mesh geometry={lightDots} material={toy('orange')} />
      <mesh geometry={airUnit} material={toy('creamShade')} castShadow />
      <mesh geometry={grille} material={toy('gunmetal')} />
    </group>
  )
}
