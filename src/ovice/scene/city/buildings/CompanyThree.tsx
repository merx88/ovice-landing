import type { GroupProps } from '@react-three/fiber'
import type { ReactNode } from 'react'
import { CylinderGeometry, Path, Shape, SphereGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { glow, toy } from '../../retro/materials'
import { LIGHTS } from '../bake'
import { archShape, blockLow, boxes, doorFrame, extrudeLow, ringShape, roundTop } from './low'

// The construction company's office, after its four-view sheets (three and
// four storeys of the same family): bands of blue-grey glass between cream
// slabs standing out round the front, right and back; a narrower cream annex
// on the left, a little lower, with lime vents and a charcoal band, a lower
// step at its foot with a small door and a charcoal pipe up its left side;
// a charcoal arched entrance with a helmet sign over it, lamps beside it and
// hazard-striped blocks on the plinth. On the roof a satellite dish on the
// annex, a lamp, an air conditioner, a lime slab and three stacks at the back.
// Origin at the middle of the footprint on the ground, the front facing +z.
// Cut for the city (`docs/3d-asset-rules.md`): curves in few pieces, glass
// opaque and nothing behind it. `CompanyFour` is the same office a storey
// taller, made by `companyParts` below.

const PLINTH = 0.06
const STOREY = 0.42
/** The main block's plan: from its left (against the annex) to its right, and from its back to its front. */
const MX0 = -0.54
const MX1 = 1.07
const BACK = -0.72
const FRONT = 0.66
/** The annex: its tall column from AX0 to the main block, and the lower step from LX0 to the column. */
const AX0 = -0.86
const LX0 = -1.08
/** How far the slabs stand out of the walls. */
const OUT = 0.07
/** The entrance's middle across the front. */
const DOOR_X = 0.22

/** Geometries as one, made all unindexed first: extruded ones are, boxes and cylinders are not. */
const merge = (of: BufferGeometry[]): BufferGeometry => mergeGeometries(of.map((g) => (g.index ? g.toNonIndexed() : g)))

/** Traces a corner round (cx, cy) of radius r from angle `from` to `to` in `steps` straight pieces. */
function arc(path: Path, cx: number, cy: number, r: number, from: number, to: number, steps: number) {
  for (let step = 1; step <= steps; step++) {
    const angle = from + ((to - from) * step) / steps
    path.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r)
  }
}

/**
 * A plan on the ground from x0 to x1 and from z0 (back) to z1 (front), its corners rounded by front left,
 * front right, back right and back left, as a shape (x, -z) for `blockLow`; each corner in `steps` pieces.
 */
function plan(x0: number, x1: number, z0: number, z1: number, fl: number, fr: number, br: number, bl: number, steps = 2): Shape {
  const s = new Shape()
  s.moveTo(x0 + fl, -z1)
  s.lineTo(x1 - fr, -z1)
  arc(s, x1 - fr, -z1 + fr, fr, -Math.PI / 2, 0, steps)
  s.lineTo(x1, -z0 - br)
  arc(s, x1 - br, -z0 - br, br, 0, Math.PI / 2, steps)
  s.lineTo(x0 + bl, -z0)
  arc(s, x0 + bl, -z0 - bl, bl, Math.PI / 2, Math.PI, steps)
  s.lineTo(x0, -z1 + fl)
  arc(s, x0 + fl, -z1 + fl, fl, Math.PI, Math.PI * 1.5, steps)
  return s
}

/** A rectangle `width` × `height` round the origin, its corners rounded by `r`. */
const rect = (width: number, height: number, r: number, steps = 2) => plan(-width / 2, width / 2, -height / 2, height / 2, r, r, r, r, steps)

/** A block on the ground, `width` × `depth` round (x, z), from `base` up `height`. */
const block = (width: number, depth: number, corner: number, base: number, height: number, bevel: number, x: number, z: number) =>
  blockLow(rect(width, depth, corner), base, height, bevel).translate(x, 0, z)

/** The polygon `points` cut to what lies between x = 0 and x = `width`. */
function clip(points: [number, number][], width: number): [number, number][] {
  const side = (inside: (p: [number, number]) => boolean, edge: number) => (polygon: [number, number][]) => {
    const out: [number, number][] = []
    polygon.forEach((p, at) => {
      const q = polygon[(at + 1) % polygon.length]
      const [pin, qin] = [inside(p), inside(q)]
      if (pin) out.push(p)
      if (pin !== qin) {
        const t = (edge - p[0]) / (q[0] - p[0])
        out.push([edge, p[1] + (q[1] - p[1]) * t])
      }
    })
    return out
  }
  return side((p) => p[0] <= width, width)(side((p) => p[0] >= 0, 0)(points))
}

/**
 * A hazard-striped block `width` × `height`, `depth` deep, its foot's middle on the origin: slanting bars
 * in turn yellow and charcoal, those of one colour (`odd`) as one geometry.
 */
function hazard(width: number, height: number, depth: number, bars: number, odd: boolean): BufferGeometry {
  const bar = width / bars
  const slant = bar * 0.9
  const shapes: Shape[] = []
  for (let k = -1; k < bars; k++) {
    if ((((k % 2) + 2) % 2 === 1) !== odd) continue
    const points = clip([[k * bar, 0], [(k + 1) * bar, 0], [(k + 1) * bar + slant, height], [k * bar + slant, height]], width)
    if (points.length < 3) continue
    const shape = new Shape()
    points.forEach(([x, y], at) => (at === 0 ? shape.moveTo(x - width / 2, y) : shape.lineTo(x - width / 2, y)))
    shapes.push(shape)
  }
  return mergeGeometries(shapes.map((shape) => extrudeLow(shape, depth, 0)))
}

/** What differs between the offices of the family. */
export interface CompanyPlan {
  storeys: number
  /** The middles (y) of the annex's two lime vents; the charcoal band runs between them. */
  vents: readonly [number, number]
  /** Where the hazard blocks stand across the front. */
  hazards: readonly number[]
  /** The back: its door across, and its vent boxes on the ground. */
  backDoor: number
  backVents: readonly number[]
  /** The back's glass on the ground floor and above, each from x to x. */
  backGround: readonly (readonly [number, number])[]
  backUpper: readonly [number, number]
}

/** Every geometry of one office of the family, made once. */
export function companyParts(p: CompanyPlan) {
  const TOP = PLINTH + p.storeys * STOREY
  const ROOF = TOP + 0.095
  const storeys = Array.from({ length: p.storeys }, (_, k) => PLINTH + k * STOREY)

  // The plinth, the main block, its slabs and the parapet
  const plinth = blockLow(plan(-1.18, 1.18, -0.86, 0.86, 0.06, 0.06, 0.06, 0.06, 1), 0, PLINTH, 0.02)
  const body = blockLow(plan(MX0, MX1, BACK, FRONT, 0.02, 0.12, 0.12, 0.02), PLINTH, TOP - PLINTH, 0)
  const slabPlan = plan(MX0 - 0.02, MX1 + OUT, BACK - OUT, FRONT + OUT, 0.04, 0.17, 0.17, 0.04)
  const slabs = mergeGeometries([
    ...storeys.slice(1).map((y) => blockLow(slabPlan, y - 0.065, 0.13, 0.025)),
    blockLow(slabPlan, TOP - 0.065, 0.16, 0.025),
  ])
  const deck = blockLow(plan(MX0 + 0.04, MX1 - 0.01, BACK - 0.01, FRONT - 0.01, 0.02, 0.12, 0.12, 0.02), ROOF, 0.012, 0)

  // The glass: a band each storey round the front, the right and the back, between the slabs
  const band = (y: number) => [y + (y === PLINTH ? 0.05 : 0.065), y + STOREY - 0.065] as const
  const glassParts: [number, number, number, number, number, number][] = []
  const bars: [number, number, number, number, number, number][] = []
  const front = { from: MX0 + 0.05, to: MX1 - 0.13 }
  const side = { from: BACK + 0.13, to: FRONT - 0.13 }
  for (const y of storeys) {
    const [y0, y1] = band(y)
    const [h, m] = [y1 - y0, (y0 + y1) / 2]
    glassParts.push([front.to - front.from, h, 0.02, (front.from + front.to) / 2, m, FRONT + 0.01])
    glassParts.push([0.02, h, side.to - side.from, MX1 + 0.01, m, (side.from + side.to) / 2])
    const back = y === PLINTH ? p.backGround : [p.backUpper]
    for (const [a, b] of back) glassParts.push([b - a, h, 0.02, (a + b) / 2, m, BACK - 0.01])
    // Mullions: seven bays at the front, five on the right, bays of about 0.24 at the back
    for (let k = 1; k < 7; k++) bars.push([0.02, h, 0.015, front.from + ((front.to - front.from) * k) / 7, m, FRONT + 0.025])
    for (let k = 1; k < 5; k++) bars.push([0.015, h, 0.02, MX1 + 0.025, m, side.from + ((side.to - side.from) * k) / 5])
    for (const [a, b] of back) {
      const n = Math.max(1, Math.round((b - a) / 0.24))
      for (let k = 1; k < n; k++) bars.push([0.02, h, 0.015, a + ((b - a) * k) / n, m, BACK - 0.025])
    }
  }
  const glass = boxes(glassParts)
  const mullions = boxes(bars)

  // The annex: its tall column, a little lower than the main block, and the lower step with a door
  const annex = blockLow(plan(AX0, MX0 + 0.02, BACK, FRONT - 0.06, 0.03, 0.01, 0.01, 0.03, 1), PLINTH, TOP - 0.04 - PLINTH, 0.025)
  const STEP_TOP = PLINTH + 0.4
  const step = blockLow(plan(LX0, AX0 + 0.02, -0.25, FRONT - 0.1, 0.04, 0.01, 0.01, 0.04, 1), PLINTH, STEP_TOP - PLINTH, 0.025)
  const annexFront = FRONT - 0.06
  const vents = boxes(p.vents.map((y) => [0.13, 0.27, 0.03, (AX0 + MX0) / 2, y, annexFront + 0.01] as const))
  const ventSlats = boxes(p.vents.flatMap((y) => [-0.08, 0, 0.08].map((dy) => [0.1, 0.03, 0.02, (AX0 + MX0) / 2, y + dy, annexFront + 0.03] as const)))
  const bandY = (p.vents[0] + p.vents[1]) / 2
  const annexBand = boxes([
    [MX0 - AX0 + 0.02, 0.06, 0.03, (AX0 + MX0) / 2, bandY, annexFront + 0.01],
    [0.03, 0.06, annexFront - BACK, AX0 - 0.01, bandY, (annexFront + BACK) / 2],
  ])
  const sideDoor = extrudeLow(roundTop(0.13, 0.26, 0.03, 1), 0.02, 0).translate((LX0 + AX0) / 2, PLINTH + 0.02, FRONT - 0.09)
  const sideKnob = boxes([[0.02, 0.02, 0.02, (LX0 + AX0) / 2 + 0.035, PLINTH + 0.14, FRONT - 0.075]])

  // The pipe up the annex's left side, bending into its wall at the top, with collars
  const PIPE = { x: (LX0 + AX0) / 2 - 0.02, z: -0.42, r: 0.06 } as const
  const pipeTop = TOP - 0.2
  const pipe = merge([
    new CylinderGeometry(PIPE.r, PIPE.r, pipeTop - PLINTH, 10).translate(PIPE.x, (PLINTH + pipeTop) / 2, PIPE.z),
    new CylinderGeometry(PIPE.r, PIPE.r, AX0 - PIPE.x, 8).rotateZ(Math.PI / 2).translate((PIPE.x + AX0) / 2, pipeTop + 0.02, PIPE.z),
    boxes([[0.14, 0.14, 0.14, PIPE.x, pipeTop + 0.02, PIPE.z]]),
  ])
  const collars = mergeGeometries(
    [PLINTH + 0.06, STEP_TOP + 0.08, bandY, pipeTop - 0.12].map((y) => new CylinderGeometry(PIPE.r + 0.014, PIPE.r + 0.014, 0.035, 8).translate(PIPE.x, y, PIPE.z)),
  )

  // The entrance: a charcoal arch round blue doors with yellow handles, a helmet sign over it, lamps beside it
  const frame = extrudeLow(doorFrame(0.74, 0.46, 0.2, 0.08), 0.12, 0.02).translate(DOOR_X, PLINTH, FRONT + 0.06)
  const doors = extrudeLow(roundTop(0.58, 0.38, 0.12), 0.02, 0).translate(DOOR_X, PLINTH, FRONT + 0.04)
  const doorLine = boxes([[0.015, 0.3, 0.02, DOOR_X, PLINTH + 0.15, FRONT + 0.05]])
  const handles = boxes([
    [0.02, 0.08, 0.02, DOOR_X - 0.04, PLINTH + 0.18, FRONT + 0.055],
    [0.02, 0.08, 0.02, DOOR_X + 0.04, PLINTH + 0.18, FRONT + 0.055],
  ])
  const SIGN = { y: PLINTH + 0.6, width: 0.56, height: 0.27 } as const
  const sign = extrudeLow(rect(SIGN.width, SIGN.height, 0.07), 0.07, 0.025).translate(DOOR_X, SIGN.y, FRONT + 0.07)
  const helmet = merge([
    extrudeLow(archShape(0.24, 0.12, 6), 0.03, 0).translate(DOOR_X, SIGN.y - 0.06, FRONT + 0.11),
    boxes([[0.32, 0.035, 0.03, DOOR_X, SIGN.y - 0.075, FRONT + 0.11]]),
  ])
  const helmetRidge = boxes([[0.035, 0.09, 0.02, DOOR_X, SIGN.y - 0.01, FRONT + 0.125]])
  const lamps = boxes([-0.42, 0.42].map((dx) => [0.17, 0.08, 0.03, DOOR_X + dx, PLINTH + 0.22, FRONT + 0.03] as const))

  // The hazard blocks on the plinth's front
  const HAZARD = { width: 0.28, height: 0.1, depth: 0.06, z: FRONT + 0.11 } as const
  const yellow = hazard(HAZARD.width, HAZARD.height, HAZARD.depth, 5, false)
  const black = hazard(HAZARD.width, HAZARD.height, HAZARD.depth, 5, true)
  const hazardYellow = mergeGeometries(p.hazards.map((x) => yellow.clone().translate(x, PLINTH, HAZARD.z)))
  const hazardBlack = mergeGeometries(p.hazards.map((x) => black.clone().translate(x, PLINTH, HAZARD.z)))

  // The back: a door, small square vents up the left of the glass, and vent boxes on the ground
  const backDoor = extrudeLow(roundTop(0.2, 0.32, 0.03, 1), 0.02, 0).rotateY(Math.PI).translate(p.backDoor, PLINTH + 0.02, BACK - 0.01)
  const backBits = boxes([
    [0.02, 0.02, 0.02, p.backDoor + 0.05, PLINTH + 0.17, BACK - 0.025],
    [0.02, 0.02, 0.02, p.backDoor - 0.05, PLINTH + 0.17, BACK - 0.025],
    ...storeys.slice(1).map((y) => [0.07, 0.07, 0.02, p.backUpper[0] - 0.16, y + STOREY / 2, BACK - 0.01] as const),
  ])
  const ventBoxes = mergeGeometries(p.backVents.map((x) => block(0.3, 0.12, 0.03, PLINTH, 0.24, 0.015, x, BACK - 0.06)))
  const ventBoxSlats = boxes(p.backVents.flatMap((x) => [0.06, 0.12, 0.18].map((dy) => [0.22, 0.025, 0.02, x, PLINTH + dy, BACK - 0.125] as const)))

  // The roof: a dish on the annex, a lamp, an air conditioner with a fan, a lime slab and three stacks
  const ANNEX_TOP = TOP - 0.04
  const DISH = { x: (AX0 + MX0) / 2, z: -0.1 } as const
  const dishBase = block(0.24, 0.24, 0.04, ANNEX_TOP, 0.05, 0.015, DISH.x, DISH.z)
  const dishPost = new CylinderGeometry(0.035, 0.045, 0.2, 8).translate(DISH.x, ANNEX_TOP + 0.15, DISH.z)
  // A shallow solid dish, wide at its top, before it is tilted: a single-sided bowl would vanish seen from behind
  const dishBowl = new CylinderGeometry(0.23, 0.06, 0.08, 12)
  const dishFeed = new SphereGeometry(0.045, 8, 6).translate(0, 0.07, 0)
  const dishAt: [number, number, number] = [DISH.x, ANNEX_TOP + 0.28, DISH.z]
  const LAMP = { x: -0.25, z: 0.05 } as const
  const lampBase = merge([
    block(0.14, 0.14, 0.03, ROOF, 0.04, 0.012, LAMP.x, LAMP.z),
    new CylinderGeometry(0.03, 0.03, 0.1, 8).translate(LAMP.x, ROOF + 0.09, LAMP.z),
  ])
  const lampBulb = new SphereGeometry(0.08, 10, 6).translate(LAMP.x, ROOF + 0.2, LAMP.z)
  const AC = { x: 0.15, z: -0.05, width: 0.44, depth: 0.36, height: 0.24 } as const
  const aircon = mergeGeometries([
    block(AC.width + 0.06, AC.depth + 0.06, 0.04, ROOF, 0.03, 0.012, AC.x, AC.z),
    block(AC.width, AC.depth, 0.05, ROOF + 0.03, AC.height, 0.02, AC.x, AC.z),
  ])
  const acSlats = boxes([0, 1, 2].map((k) => [AC.width - 0.14, 0.025, 0.02, AC.x, ROOF + 0.09 + k * 0.05, AC.z + AC.depth / 2 + 0.005] as const))
  const acFan = extrudeLow(ringShape(0.11, 0.08, 10), 0.03, 0).rotateX(-Math.PI / 2).translate(AC.x - 0.06, ROOF + 0.03 + AC.height, AC.z - 0.02)
  const LIME = { x: 0.72, z: -0.12 } as const
  const limeBase = block(0.44, 0.4, 0.05, ROOF, 0.03, 0.012, LIME.x, LIME.z)
  const lime = block(0.38, 0.34, 0.05, ROOF + 0.03, 0.06, 0.025, LIME.x, LIME.z)
  const STACKS = { x: -0.3, z: -0.5 } as const
  const stacks = merge([
    block(0.3, 0.14, 0.03, ROOF, 0.05, 0.015, STACKS.x, STACKS.z),
    ...[
      [-0.09, 0.22],
      [0, 0.28],
      [0.09, 0.2],
    ].map(([dx, h]) => new CylinderGeometry(0.03, 0.03, h, 8).translate(STACKS.x + dx, ROOF + 0.05 + h / 2, STACKS.z)),
  ])

  return {
    plinth, body, slabs, deck, glass, mullions,
    annex, step, vents, ventSlats, annexBand, sideDoor, sideKnob, pipe, collars,
    frame, doors, doorLine, handles, sign, helmet, helmetRidge, lamps, hazardYellow, hazardBlack,
    backDoor, backBits, ventBoxes, ventBoxSlats,
    dishBase, dishPost, dishBowl, dishFeed, dishAt, lampBase, lampBulb, aircon, acSlats, acFan, limeBase, lime, stacks,
  }
}

export type CompanyGeometry = ReturnType<typeof companyParts>

/** One office of the family drawn from its geometry, with `children` for what only it has. */
export function CompanyOffice({ parts: g, children, ...props }: GroupProps & { parts: CompanyGeometry; children?: ReactNode }) {
  return (
    <group {...props}>
      <mesh geometry={g.plinth} material={toy('companyCharcoal')} receiveShadow />
      <mesh geometry={g.body} material={toy('companyCream')} castShadow receiveShadow />
      <mesh geometry={g.slabs} material={toy('companyCream')} castShadow />
      <mesh geometry={g.deck} material={toy('companyCharcoal')} />
      <mesh geometry={g.glass} material={toy('companyBlue')} userData={LIGHTS} />
      <mesh geometry={g.mullions} material={toy('companyAsphalt')} />
      {/* The annex and its pipe */}
      <mesh geometry={g.annex} material={toy('companyCream')} castShadow />
      <mesh geometry={g.step} material={toy('companyCream')} castShadow />
      <mesh geometry={g.vents} material={toy('companyLime')} />
      <mesh geometry={g.ventSlats} material={toy('companyCharcoal')} />
      <mesh geometry={g.annexBand} material={toy('companyCharcoal')} />
      <mesh geometry={g.sideDoor} material={toy('companyCharcoal')} />
      <mesh geometry={g.sideKnob} material={toy('companyCream')} />
      <mesh geometry={g.pipe} material={toy('companyCharcoal')} castShadow />
      <mesh geometry={g.collars} material={toy('companyCharcoal')} />
      {/* The entrance */}
      <mesh geometry={g.frame} material={toy('companyCharcoal')} castShadow />
      <mesh geometry={g.doors} material={toy('companyBlue')} userData={LIGHTS} />
      <mesh geometry={g.doorLine} material={toy('companyCharcoal')} />
      <mesh geometry={g.handles} material={toy('hazardYellow')} />
      <mesh geometry={g.sign} material={toy('companyCream')} castShadow />
      <mesh geometry={g.helmet} material={toy('companyCharcoal')} />
      <mesh geometry={g.helmetRidge} material={toy('companyCream')} />
      <mesh geometry={g.lamps} material={glow('noteYellow', 0.7)} />
      <mesh geometry={g.hazardYellow} material={toy('hazardYellow')} />
      <mesh geometry={g.hazardBlack} material={toy('companyCharcoal')} />
      {/* The back */}
      <mesh geometry={g.backDoor} material={toy('companyCharcoal')} />
      <mesh geometry={g.backBits} material={toy('companyAsphalt')} />
      <mesh geometry={g.ventBoxes} material={toy('companyCharcoal')} />
      <mesh geometry={g.ventBoxSlats} material={toy('companyAsphalt')} />
      {/* The roof */}
      <mesh geometry={g.dishBase} material={toy('companyCharcoal')} />
      <mesh geometry={g.dishPost} material={toy('companyCharcoal')} />
      <group position={g.dishAt} rotation={[0.5, 0, 0.45]}>
        <mesh geometry={g.dishBowl} material={toy('companyAsphalt')} castShadow />
        <mesh geometry={g.dishFeed} material={toy('companyLime')} />
      </group>
      <mesh geometry={g.lampBase} material={toy('companyCharcoal')} />
      <mesh geometry={g.lampBulb} material={glow('noteYellow', 0.7)} />
      <mesh geometry={g.aircon} material={toy('companyAsphalt')} castShadow />
      <mesh geometry={g.acSlats} material={toy('companyCharcoal')} />
      <mesh geometry={g.acFan} material={toy('companyCharcoal')} />
      <mesh geometry={g.limeBase} material={toy('companyAsphalt')} />
      <mesh geometry={g.lime} material={toy('companyLime')} castShadow />
      <mesh geometry={g.stacks} material={toy('companyCharcoal')} castShadow />
      {children}
    </group>
  )
}

const PARTS = companyParts({
  storeys: 3,
  vents: [PLINTH + 0.36, PLINTH + 0.96],
  hazards: [-0.62, 0.9],
  backDoor: 0.85,
  backVents: [-0.62],
  backGround: [[-0.22, 0.62]],
  backUpper: [-0.22, 0.95],
})

/** The construction company's office of three storeys: glass between cream slabs, an annex with a pipe, a helmet over its arched door. */
export function CompanyThree(props: GroupProps) {
  return <CompanyOffice parts={PARTS} {...props} />
}
