// What every floor of the building shares: how big a floor is, the two walls
// that stand, the windows, the lift on its landing, and the rails. A floor is
// laid out from its middle; +x is to the right, +z towards the front edge. It
// is seen from above its front right corner, so the back wall and the left
// wall are the two that stand.
import type { CameraSpec, Vec3 } from '../layout'

/** The floor, and the two walls that stand on its back and left edges. */
export const ROOM = { width: 14.6, depth: 8.8, wallHeight: 2.7, wallThickness: 0.2 } as const
/**
 * The floor is a plate on a band of the floor's own color: every floor of
 * the building has one, and the band is what tells them apart.
 */
export const FLOOR_PLATE = { top: 0.05, band: 0.26 } as const

const BACK = -ROOM.depth / 2
const RIGHT = ROOM.width / 2
const FRONT = ROOM.depth / 2

/** Something that stands on the floor: a point on it and the way it is turned (yaw about +y; 0 faces the front edge). */
export interface Spot {
  position: Vec3
  yaw: number
}

/** A point given in a spot's own frame, as a point of the floor. */
export function from(spot: Spot, [x, y, z]: Vec3): Vec3 {
  const cos = Math.cos(spot.yaw)
  const sin = Math.sin(spot.yaw)
  return [spot.position[0] + x * cos + z * sin, spot.position[1] + y, spot.position[2] - x * sin + z * cos]
}

/**
 * A stretch of glass wall on the floor, from one point to another, in so
 * many panes. `door` is the pane that is a door, counted from the start;
 * `height` is for a wall that is not as high as the others (a rail).
 */
export interface GlassRun {
  from: readonly [x: number, z: number]
  to: readonly [x: number, z: number]
  panes: number
  door?: number
  height?: number
}
/** How high the glass walls stand: lower than the walls of the building. */
export const GLASS_HEIGHT = 2.2
/** How high a glass rail stands: to the chest of a character. */
export const RAIL_HEIGHT = 0.9

/** The lift: a landing beyond the right edge, at the back, and on it the lift itself, its door to the front. */
export const LIFT = {
  landing: { width: 2.5, depth: 2.9 },
  /** The lift is a cream box with rounded shoulders. */
  box: { width: 1.75, height: 2.35, depth: 1.5 },
  door: { width: 1.05, height: 1.9 },
} as const
export const LIFT_LANDING_MIDDLE: Vec3 = [RIGHT + LIFT.landing.width / 2, 0, BACK + LIFT.landing.depth / 2]
/** On the landing, before the lift's door: where one gets on and off. */
export const LIFT_DOOR: Vec3 = [LIFT_LANDING_MIDDLE[0], 0, BACK + LIFT.box.depth + 0.1 + (LIFT.landing.depth - LIFT.box.depth - 0.1) / 2]
export const LIFT_SPOT: Spot = { position: [LIFT_LANDING_MIDDLE[0], 0, BACK + LIFT.box.depth / 2 + 0.1], yaw: 0 }

/** The glass rails: along the right edge from the landing to the front, and round the landing's two open sides. */
export const RAILS: readonly GlassRun[] = [
  { from: [RIGHT, BACK + LIFT.landing.depth], to: [RIGHT, FRONT], panes: 5, height: RAIL_HEIGHT },
  { from: [RIGHT, BACK + LIFT.landing.depth], to: [RIGHT + LIFT.landing.width, BACK + LIFT.landing.depth], panes: 2, height: RAIL_HEIGHT },
  { from: [RIGHT + LIFT.landing.width, BACK + LIFT.landing.depth], to: [RIGHT + LIFT.landing.width, BACK], panes: 2, height: RAIL_HEIGHT },
]

/** The windows in the left wall: where each one's middle is along the wall and above the floor. */
export const WINDOWS = { z: [-2.9, -0.6], y: 1.55, width: 1.3, height: 1.1 } as const

/**
 * From above the front right corner, through a long lens, so that a floor
 * reads as a drawing of itself: a slanted plate, the back and left walls
 * standing, the lift at the right.
 */
export const FLOOR_CAMERA: CameraSpec = {
  position: [15.9, 16.9, 30.2],
  target: [1.15, 0.3, -0.1],
  fov: 20,
  aspect: 1728 / 1117,
}

/** From the top of one floor to the top of the next: the walls, a gap, and the plate of the floor above. */
export const STOREY = 3.3

/**
 * What of a building there is to see, from its lowest corner to its
 * highest: the floors from under the band of the lowest to the top of the
 * walls of the highest, from the left wall to the far side of the lift's
 * landing and from the back wall to the front edge. `storeys` is how many
 * floors there are; a floor's own is that of one storey, raised to it.
 */
export function buildingBox(storeys: number, lowest = 0): { min: Vec3; max: Vec3 } {
  const base = lowest * STOREY
  return {
    min: [-ROOM.width / 2 - ROOM.wallThickness, base - FLOOR_PLATE.top - FLOOR_PLATE.band, BACK - ROOM.wallThickness],
    max: [RIGHT + LIFT.landing.width, base + (storeys - 1) * STOREY + ROOM.wallHeight, FRONT],
  }
}

/** The box of one floor of the building, the storey it is on. */
export const floorBox = (storey: number) => buildingBox(1, storey)

/**
 * The whole building, from the front right and from hardly above: each floor
 * is seen as a slice, under the plate of the floor over it. A view from
 * higher up would look down onto the top floor and into none of the others.
 * `storeys` is how many floors there are.
 */
export function buildingCamera(storeys: number): CameraSpec {
  const height = storeys * STOREY
  // A little over the middle of the building, so that there is sky over the top floor for the floor picker.
  const target: Vec3 = [1.6, height / 2 - 0.45, 0]
  /** How far off the camera stands, which way round (from straight in front towards the right), and how far above level. */
  const distance = 15 + height * 2.8
  const round = 0.47
  const above = 0.12
  const level = distance * Math.cos(above)
  return {
    position: [target[0] + level * Math.sin(round), target[1] + distance * Math.sin(above), target[2] + level * Math.cos(round)],
    target,
    fov: 20,
    aspect: 1728 / 1117,
  }
}
