// The measures the floors' furniture and the characters' clips are fitted to,
// in metres, from the one-person office they were first made for: its desk,
// seat, laptop, cup and sofa. Convention: +x right, +y up, +z towards the
// camera; the floor is y = 0 and the desk is centred on the origin. Positions
// are `[x, y, z]` tuples.

export type Vec3 = readonly [number, number, number]

export interface CameraSpec {
  position: Vec3
  target: Vec3
  /** Vertical field of view in degrees at `aspect` and on wider viewports. */
  fov: number
  /** Viewport aspect the framing was designed for; see `fovForAspect`. */
  aspect: number
}

// --- Desk -------------------------------------------------------------------

export const DESK_SIZE = { width: 2.4, depth: 0.8, height: 0.58, thickness: 0.1 } as const
export const DESK_POS = [0, 0, 0] as const
export const DESK_TOP_Y = DESK_POS[1] + DESK_SIZE.height

// --- Character anchors ------------------------------------------------------

/** Standing height the character model is scaled to. */
export const CHARACTER_HEIGHT = 1.2

/** The hem of the character's hoodie above the floor when it stands: what rests on a seat when it sits. */
export const CHARACTER_HEM_HEIGHT = 0.16 * CHARACTER_HEIGHT

/** Height of the chair's seat surface. */
export const SEAT_HEIGHT = 0.41

/** The chair sits slightly right of the desk centre, as in the reference. */
const SEAT_X = 0.05

/**
 * Where the seated character's hips rest on the seat. The character's body is
 * about 0.6 m deep and sits lower than the desktop, so the seat is this far
 * behind the desk's back edge to keep the belly out of the desk.
 */
export const SEAT_POS = [SEAT_X, SEAT_HEIGHT, -0.71] as const

/** The floor under the seated character: the `position` to give it while it sits. */
export const SEAT_GROUND_POS = [SEAT_POS[0], 0, SEAT_POS[2]] as const

/** Where the character stands, in front of the desk, to hand over the file. */
export const HANDOFF_POS = [SEAT_X, 0, 1] as const

/** Half the width of the character's round body, which is what has to fit past the furniture. */
export const CHARACTER_BODY_RADIUS = 0.31

/**
 * The laptop's measures. Wide and tall enough for its lid to hide both of the
 * character's hands on the keys from the camera, wherever the pointer has
 * taken the camera.
 *
 * The character is fitted to them: the hands that rest on the keys and hover
 * over them (`ARM_ON_KEYS`, `ARM_OVER_KEYS` in `character/clips/shared.ts`),
 * the sip's arm poses, which lift the hand clear of the laptop on the way to
 * the cup and back (`character/clips/sip.ts`), and the cup itself, which
 * stands beside the laptop where that reach ends (`CUP_POS`). Change a
 * measure and those have to be fitted again.
 */
export const LAPTOP_SIZE = {
  width: 0.55,
  depth: 0.352,
  baseHeight: 0.02,
  lidHeight: 0.33,
  lidThickness: 0.014,
  corner: 0.006,
  /** How far the open lid leans back from vertical, in radians. */
  lidLean: 0.26,
  bezel: 0.02,
  /** The keys lie this far above the base, so that the two do not flicker. */
  keysLift: 0.0005,
} as const

// --- Furniture and props ----------------------------------------------------

/** The bookshelf's frame; its footprint is centred on its position. */
export const BOOKSHELF_SIZE = { width: 1, height: 1.78, depth: 0.42 } as const
/** The drawer unit's footprint, centred on its position. */
export const DRAWER_SIZE = { width: 0.44, depth: 0.5 } as const
export const SOFA_POS = [2.04, 0, -0.55] as const
/** The sofa is turned a little to face the camera. */
const SOFA_YAW = -0.2
/** Where the cup stands: as near the seat as it could go, because the character has to lean over to reach it. */
export const CUP_POS = [0.55, DESK_TOP_Y, -0.17] as const

// --- The sofa ---------------------------------------------------------------

/**
 * The armchair's measures, in its own frame: origin on the floor under its
 * middle, facing +z.
 */
export const SOFA_SIZE = {
  /** Each arm is a fat ring standing on the floor at x = ±`x`, seen edge-on from the front. */
  arm: { tube: 0.125, height: 0.665, x: 0.46 },
  /** The backrest is one tube arched between the arms. */
  back: { tube: 0.12, radius: 0.27, baseY: 0.28, legLength: 0.25, z: -0.2 },
  /** The cushion is a rounded box between the arms. */
  cushion: { width: 0.72, height: 0.27, depth: 0.68, radius: 0.125, y: 0.36, z: 0.03 },
} as const

/** The side table's outer measures; its footprint is centred on its position. */
export const SIDE_TABLE_SIZE = { width: 0.46, height: 0.47, depth: 0.3 } as const

/** The point of the room that is `x` to the left of the sofa's middle and `z` in front of it, on the floor. */
export function onSofa(x: number, z: number): Vec3 {
  const cos = Math.cos(SOFA_YAW)
  const sin = Math.sin(SOFA_YAW)
  return [SOFA_POS[0] + x * cos + z * sin, 0, SOFA_POS[2] - x * sin + z * cos]
}

/** A character on the sofa faces the way the sofa does. */
export const SOFA_FACING = SOFA_YAW

/** The top of the cushion above the floor. */
export const SOFA_SEAT_HEIGHT = SOFA_SIZE.cushion.y + SOFA_SIZE.cushion.height / 2

/** How far in front of the sofa's middle the hips of a character sitting back in it are (m). */
const SOFA_SEAT_Z = 0.22

/** The floor point under the hips of a character seated on the sofa: in the middle of the cushion, its back at the backrest. */
export const SOFA_SEAT_POS = onSofa(0, SOFA_SEAT_Z)

/** How far a seated body is lifted off the floor for the hem of its hoodie to rest on the cushion. */
export const SOFA_LIFT = SOFA_SEAT_HEIGHT - CHARACTER_HEM_HEIGHT

/**
 * Where the character stands before it hops onto the sofa, and where it lands
 * when it hops off: on the floor in front of the cushion, its back to the
 * sofa, a body's width clear of it. It stands a little towards the desk, which
 * is where it comes from and goes to, and clear of the side table.
 */
export const SOFA_STAND_POS = onSofa(-0.14, SOFA_SIZE.cushion.z + SOFA_SIZE.cushion.depth / 2 + CHARACTER_BODY_RADIUS + 0.02)

// --- Cameras ----------------------------------------------------------------

/**
 * Vertical fov (degrees) to use at `aspect`: the designed fov, widened on
 * viewports narrower than the design so the same horizontal extent stays in view.
 */
export function fovForAspect(camera: CameraSpec, aspect: number): number {
  if (aspect >= camera.aspect) return camera.fov
  const halfHeight = Math.tan((camera.fov * Math.PI) / 360)
  return (Math.atan((halfHeight * camera.aspect) / aspect) * 360) / Math.PI
}
