// The measures a floor's things are planned by: how large each is and how far
// it reaches on the floor, for where it goes and what stands clear of it.
// Pure: the models drawn for them are the office sheets' (`../retro/office`),
// stretched to these measures where they differ (see `RetroItems.tsx`).
import { DESK_SIZE, SOFA_SEAT_HEIGHT } from '../layout'

/** The tables' top, as high as a desk's. */
export const TABLE_HEIGHT = DESK_SIZE.height

/** The low table bent in a loop round the sectional's front. */
export const LOOP_TABLE = { width: 1.1, height: 0.36, depth: 0.62, wall: 0.085, corner: 0.12 } as const

/**
 * The sectional: three seats in a row with an arm at their left end (as one
 * sits on it), and at their right end a fourth, long seat to put one's legs
 * up on. Measured from the middle of the middle seat; it faces +z.
 */
export const SECTIONAL = {
  seat: { width: 0.74, depth: 0.66 },
  /** The seats' top, the top of the backs, and the top of the arm. */
  seatTop: SOFA_SEAT_HEIGHT,
  backTop: 0.92,
  armTop: 0.7,
  arm: 0.22,
  back: 0.28,
  /** The long seat: how wide it is and how far forward it reaches from the back of the sofa. */
  chaise: { width: 0.86, depth: 1.72 },
  feet: 0.05,
} as const

/** Where the sectional reaches on the floor, from the middle of its middle seat. */
export const SECTIONAL_BOUNDS = {
  left: -SECTIONAL.seat.width * 1.5 - SECTIONAL.arm,
  right: SECTIONAL.seat.width * 1.5 + SECTIONAL.chaise.width,
  rear: -(SECTIONAL.seat.depth / 2 + SECTIONAL.back),
  front: -(SECTIONAL.seat.depth / 2 + SECTIONAL.back) + SECTIONAL.chaise.depth,
  seatsFront: SECTIONAL.seat.depth / 2,
} as const

/** The big screen on its stem. */
export const BIG_SCREEN = { width: 1.5, height: 0.86, stem: 0.11 } as const
export const COAT_STAND = { height: 1.62, base: 0.2 } as const
/** What a computer covers of its desk, from its middle: half its width, and how far back and forward. */
export const COMPUTER_COVERS = { halfWidth: 0.33, back: 0.12, front: 0.31 } as const
/** What an office chair covers of the floor, from its middle: half its width, how far back and how far forward. */
export const OFFICE_CHAIR_COVERS = { halfWidth: 0.365, back: 0.395, front: 0.315 } as const
/** The partition screen: how wide, its panel, its tube, and how high its panel is lifted off the floor. */
export const PARTITION_SCREEN = { width: 3.2, panel: 0.95, tube: 0.055, lift: 0.19 } as const
/** How far its feet reach out either side of it. */
export const PARTITION_SCREEN_FEET = 0.23 + PARTITION_SCREEN.tube
export const PARTITION_SCREEN_HEIGHT = PARTITION_SCREEN.lift + PARTITION_SCREEN.panel + PARTITION_SCREEN.tube
export const RECEPTION = { width: 2.3, height: 0.98, depth: 0.52, plinth: 0.11, work: { height: 0.62, depth: 0.62 } } as const
export const WALL_CUBES = { width: 2.5, height: 1.04, depth: 0.36 } as const
export const WHITEBOARD = { width: 2.6, height: 1.45 } as const
/** What is written on a whiteboard: three lines. */
export type Writing = readonly [string, string, string]

/** How far a cup and a lamp reach round their middle. */
export const CUP_REACH = 0.064
export const LAMP_REACH = 0.108

export const ARCHIVE_SHELF = { width: 1, height: 1.5, depth: 0.42, boards: 3, perBoard: 6 } as const
export const BACKDROP = { width: 2.4, height: 1.9, reach: 1.5, curve: 0.6, sheet: 0.03 } as const
export const CARD = { width: 0.24, depth: 0.16, thickness: 0.012 } as const
/** How far each card of a pile is turned from the one under it. */
export const CARD_ASKEW = 0.03
export const COMPACTOR = { width: 1.4, height: 1.05, depth: 1.05, tray: { reach: 0.5, width: 0.56, height: 0.5 } } as const
export const FOLDER = { width: 0.4, depth: 0.29, thickness: 0.035 } as const
export const GAUGE = { width: 2, height: 0.42 } as const
export const MAILBOX = { width: 0.5, depth: 0.38, height: 1.12, body: 0.44 } as const
export const MOOD_BOARD = { width: 3.5, height: 1.4 } as const
export const RACK = { width: 0.62, height: 1.75, depth: 0.6 } as const
export const STORY_BOARD = { width: 3.2, height: 1.35, columns: 5 } as const
export const STUDIO_LIGHT = { height: 1.55, head: 0.16, foot: 0.19 } as const
export const SUMMARY_SHELF = { width: 2.6, height: 0.62, depth: 0.42, volumes: 12 } as const
export const TEST_LIGHT = { foot: 0.09, height: 0.47 } as const
/** A test light's state: red for failing, green for passing, off for not run. */
export type TestState = 'red' | 'green' | 'off'
