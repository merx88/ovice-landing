// The city's trees, after their sheet: three kinds of soft toy tree, each one
// geometry whose points carry their part's colour, so that every tree of a
// kind in the city is a copy in one draw.
//   broadleaf · a round crown of lime lobes on a short trunk that forks into three
//   pine      · three stacked soft cones of deep green on a short trunk
//   cypress   · a tall pointed spindle of deep green on a stub
// Each stands on its origin, about 1 m across at its widest (the cypress
// less), the size the city places it at (see `treeParts`).
import { BufferAttribute, Color, CylinderGeometry, LatheGeometry, SphereGeometry, Vector2, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RETRO } from '../retro/palette'

export type TreeKind = 'broadleaf' | 'pine' | 'cypress'
export const TREE_KINDS: readonly TreeKind[] = ['broadleaf', 'pine', 'cypress']

/** `geometry` in `color` at every point, with only what the merge keeps: where each point is and which way it faces. */
function painted(geometry: BufferGeometry, color: string): BufferGeometry {
  const part = geometry.index ? geometry.toNonIndexed() : geometry
  for (const name of Object.keys(part.attributes)) if (name !== 'position' && name !== 'normal') part.deleteAttribute(name)
  const tint = new Color(color)
  const count = part.getAttribute('position').count
  const colors = new Float32Array(count * 3)
  for (let at = 0; at < count; at++) tint.toArray(colors, at * 3)
  part.setAttribute('color', new BufferAttribute(colors, 3))
  return part
}

const whole = (parts: BufferGeometry[]) => {
  const geometry = mergeGeometries(parts)
  geometry.computeBoundingSphere()
  return geometry
}

/** A soft cone from `bottom` to `top`, `radius` wide at its foot: a rounded rim curling under, its tip rounded. */
function softCone(bottom: number, top: number, radius: number): BufferGeometry {
  const tall = top - bottom
  const profile = [
    new Vector2(0, bottom + tall * 0.02),
    new Vector2(radius * 0.7, bottom),
    new Vector2(radius * 0.93, bottom + tall * 0.03),
    new Vector2(radius, bottom + tall * 0.1),
    new Vector2(radius * 0.94, bottom + tall * 0.2),
    new Vector2(radius * 0.55, bottom + tall * 0.55),
    new Vector2(radius * 0.18, bottom + tall * 0.9),
    new Vector2(radius * 0.06, bottom + tall * 0.99),
    new Vector2(0, top),
  ]
  return new LatheGeometry(profile, 18)
}

/** The segments (round, up) of a broadleaf's big puffs and of the smaller ones on them. */
export const PUFF_SEGMENTS = { big: [14, 9], small: [12, 8] } as const

function broadleaf(): BufferGeometry {
  const trunk = RETRO.treeTrunk
  const parts: BufferGeometry[] = [painted(new CylinderGeometry(0.08, 0.11, 0.3, 10).translate(0, 0.15, 0), trunk)]
  // Three branches forking from the top of the trunk into the crown
  for (const [lean, turn] of [
    [0.55, 0],
    [0.55, Math.PI],
    [0.45, Math.PI / 2],
  ] as const) {
    const branch = new CylinderGeometry(0.035, 0.055, 0.34, 8).translate(0, 0.17, 0).rotateZ(lean).rotateY(turn).translate(0, 0.27, 0)
    parts.push(painted(branch, trunk))
  }
  // The crown: three big lobes round the middle and two on top, each a cluster of round puffs
  const lime = RETRO.treeLime
  const lobes: [number, number, number, number][] = [
    [-0.27, 0.7, 0.06, 0.24],
    [0.28, 0.68, 0.05, 0.24],
    [0, 0.7, -0.2, 0.24],
    [0.02, 0.66, 0.22, 0.21],
    [-0.08, 0.95, -0.02, 0.24],
    [0.16, 0.91, 0.02, 0.2],
  ]
  // Each puff as round as a tree a metre high, seen over the city, needs: some 2,500 triangles a tree, not 4,200
  for (const [x, y, z, r] of lobes) {
    parts.push(painted(new SphereGeometry(r, PUFF_SEGMENTS.big[0], PUFF_SEGMENTS.big[1]).translate(x, y, z), lime))
    parts.push(painted(new SphereGeometry(r * 0.72, PUFF_SEGMENTS.small[0], PUFF_SEGMENTS.small[1]).translate(x * 1.25 + 0.05, y + r * 0.35, z * 1.25 + 0.04), lime))
  }
  return whole(parts)
}

function pine(): BufferGeometry {
  const green = RETRO.treeGreen
  return whole([
    painted(new CylinderGeometry(0.075, 0.08, 0.3, 10).translate(0, 0.15, 0), RETRO.treeTrunk),
    painted(softCone(0.26, 0.78, 0.5), green),
    painted(softCone(0.58, 1.05, 0.4), green),
    painted(softCone(0.88, 1.4, 0.3), green),
  ])
}

function cypress(): BufferGeometry {
  // A spindle: round at its foot, widest a third of the way up, drawn to a soft point
  const profile: Vector2[] = []
  const steps = 18
  for (let step = 0; step <= steps; step++) {
    const t = step / steps
    const r = 0.21 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.0001)), 0.55) * (1 - t * 0.25)
    profile.push(new Vector2(t === 1 ? 0 : Math.max(0, r), 0.12 + t * 1.5))
  }
  profile[0] = new Vector2(0, 0.12)
  return whole([painted(new CylinderGeometry(0.04, 0.045, 0.16, 8).translate(0, 0.08, 0), RETRO.treeTrunk), painted(new LatheGeometry(profile, 16), RETRO.treeGreen)])
}

/** Each kind's geometry, made once. */
export const TREE_GEOMETRY: Readonly<Record<TreeKind, BufferGeometry>> = { broadleaf: broadleaf(), pine: pine(), cypress: cypress() }
