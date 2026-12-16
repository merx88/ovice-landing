// The meeting corner (a floor's round table under the column): where everything
// in it stands, and how big it is (metres). The corner is laid out round its
// column; measures are from the column's foot, +z towards the viewer.
import { SEAT_HEIGHT, type Vec3 } from '../layout'

/** Underside of the beams the column spreads into. */
export const CEILING_HEIGHT = 2.65

/** The column: a bundle of ribs that rise together and bend apart into beams. */
export const COLUMN = {
  ribs: 12,
  /** Distance of the ribs' middles from the axis while they rise. */
  trunkRadius: 0.2,
  /** Radius of the bend from rising to lying flat. */
  bendRadius: 1.05,
  /** How far out the beams reach. */
  reach: 2.75,
  thickness: 0.1,
  /** Width of a rib in the trunk and at the tip of its beam. */
  trunkWidth: 0.098,
  tipWidth: 0.4,
} as const

/** The orange ring that hangs under the beams, and the spotlights on it. */
export const LIGHT_RING = { radius: 2.42, width: 0.11, thickness: 0.06, drop: 0.05, lamps: 8 } as const

/** The round table the column stands in. */
export const TABLE = {
  radius: 0.98,
  holeRadius: 0.37,
  height: 0.58,
  thickness: 0.13,
  pedestalRadius: 0.53,
} as const

/** A stool: a thick round seat on three round legs that lean outwards. It is as high as the desk's chair, so that one sits at a table on it as on that. */
export const STOOL = { seatHeight: SEAT_HEIGHT, seatRadius: 0.225, seatThickness: 0.085 } as const
/** How far from its axis a stool reaches on the floor: to the outside of its three leaning legs' feet. */
export const STOOL_REACH = 0.245

/** Distance of the stools round the table from the column. */
const STOOL_RING = 1.5
/** The stools round the table: where each is, as an angle from +z (radians, towards +x), and how it is turned. */
const STOOL_ANGLES = [0, 0.86, 1.72, 2.6, -2.6, -1.72, -0.86] as const
export const STOOLS: readonly { position: Vec3; yaw: number }[] = STOOL_ANGLES.map((angle, index) => ({
  position: [Math.sin(angle) * STOOL_RING, 0, Math.cos(angle) * STOOL_RING],
  yaw: angle + index * 0.7,
}))

/** The cream disc on the floor under the table and its stools. */
export const RUG_RADIUS = 2.3
