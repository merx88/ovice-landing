import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, CylinderGeometry, Path, Shape, TorusGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { RetroColor } from '../../retro/palette'
import { toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { blockLow, doorFrame, extrudeLow } from './low'

// The one-storey office, after its four-view sheet: a cream block, wide and
// low, on a paved plinth that reaches further to the front, an orange band
// round it under a thick cream roof with a raised rim. In the middle of its
// front a double glass door in an orange frame under an orange canopy, a
// window either side; a window on each side, a pipe and a meter box on the
// left; at the back a door, a pipe and a meter box, a long window of two
// panes. On the roof an air unit with a pipe bent over to the right and a
// round vent.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it.

const W = 2.1
const D = 1.3
const PLINTH = 0.06
/** Where the orange band runs round the walls, and where the roof starts. */
const BAND = { from: 0.64, to: 0.7 } as const
const ROOF = { from: BAND.to, to: 0.84 } as const
const FRONT = D / 2
const BACK = -D / 2
const LEFT = -W / 2
const RIGHT = W / 2

/** A rectangle `width` × `height` round the origin, its corners rounded by `r` in `steps` straight pieces. */
function rounded(width: number, height: number, r: number, steps = 2): Shape {
  const [w, h] = [width / 2, height / 2]
  const s = new Shape()
  const arc = (cx: number, cy: number, from: number) => {
    for (let step = 1; step <= steps; step++) {
      const angle = from + (step / steps) * (Math.PI / 2)
      s.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
    }
  }
  s.moveTo(-w + r, -h)
  s.lineTo(w - r, -h)
  arc(w - r, -h + r, -Math.PI / 2)
  s.lineTo(w, h - r)
  arc(w - r, h - r, 0)
  s.lineTo(-w + r, h)
  arc(-w + r, h - r, Math.PI / 2)
  s.lineTo(-w, -h + r)
  arc(-w + r, -h + r, Math.PI)
  return s
}
/** A frame: `rounded` with a hole `wall` in from its edge. */
function frameShape(width: number, height: number, r: number, wall: number): Shape {
  const shape = rounded(width, height, r)
  shape.holes.push(new Path(rounded(width - wall * 2, height - wall * 2, Math.max(0.005, r - wall)).getPoints().reverse()))
  return shape
}
/** A block on the ground's plan, `width` × `depth` round (x, z), from `base` up `height`. */
const slab = (width: number, depth: number, r: number, base: number, height: number, bevel: number, x = 0, z = 0) =>
  blockLow(rounded(width, depth, r), base, height, bevel).translate(x, 0, z)

type Side = 'front' | 'back' | 'right' | 'left'
/** `geometry`, made facing +z round the origin, turned to face `side` and placed `along` that wall (x, or z on a side, as seen from outside) at height `y`, `out` in front of it. */
function onWall(geometry: BufferGeometry, side: Side, along: number, y: number, out = 0): BufferGeometry {
  if (side === 'front') return geometry.translate(along, y, FRONT + out)
  if (side === 'back') return geometry.rotateY(Math.PI).translate(-along, y, BACK - out)
  if (side === 'right') return geometry.rotateY(Math.PI / 2).translate(RIGHT + out, y, -along)
  return geometry.rotateY(-Math.PI / 2).translate(LEFT - out, y, along)
}

// Every part is gathered by its colour, so that the building is a few meshes
const parts = new Map<string, BufferGeometry[]>()
const add = (key: string, ...geometries: BufferGeometry[]) => parts.set(key, [...(parts.get(key) ?? []), ...geometries])

/** A window facing out of `side`, `width` × `height` round (along, y): a pane in a cream frame, with `bays` - 1 mullions. */
function windowAt(side: Side, along: number, y: number, width: number, height: number, bays = 1) {
  add('glass', onWall(extrudeLow(rounded(width, height, 0.04), 0.03, 0), side, along, y, 0.005))
  add('creamShade', onWall(extrudeLow(frameShape(width + 0.06, height + 0.06, 0.06, 0.04), 0.04, 0.01), side, along, y, 0.015))
  for (let k = 1; k < bays; k++) add('creamShade', onWall(new BoxGeometry(0.025, height, 0.02), side, along - width / 2 + (width * k) / bays, y, 0.02))
}

// The plinth, paved, reaching further out in front than behind; the block; the band; the roof and its rim
add('putty', slab(W + 0.26, D + 0.36, 0.12, 0, PLINTH, 0.02, 0, 0.07))
add('cream', slab(W, D, 0.1, PLINTH, BAND.from - PLINTH, 0.02))
add('orange', slab(W + 0.06, D + 0.06, 0.13, BAND.from, BAND.to - BAND.from, 0.02))
add('cream', slab(W + 0.08, D + 0.08, 0.16, ROOF.from, ROOF.to - ROOF.from, 0.035))
add('cream', blockLow(frameShape(W + 0.04, D + 0.04, 0.15, 0.1), ROOF.to, 0.05, 0.015))

// The front: a double door in an orange frame under an orange canopy, a window either side
const DOOR = { width: 0.52, height: 0.5 } as const
add('orange', onWall(extrudeLow(doorFrame(DOOR.width + 0.18, DOOR.height + 0.09, 0.03, 0.09), 0.08, 0.015), 'front', 0, PLINTH, 0.02))
add('orange', onWall(extrudeLow(rounded(DOOR.width + 0.3, 0.14, 0.05), 0.2, 0.03), 'front', 0, BAND.to - 0.02, 0.06))
add('glass', onWall(new BoxGeometry(DOOR.width, DOOR.height, 0.02), 'front', 0, PLINTH + DOOR.height / 2, 0.005))
add('slateGlass', onWall(new BoxGeometry(0.015, DOOR.height, 0.02), 'front', 0, PLINTH + DOOR.height / 2, 0.015))
add('cream', ...[-0.04, 0.04].map((x) => onWall(new BoxGeometry(0.022, 0.12, 0.03), 'front', x, PLINTH + 0.27, 0.025)))
for (const x of [-0.66, 0.66]) windowAt('front', x, 0.37, 0.46, 0.3)

// The sides: a window on each, a pipe and a meter box on the left
windowAt('right', 0, 0.37, 0.56, 0.3)
windowAt('left', 0.12, 0.37, 0.5, 0.28)
/** A meter box with a pipe running up and down through it, on `side` at `along`. */
function meter(side: Side, along: number) {
  add('gunmetal', onWall(new CylinderGeometry(0.018, 0.018, BAND.from - PLINTH, 6, 1, true), side, along, (BAND.from + PLINTH) / 2, 0.03))
  add('putty', onWall(extrudeLow(rounded(0.12, 0.16, 0.02), 0.06, 0.012), side, along, 0.3, 0.04))
  add('gunmetal', ...[0.32, 0.3, 0.28].map((y) => onWall(new BoxGeometry(0.06, 0.008, 0.01), side, along, y, 0.075)))
}
meter('left', -0.38)

// The back: a door, a pipe and a meter box, a long window of two panes
add('glass', onWall(extrudeLow(rounded(0.24, 0.42, 0.02), 0.03, 0), 'back', -0.68, PLINTH + 0.21, 0.005))
add('cream', onWall(new BoxGeometry(0.018, 0.06, 0.03), 'back', -0.6, PLINTH + 0.21, 0.02))
meter('back', -0.33)
windowAt('back', 0.38, 0.47, 0.64, 0.12, 2)

// The roof: an air unit with slats, a pipe bent up and over to the right and down into the roof, a round vent
const UNIT = { x: -0.25, z: -0.05, width: 0.42, depth: 0.32, height: 0.24 } as const
const DECK = ROOF.to
add('cream', slab(UNIT.width, UNIT.depth, 0.04, DECK, UNIT.height, 0.025, UNIT.x, UNIT.z))
add('gunmetal', ...[0, 1, 2, 3].map((k) => new BoxGeometry(UNIT.width - 0.12, 0.018, 0.02).translate(UNIT.x, DECK + 0.07 + k * 0.035, UNIT.z + UNIT.depth / 2 + 0.005)))
add('gunmetal', ...[0, 1, 2].map((k) => new BoxGeometry(UNIT.width - 0.14, 0.012, 0.018).translate(UNIT.x, DECK + UNIT.height + 0.002, UNIT.z - 0.08 + k * 0.08)))
const PIPE = { r: 0.035, bend: 0.07, y: DECK + 0.16, to: UNIT.x + UNIT.width / 2 + 0.2 } as const
add(
  'gunmetal',
  new CylinderGeometry(PIPE.r, PIPE.r, PIPE.to - PIPE.bend - (UNIT.x + UNIT.width / 2), 8, 1, true)
    .rotateZ(Math.PI / 2)
    .translate((UNIT.x + UNIT.width / 2 + PIPE.to - PIPE.bend) / 2, PIPE.y, UNIT.z),
  new TorusGeometry(PIPE.bend, PIPE.r, 8, 3, Math.PI / 2).translate(PIPE.to - PIPE.bend, PIPE.y - PIPE.bend, UNIT.z),
  new CylinderGeometry(PIPE.r, PIPE.r, PIPE.y - PIPE.bend - DECK, 8, 1, true).translate(PIPE.to, (PIPE.y - PIPE.bend + DECK) / 2, UNIT.z),
  new CylinderGeometry(PIPE.r + 0.012, PIPE.r + 0.012, 0.03, 8).translate(PIPE.to, DECK + 0.015, UNIT.z),
)
add('roofGray', new CylinderGeometry(0.11, 0.11, 0.06, 12).translate(0.55, DECK + 0.03, -0.02), new CylinderGeometry(0.08, 0.08, 0.03, 12).translate(0.55, DECK + 0.075, -0.02))

/** The parts of each colour as one geometry; built once. */
const merged = [...parts].map(([key, geometries]) => {
  for (const geometry of geometries) geometry.deleteAttribute('uv')
  return [key, mergeGeometries(geometries.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry)))] as const
})
const MATERIAL = (key: string) => toy((key === 'glass' ? 'slateGlass' : key) as RetroColor)

/** The one-storey office: a wide, low cream block in an orange band, a double glass door under an orange canopy. */
export function Office1F(props: GroupProps) {
  return (
    <group {...props}>
      {merged.map(([key, geometry]) => (
        <mesh key={key} geometry={geometry} material={MATERIAL(key)} userData={key === 'glass' ? LIGHTS : undefined} castShadow={key === 'cream'} receiveShadow={key === 'putty'} />
      ))}
    </group>
  )
}
