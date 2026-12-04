// A floor in the RetroFuture look, after the owner's picture (2026-12-02): one
// L-shaped cream tray, the room and the lift's landing in one piece, a low
// cream lip round all its edges standing a little over the coloured floor set
// into it, and thin cream walls with rounded tops along the back and the left,
// and no windows and no rails: the lip is the floor's edge. It stands where
// the plain shell stands and takes its place.
import { RoundedBox } from '@react-three/drei'
import { MeshStandardMaterial, Shape } from 'three'
import { extrudeRounded } from '../geometry'
import { toy } from '../retro/materials'
import { RETRO } from '../retro/palette'
import { DIVIDER, GlassCubicleDivider } from './GlassCubicleDivider'
import { FLOOR_PLATE, GLASS_HEIGHT, LIFT, ROOM, type GlassRun } from './shellSpec'

const W = ROOM.width / 2
const D = ROOM.depth / 2
const LW = LIFT.landing.width
const LD = LIFT.landing.depth
/** How far the tray reaches beyond the floor all round; the walls are as thick, flush with its outer edge. */
const RIM = 0.22
const WALL_HEIGHT = ROOM.wallHeight
const TRAY = FLOOR_PLATE.top + FLOOR_PLATE.band

type Point = readonly [x: number, z: number]

/**
 * An outline on the floor through `points` (x, z), every corner rounded with
 * at most `radius`, less where an edge is too short for it. The shape is in
 * the xy plane with y = -z, to be stood up by `flat`.
 */
function rounded(points: readonly Point[], radius: number): Shape {
  const shape = new Shape()
  const n = points.length
  points.forEach((corner, index) => {
    const before = points[(index + n - 1) % n]
    const after = points[(index + 1) % n]
    const into = Math.hypot(corner[0] - before[0], corner[1] - before[1])
    const out = Math.hypot(after[0] - corner[0], after[1] - corner[1])
    const r = Math.min(radius, into / 2, out / 2)
    const enter: Point = [corner[0] + ((before[0] - corner[0]) / into) * r, corner[1] + ((before[1] - corner[1]) / into) * r]
    const leave: Point = [corner[0] + ((after[0] - corner[0]) / out) * r, corner[1] + ((after[1] - corner[1]) / out) * r]
    if (index === 0) shape.moveTo(enter[0], -enter[1])
    else shape.lineTo(enter[0], -enter[1])
    shape.quadraticCurveTo(corner[0], -corner[1], leave[0], -leave[1])
  })
  shape.closePath()
  return shape
}

/** An outline extruded upwards `height`, its edges rounded by `bevel`, standing on y = 0. */
function flat(shape: Shape, height: number, bevel: number) {
  const geometry = extrudeRounded(shape, height, bevel)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, height / 2, 0)
  return geometry
}

/** The floor's outline: the room, and the landing beyond its right edge at the back. */
const FLOOR: readonly Point[] = [
  [-W, -D],
  [W + LW, -D],
  [W + LW, -D + LD],
  [W, -D + LD],
  [W, D],
  [-W, D],
]
const TRAY_OUTLINE: readonly Point[] = [
  [-W - RIM, -D - RIM],
  [W + LW + RIM, -D - RIM],
  [W + LW + RIM, -D + LD + RIM],
  [W + RIM, -D + LD + RIM],
  [W + RIM, D + RIM],
  [-W - RIM, D + RIM],
]
const trayGeometry = flat(rounded(TRAY_OUTLINE, 0.3), TRAY, 0.05)
const floorGeometry = flat(rounded(FLOOR, 0.16), 0.03, 0.012)
/** The lip round the tray's edges: as wide as the tray reaches past the floor, standing `LIP` over the floor. */
const LIP = 0.07
const lipShape = rounded(TRAY_OUTLINE, 0.3)
lipShape.holes.push(rounded(FLOOR, 0.16))
const lipGeometry = flat(lipShape, LIP, 0.025)
/**
 * The walls: thin panels with rounded tops, on the lip at the back (behind the landing too) and down the left, flush
 * with its outer edge. Thick enough that the line through the middle of the plain shell's walls, where the shade over a
 * resting floor stops (`SHADE_WALLED`), runs inside them, well off both their faces.
 */
const WALL_THICKNESS = 0.16
const BACK_WALL = { width: ROOM.width + LW + RIM * 2, x: LW / 2, z: -D - RIM + WALL_THICKNESS / 2 }
const LEFT_WALL = { depth: ROOM.depth + RIM * 2, x: -W - RIM + WALL_THICKNESS / 2 }
const WALL_ROUNDING = 0.05

/** Cream that glows a little of its own, as the plain walls do: a wall turned from the key light is still pale. */
const wallCream = new MeshStandardMaterial({ color: RETRO.cream, roughness: 0.55, emissive: RETRO.cream, emissiveIntensity: 0.28 })
/** The floor's material in a colour, made once for each. */
const floors = new Map<string, MeshStandardMaterial>()
function floorOf(color: string) {
  let material = floors.get(color)
  if (!material) floors.set(color, (material = new MeshStandardMaterial({ color, roughness: 0.6 })))
  return material
}

export function RetroShell({ floor }: { floor: string }) {
  return (
    <>
      <mesh geometry={trayGeometry} material={toy('cream')} position-y={-TRAY - 0.004} receiveShadow />
      <mesh geometry={floorGeometry} material={floorOf(floor)} position-y={-0.03} receiveShadow />
      <mesh geometry={lipGeometry} material={toy('cream')} position-y={-0.004} receiveShadow />
      <RoundedBox
        args={[BACK_WALL.width, WALL_HEIGHT, WALL_THICKNESS]}
        radius={WALL_ROUNDING}
        smoothness={2}
        position={[BACK_WALL.x, WALL_HEIGHT / 2 - 0.01, BACK_WALL.z]}
        material={wallCream}
        receiveShadow
        castShadow
      />
      <RoundedBox
        args={[WALL_THICKNESS, WALL_HEIGHT, LEFT_WALL.depth]}
        radius={WALL_ROUNDING}
        smoothness={2}
        position={[LEFT_WALL.x, WALL_HEIGHT / 2 - 0.01, 0]}
        material={wallCream}
        receiveShadow
        castShadow
      />
    </>
  )
}

/** Where a run goes: its length, and the turn that lays its own x along it from its start. */
function along(run: GlassRun) {
  const dx = run.to[0] - run.from[0]
  const dz = run.to[1] - run.from[1]
  return { length: Math.hypot(dx, dz), yaw: Math.atan2(-dz, dx) }
}

/**
 * A floor's own glass wall in the RetroFuture look: cubicle dividers side by
 * side, one to a pane, as high as the wall is meant to stand. A door's pane is
 * left open. A wall as high as a room's is clearer, to see who is inside.
 */
export function RetroGlassRun({ run }: { run: GlassRun }) {
  const { length, yaw } = along(run)
  const pane = length / run.panes
  const height = run.height ?? GLASS_HEIGHT
  const opacity = height > 1.5 ? 0.35 : 0.6
  return (
    <group position={[run.from[0], 0, run.from[1]]} rotation-y={yaw}>
      {Array.from({ length: run.panes }, (_, index) =>
        index === run.door ? null : (
          <GlassCubicleDivider
            key={index}
            position={[(index + 0.5) * pane, 0, 0]}
            scale={[pane / DIVIDER.width, height / DIVIDER.height, 1]}
            opacity={opacity}
          />
        ),
      )}
    </group>
  )
}
