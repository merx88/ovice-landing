// What a floor of the building is made of before anything is put onto it: the
// floor plate and the lift's landing, the two walls that stand, the windows,
// the floor's own glass walls and the glass rails.
import { MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import { tokens } from '../../theme/tokens'
import { extrudeRounded, roundedFrameShape, roundedRectShape } from '../geometry'
import { glossy, matte } from '../materials'
import { RetroGlassRun, RetroShell } from './RetroShell'
import { LAYERS_ALIKE } from './StaticMerge'
import { glass, toy } from '../retro/materials'
import { FLOOR_PLATE, GLASS_HEIGHT, LIFT, LIFT_LANDING_MIDDLE, RAILS, ROOM, WINDOWS, type GlassRun } from './shellSpec'

const BACK = -ROOM.depth / 2
const LEFT = -ROOM.width / 2
const { wallHeight: WALL_HEIGHT, wallThickness: WALL } = ROOM

/** Glass: clear enough to see the room through, with enough of a tint to be seen itself. */
const clearGlass = new MeshPhysicalMaterial({ color: tokens.skyblue, transparent: true, opacity: 0.1, roughness: 0.1, depthWrite: false })
// Its layers blend alike in any order: a floor's panes are drawn in one go (`LAYERS_ALIKE`)
clearGlass.userData = { ...LAYERS_ALIKE }

/** The colors of a floor of the building: its floor, its walls, and the band under its floor. */
export interface FloorTint {
  floor: string
  wall: string
  band: string
  /** The RetroFuture look (see `RetroShell.tsx`): a cream tray with thick rounded walls, and a floor of this colour. */
  retro?: string
}

const walls = new Map<string, MeshStandardMaterial>()
/**
 * A wall of the given color. Walls glow a little of their own: the key light
 * comes from the front left, and a wall that faces away from it would
 * otherwise stand there dark grey, which a pale wall in a bright room is not.
 */
function wallOf(color: string): MeshStandardMaterial {
  let wall = walls.get(color)
  if (!wall) {
    wall = new MeshStandardMaterial({ color, roughness: 1, emissive: color, emissiveIntensity: 0.42 })
    walls.set(color, wall)
  }
  return wall
}

/** A box with slightly rounded edges, centred on the origin. */
function block(width: number, height: number, depth: number, rounding = 0.015) {
  return extrudeRounded(roundedRectShape(width, height, rounding), depth, Math.min(rounding, depth / 2 - 0.001))
}

/**
 * A plate of floor on a band of the floor's color, `width` by `depth`, its
 * top at y = 0 and its middle at the origin.
 */
function Plate({ width, depth, position, tint }: { width: number; depth: number; position: readonly [number, number, number]; tint: FloorTint }) {
  return (
    <group position={[position[0], position[1], position[2]]}>
      <mesh position={[0, -FLOOR_PLATE.top / 2, 0]} material={matte(tint.floor)} receiveShadow>
        <boxGeometry args={[width, FLOOR_PLATE.top, depth]} />
      </mesh>
      <mesh position={[0, -FLOOR_PLATE.top - FLOOR_PLATE.band / 2, 0]} material={glossy(tint.band)}>
        <boxGeometry args={[width, FLOOR_PLATE.band, depth]} />
      </mesh>
    </group>
  )
}

const WINDOW_FRAME = 0.07
const windowFrameGeometry = block(WINDOWS.width + WINDOW_FRAME * 2, WINDOWS.height + WINDOW_FRAME * 2, 0.06, 0.03)
const windowPaneGeometry = block(WINDOWS.width, WINDOWS.height, 0.02, 0.015)

/** The back wall and the left wall, with two windows in the left one. */
function Walls({ tint }: { tint: FloorTint }) {
  const wall = wallOf(tint.wall)
  return (
    <>
      <mesh position={[-WALL / 2, WALL_HEIGHT / 2, BACK - WALL / 2]} material={wall} receiveShadow>
        <boxGeometry args={[ROOM.width + WALL, WALL_HEIGHT, WALL]} />
      </mesh>
      <mesh position={[LEFT - WALL / 2, WALL_HEIGHT / 2, 0]} material={wall} receiveShadow>
        <boxGeometry args={[WALL, WALL_HEIGHT, ROOM.depth]} />
      </mesh>
      {WINDOWS.z.map((z) => (
        // On the wall's inner face, looking into the room (+x).
        <group key={z} position={[LEFT + 0.01, WINDOWS.y, z]} rotation={[0, Math.PI / 2, 0]}>
          <mesh geometry={windowFrameGeometry} material={glossy(tokens.laptopGray)} />
          <mesh geometry={windowPaneGeometry} material={glossy(tokens.skyblue)} position={[0, 0, 0.025]} />
        </group>
      ))}
    </>
  )
}

/** The frame of a glass wall: thin and black. The panes meet at mullions thinner still. */
const FRAME = 0.045
const MULLION = 0.016
/** A door of glass has a frame of its own all round, and a handle. */
const DOOR_LEAF = 0.05
const handleGeometry = extrudeRounded(roundedFrameShape(0.08, 0.3, 0.04, 0.02), 0.03, 0.005)

/** A stretch of glass wall: panes in a thin black frame. */
function GlassWall({ run, retro = false }: { run: GlassRun; retro?: boolean }) {
  // In the RetroFuture look: the cubicle divider's graphite frame and blue glass.
  const frame = retro ? toy('graphite') : glossy(tokens.black)
  const pane = retro ? glass('paneBlue', 0.32) : clearGlass
  const height = run.height ?? GLASS_HEIGHT
  const length = Math.hypot(run.to[0] - run.from[0], run.to[1] - run.from[1])
  const paneLength = length / run.panes
  // Laid out along its own x from its start, and turned onto the way from start to end.
  const yaw = Math.atan2(-(run.to[1] - run.from[1]), run.to[0] - run.from[0])
  return (
    <group position={[run.from[0], 0, run.from[1]]} rotation={[0, yaw, 0]}>
      {[0, length].map((x) => (
        <mesh key={x} position={[x, height / 2, 0]} material={frame} castShadow>
          <boxGeometry args={[FRAME, height, FRAME]} />
        </mesh>
      ))}
      {[FRAME / 2, height - FRAME / 2].map((y) => (
        <mesh key={y} position={[length / 2, y, 0]} material={frame}>
          <boxGeometry args={[length, FRAME, FRAME]} />
        </mesh>
      ))}
      {Array.from({ length: run.panes - 1 }, (_, index) => (
        <mesh key={index} position={[(index + 1) * paneLength, height / 2, 0]} material={frame}>
          <boxGeometry args={[MULLION, height - FRAME, MULLION]} />
        </mesh>
      ))}
      <mesh position={[length / 2, height / 2, 0]} material={pane}>
        <boxGeometry args={[length - FRAME, height - FRAME * 2, 0.014]} />
      </mesh>
      {run.door !== undefined && (
        <group position={[(run.door + 0.5) * paneLength, 0, 0]}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[(side * (paneLength - DOOR_LEAF)) / 2, height / 2, 0]} material={frame}>
              <boxGeometry args={[DOOR_LEAF, height - FRAME, DOOR_LEAF * 0.8]} />
            </mesh>
          ))}
          <mesh geometry={handleGeometry} material={frame} position={[paneLength / 2 - 0.16, 1.02, 0.03]} />
        </group>
      )}
    </group>
  )
}

/**
 * A floor, empty, in its colors: the floor and the lift's landing, the walls
 * with their windows, the rails, and whatever glass walls the floor has of
 * its own.
 */
export function Shell({ tint, glass = [] }: { tint: FloorTint; glass?: readonly GlassRun[] }) {
  const [x, , z] = LIFT_LANDING_MIDDLE
  return (
    <>
      {tint.retro ? (
        <RetroShell floor={tint.retro} />
      ) : (
        <>
          <Plate width={ROOM.width} depth={ROOM.depth} position={[0, 0, 0]} tint={tint} />
          <Plate width={LIFT.landing.width} depth={LIFT.landing.depth} position={[x, 0, z]} tint={tint} />
          <Walls tint={tint} />
        </>
      )}
      {tint.retro ? (
        // No rails in the RetroFuture look: the tray's lip is the floor's edge
        glass.map((run, index) => <RetroGlassRun key={`glass-${index}`} run={run} />)
      ) : (
        [...glass, ...RAILS].map((run, index) => <GlassWall key={index} run={run} />)
      )}
    </>
  )
}
