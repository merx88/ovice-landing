import type { GroupProps } from '@react-three/fiber'
import { BoxGeometry, CylinderGeometry, Path, Shape, TorusGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { RetroColor } from '../../retro/palette'
import { glow, toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { blockLow, doorFrame, extrudeLow, lumps, roundTop } from './low'

// Claude's headquarters, after its four-view sheet: two wide storeys of cream
// on a grey plinth, orange bands round them, a band of glass round the upper
// storey and glass either side of the entrance below. In the middle of the
// front a tall orange arch full of glass with Claude's cream star in it,
// between two cream pylons with lit slots; under it a dark canopy lit along
// its front over glass doors and steps; the arch runs back over the roof as a
// glass vault. Yellow planters of round shrubs either side of the steps and at
// the corners; on the roof grey units with vents and a pipe. The sides and the
// back: a door, small lit windows, a vent.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it, the shrubs a few lumps.

const W = 2.24
const D = 1.0
/** The body's front and back: it stands back on its plinth, for the steps in front. */
const FRONT = 0.4
const BACK = FRONT - D
const MID_Z = (FRONT + BACK) / 2
const PLINTH = 0.05
/** The storeys: the lower's glass, the band between them, the upper's glass, the roof. */
const LOWER = { from: 0.13, to: 0.37 } as const
const BETWEEN = { from: 0.4, to: 0.46 } as const
const UPPER = { from: 0.5, to: 0.72 } as const
const ROOF = { from: 0.77, to: 0.87 } as const
/** The arch: its half width outside, and its top. */
const ARCH = { half: 0.34, top: 1.04, wall: 0.08 } as const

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
const slab = (width: number, depth: number, r: number, base: number, height: number, bevel: number, x = 0, z = MID_Z) =>
  blockLow(rounded(width, depth, r), base, height, bevel).translate(x, 0, z)

// Every part is gathered by its colour, so that the building is a few meshes
const parts = new Map<string, BufferGeometry[]>()
const add = (key: string, ...geometries: BufferGeometry[]) => parts.set(key, [...(parts.get(key) ?? []), ...geometries])

// The plinth: grey, with a lighter top, reaching out in front for the steps and the planters
add('companyCharcoal', slab(W + 0.12, 1.36, 0.12, 0, PLINTH - 0.015, 0.012, 0, 0))
add('roofGray', slab(W + 0.08, 1.32, 0.1, PLINTH - 0.015, 0.015, 0.005, 0, 0))

// The body, storey by storey: cream walls, the upper storey's glass all round set in, orange bands, the roof with its rim and dark deck
add('companyCream', slab(W, D, 0.14, PLINTH, BETWEEN.from - PLINTH, 0.02))
add('companyCream', slab(W + 0.03, D + 0.03, 0.15, BETWEEN.from - 0.03, 0.03, 0.01))
add('burntOrange', slab(W + 0.05, D + 0.05, 0.16, BETWEEN.from, BETWEEN.to - BETWEEN.from, 0.015))
add('companyCream', slab(W, D, 0.14, BETWEEN.to, UPPER.from - BETWEEN.to, 0.01))
add('glass', slab(W - 0.04, D - 0.04, 0.12, UPPER.from, UPPER.to - UPPER.from, 0))
add('burntOrange', slab(W + 0.05, D + 0.05, 0.16, UPPER.to, ROOF.from - UPPER.to, 0.015))
add('companyCream', slab(W + 0.08, D + 0.08, 0.17, ROOF.from, ROOF.to - ROOF.from, 0.03))
add('companyCream', blockLow(frameShape(W + 0.06, D + 0.06, 0.16, 0.09), ROOF.to, 0.03, 0.01).translate(0, 0, MID_Z))
add('companyCharcoal', slab(W - 0.1, D - 0.1, 0.1, ROOF.to - 0.01, 0.02, 0, 0, MID_Z))

/** Mullions up the upper storey's glass: along the front and back at `xs`, and along the sides at `zs`. */
function mullions(xs: readonly number[], zs: readonly number[]) {
  const height = UPPER.to - UPPER.from
  const y = (UPPER.from + UPPER.to) / 2
  for (const x of xs) add('companyCharcoal', new BoxGeometry(0.018, height, 0.02).translate(x, y, FRONT - 0.015), new BoxGeometry(0.018, height, 0.02).translate(x, y, BACK + 0.015))
  for (const z of zs) add('companyCharcoal', ...[-1, 1].map((side) => new BoxGeometry(0.02, height, 0.018).translate((side * W) / 2 - side * 0.015, y, z)))
}
const wingXs = [0.5, 0.66, 0.82, 0.98].flatMap((x) => [x, -x])
mullions(wingXs, [-0.4, -0.2, 0, 0.2])
add('companyCharcoal', ...[-0.4, -0.2, 0, 0.2, 0.4].map((x) => new BoxGeometry(0.018, UPPER.to - UPPER.from, 0.02).translate(x, (UPPER.from + UPPER.to) / 2, BACK + 0.015)))

// The lower storey's front: glass either side of the entrance, in cream frames
for (const side of [-1, 1]) {
  const x = side * 0.74
  add('glass', new BoxGeometry(0.6, LOWER.to - LOWER.from, 0.02).translate(x, (LOWER.from + LOWER.to) / 2, FRONT + 0.003))
  add('companyCharcoal', ...[-0.15, 0, 0.15].map((dx) => new BoxGeometry(0.016, LOWER.to - LOWER.from, 0.02).translate(x + dx, (LOWER.from + LOWER.to) / 2, FRONT + 0.008)))
}

/** Lit windows and a door on a side or the back: `face` turns a front-facing part onto it. */
type Face = (geometry: BufferGeometry) => BufferGeometry
const onRight: Face = (geometry) => geometry.rotateY(Math.PI / 2).translate(W / 2, 0, MID_Z)
const onLeft: Face = (geometry) => geometry.rotateY(-Math.PI / 2).translate(-W / 2, 0, MID_Z)
const onBack: Face = (geometry) => geometry.rotateY(Math.PI).translate(0, 0, BACK)
function sideFace(face: Face) {
  add('companyCharcoal', face(new BoxGeometry(0.16, 0.26, 0.02).translate(-0.05, PLINTH + 0.13, 0.005)))
  for (const x of [-0.27, 0.17]) add('lit', face(new BoxGeometry(0.12, 0.08, 0.02).translate(x, 0.28, 0.006)))
}
sideFace(onRight)
sideFace(onLeft)
add('companyCharcoal', onBack(new BoxGeometry(0.18, 0.28, 0.02).translate(-0.05, PLINTH + 0.14, 0.005)), onBack(new BoxGeometry(0.2, 0.12, 0.03).translate(0.15, PLINTH + 0.07, 0.01)))
for (const x of [-0.75, -0.6, 0.6, 0.75]) add('lit', onBack(new BoxGeometry(0.13, 0.07, 0.02).translate(x, 0.26, 0.006)))
add('roofGray', ...[-0.38, 0.38].map((x) => onBack(new BoxGeometry(0.03, LOWER.to - PLINTH, 0.03).translate(x, (LOWER.to + PLINTH) / 2, 0.02))))

// The entrance: two cream pylons with lit slots and orange insets, the orange arch of glass with the star, the canopy, the doors and the steps
for (const side of [-1, 1]) {
  const x = side * (ARCH.half + 0.07)
  add('companyCream', slab(0.14, 0.22, 0.04, PLINTH, ROOF.to - 0.02 - PLINTH, 0.02, x, FRONT + 0.02))
  add('burntOrange', new BoxGeometry(0.03, ROOF.to - 0.1 - PLINTH, 0.18).translate(x - side * 0.075, (ROOF.to - 0.1 + PLINTH) / 2, FRONT + 0.02))
  for (const [from, to] of [
    [0.12, 0.3],
    [0.52, 0.72],
  ])
    add('lit', extrudeLow(rounded(0.04, to - from, 0.018), 0.02, 0).translate(x, (from + to) / 2, FRONT + 0.13))
}
add('burntOrange', extrudeLow(doorFrame(ARCH.half * 2, ARCH.top - BETWEEN.from + 0.02, ARCH.half - 0.01, ARCH.wall, 4), 0.16, 0.03).translate(0, BETWEEN.from - 0.02, FRONT + 0.05))
const archGlass = { width: ARCH.half * 2 - ARCH.wall * 2, height: ARCH.top - ARCH.wall - BETWEEN.from + 0.02 } as const
add('glass', extrudeLow(roundTop(archGlass.width, archGlass.height, archGlass.width / 2 - 0.01, 4), 0.02, 0).translate(0, BETWEEN.from - 0.02, FRONT + 0.02))
add('companyCharcoal', ...[-0.09, 0.09].map((x) => new BoxGeometry(0.014, archGlass.height - 0.06, 0.02).translate(x, BETWEEN.from + archGlass.height / 2 - 0.05, FRONT + 0.035)))
add('companyCharcoal', ...[0.5, 0.64, 0.78].map((y) => new BoxGeometry(archGlass.width - 0.02, 0.014, 0.02).translate(0, y, FRONT + 0.035)))
/** Claude's star: twelve rounded rays round a middle, cream, on the arch's glass. */
const STAR = { y: 0.75, ray: 0.12 } as const
add('companyCream', ...Array.from({ length: 12 }, (_, k) => extrudeLow(rounded(0.026, STAR.ray, 0.012), 0.025, 0.006).translate(0, STAR.ray / 2 + 0.015, 0).rotateZ((k / 12) * Math.PI * 2).translate(0, STAR.y, FRONT + 0.05)))
// The canopy: dark, lit along its front, over the doors
const CANOPY = { y: BETWEEN.from - 0.06, z: FRONT + 0.13 } as const
add('companyCharcoal', extrudeLow(rounded(0.98, 0.3, 0.08), 0.06, 0.02).rotateX(-Math.PI / 2).translate(0, CANOPY.y, CANOPY.z))
add('lit', ...[-0.3, 0, 0.3].map((x) => new BoxGeometry(0.2, 0.014, 0.01).translate(x, CANOPY.y - 0.005, CANOPY.z + 0.152)))
add('glass', new BoxGeometry(ARCH.half * 2 - 0.08, CANOPY.y - 0.03 - PLINTH, 0.02).translate(0, (CANOPY.y - 0.03 + PLINTH) / 2, FRONT + 0.06))
add('burntOrange', ...[-1, 1].map((side) => new BoxGeometry(0.05, CANOPY.y - 0.03 - PLINTH, 0.06).translate(side * (ARCH.half - 0.04), (CANOPY.y - 0.03 + PLINTH) / 2, FRONT + 0.07)))
add('lit', ...[-0.1, -0.03, 0.03, 0.1].map((x) => new BoxGeometry(0.014, 0.16, 0.01).translate(x, PLINTH + 0.12, FRONT + 0.075)))
// The steps
add('putty', ...[0, 1, 2].map((k) => new BoxGeometry(0.62, PLINTH * 0.0 + 0.025, 0.24 - k * 0.07).translate(0, PLINTH + 0.0125 + k * 0.025, FRONT + 0.2 - k * 0.035)))

// The planters: dark bases lit along their front, yellow troughs, round shrubs
function planter(x: number, z: number, length: number, shrubs: number) {
  add('companyCharcoal', slab(length + 0.04, 0.18, 0.03, PLINTH, 0.06, 0.01, x, z))
  add('lit', new BoxGeometry(length * 0.6, 0.014, 0.01).translate(x, PLINTH + 0.03, z + 0.092))
  add('hazardYellow', slab(length, 0.15, 0.03, PLINTH + 0.06, 0.04, 0.01, x, z))
  add(
    'companyLime',
    lumps(
      Array.from({ length: shrubs }, (_, k) => ({
        at: [x - length / 2 + (length * (k + 0.5)) / shrubs, PLINTH + 0.13, z] as const,
        size: [0.06, 0.055, 0.06] as const,
      })),
    ),
  )
}
for (const side of [-1, 1]) {
  planter(side * 0.66, FRONT + 0.13, 0.42, 3)
  planter(side * 1.02, FRONT + 0.13, 0.22, 2)
}

// The vault: the arch's glass running back over the roof, ribbed, an orange arch at its back
const VAULT = { r: ARCH.half - 0.04, y: ARCH.top - ARCH.half + 0.04, from: FRONT - 0.02, to: BACK + 0.12 } as const
add('glass', new CylinderGeometry(VAULT.r, VAULT.r, VAULT.from - VAULT.to, 12, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, VAULT.y, (VAULT.from + VAULT.to) / 2))
add('companyCharcoal', ...[0.15, 0.35, 0.55, 0.75].map((at) => new TorusGeometry(VAULT.r + 0.005, 0.012, 4, 12, Math.PI).translate(0, VAULT.y, VAULT.from + (VAULT.to - VAULT.from) * at)))
add('burntOrange', extrudeLow(doorFrame(VAULT.r * 2 + 0.12, VAULT.y + VAULT.r + 0.06 - ROOF.to, VAULT.r + 0.05, 0.07, 4), 0.1, 0.025).translate(0, ROOF.to, VAULT.to))

// The roof: grey units with vents, a pipe
/** A unit on the roof, `width` × `depth` round (x, z), `height` high, its vent on top. */
function unit(x: number, z: number, width: number, depth: number, height: number) {
  add('roofGray', slab(width, depth, 0.03, ROOF.to, height, 0.015, x, z))
  add('companyCharcoal', ...[0, 1, 2, 3].map((k) => new BoxGeometry(width * 0.6, 0.012, 0.014).translate(x, ROOF.to + height + 0.002, z - depth * 0.25 + k * depth * 0.16)))
}
unit(-0.72, MID_Z - 0.12, 0.3, 0.26, 0.13)
unit(0.75, MID_Z - 0.15, 0.3, 0.26, 0.1)
unit(0.8, MID_Z + 0.2, 0.22, 0.16, 0.07)
add('roofGray', new CylinderGeometry(0.03, 0.03, 0.22, 6, 1, true).rotateZ(Math.PI / 2).translate(-0.72, ROOF.to + 0.06, MID_Z + 0.08), new TorusGeometry(0.05, 0.03, 6, 3, Math.PI / 2).translate(-0.83, ROOF.to + 0.01, MID_Z + 0.08))

/** The parts of each colour as one geometry; built once. */
const merged = [...parts].map(([key, geometries]) => {
  for (const geometry of geometries) geometry.deleteAttribute('uv')
  return [key, mergeGeometries(geometries.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry)))] as const
})
const MATERIAL = (key: string) => (key === 'lit' ? glow('noteYellow', 0.8) : key === 'glass' ? toy('slateGlass') : toy(key as RetroColor))

/** Claude's headquarters: two storeys of cream and glass, a tall orange arch with Claude's star over its entrance. */
export function ClaudeBuilding(props: GroupProps) {
  return (
    <group {...props}>
      {merged.map(([key, geometry]) => (
        <mesh key={key} geometry={geometry} material={MATERIAL(key)} userData={key === 'glass' || key === 'lit' ? LIGHTS : undefined} castShadow={key === 'companyCream'} receiveShadow={key === 'roofGray'} />
      ))}
    </group>
  )
}
