// A floor as a list: what stands on it and where, and who is on it. The
// scene is drawn from the list and the tests read the same list, so that a
// floor cannot be drawn with one thing standing in another.
//
// Everything on the list is in one of four layers. What stands on the floor
// may not stand in anything else that does; what lies on a table has to lie
// on one, and beside whatever else lies there; what hangs on a wall hangs
// clear of the windows and of whatever else hangs there; and a rug lies
// under all of it, clear of other rugs. The measures all of this is worked
// out from are the ones the furniture is drawn with.
import type { ClipName } from '../../character/clips'
import {
  LOOP_TABLE, SECTIONAL_BOUNDS, SECTIONAL, BIG_SCREEN, COAT_STAND, COMPUTER_COVERS, OFFICE_CHAIR_COVERS, PARTITION_SCREEN,
  PARTITION_SCREEN_FEET, PARTITION_SCREEN_HEIGHT, WALL_CUBES, WHITEBOARD, type Writing, CUP_REACH, LAMP_REACH, TABLE_HEIGHT,
  ARCHIVE_SHELF, BACKDROP, CARD, CARD_ASKEW, COMPACTOR, FOLDER, GAUGE, MAILBOX, MOOD_BOARD, RACK, STORY_BOARD, STUDIO_LIGHT,
  SUMMARY_SHELF, TEST_LIGHT, type TestState, CHART_WALL, DATABASE_TANKS, MONITOR_WALL, ARCADE, BENCH, BIG_TREE_PLANTER,
  COFFEE_COUNTER, DRAFTING_TABLE, FLOOR_LAMP, INSPECTION_BENCH, LONG_SOFA, MEETING_CHAIR, NARROW_MONITOR_WALL, PARCEL_SHELF,
  PING_PONG_TABLE, ROUND_MEETING_TABLE, SHIPPING_COUNTER,
} from './measures'
import { BOOKSHELF_SIZE, DESK_SIZE, DESK_TOP_Y, DRAWER_SIZE, LAPTOP_SIZE, SIDE_TABLE_SIZE, SOFA_SIZE, type Vec3 } from '../layout'
import { CEILING_HEIGHT, RUG_RADIUS, STOOL, STOOL_REACH, STOOLS, TABLE as ROUND_TABLE } from '../meeting/layout'
import type { FloorTint } from './Shell'
import { from, ROOM, type GlassRun, type Spot } from './shellSpec'

/** Something of a kind that needs nothing said about it but where it is. */
type PlainKind =
  | 'stool'
  | 'desk'
  | 'drawer'
  | 'bookshelf'
  | 'armchair'
  | 'sideTable'
  | 'loopTable'
  | 'sectional'
  | 'plant'
  | 'serverRack'
  | 'screenBench'
  | 'coatStand'
  | 'partitionScreen'
  | 'backdrop'
  | 'studioLight'
  | 'compactor'
  | 'summaryShelf'
  | 'hub'
  | 'computer'
  | 'laptop'
  | 'lamp'
  | 'cup'
  | 'wallCubes'
  | 'chartWall'
  | 'databaseTanks'
  // The owner's pieces of group g (2026-12-06)
  | 'roundMeetingTable'
  | 'meetingChair'
  | 'inspectionBench'
  | 'narrowMonitorWall'
  | 'parcelShelf'
  | 'shippingCounter'
  | 'draftingTable'
  | 'coffeeCounter'
  | 'longSofa'
  | 'bigTreePlanter'
  | 'bench'
  | 'floorLamp'
  | 'pingPongTable'
  | 'arcade'

interface Placed {
  /** Where it is: a point of the floor, or above it for what stands on a table or hangs on a wall. */
  at: Vec3
  /** How it is turned (about +y; 0 faces the front edge). */
  yaw?: number
  /** What stands on something else (a stool on the backdrop's sheet) is not in the way of what is on the floor. */
  onTop?: boolean
}

export type Item =
  | (Placed & { kind: PlainKind })
  | (Placed & { kind: 'officeChair' })
  | (Placed & { kind: 'table'; length: number; depth: number })
  | (Placed & { kind: 'rug'; width: number; depth: number })
  | (Placed & { kind: 'roundRug'; radius: number })
  /** A shelf of archive boxes, filled as far as it says. */
  | (Placed & { kind: 'archiveShelf'; fill: number })
  /** The owner's monitor wall (`MONITOR_WALL`). */
  | (Placed & { kind: 'monitorWall' })
  | (Placed & { kind: 'folders'; count: number })
  | (Placed & { kind: 'gauge'; fill: number })
  | (Placed & { kind: 'whiteboard'; says?: Writing })
  /** A story or mood board: as wide as it is made (`STORY_BOARD`, `MOOD_BOARD`) unless it says. */
  | (Placed & { kind: 'storyBoard' | 'moodBoard'; width?: number })
  /**
   * A room's skill board, the room's kind named, hung on the back wall by its middle: the owner's wall skill board
   * as wide as the board, without its tiles, the room's skills written over its face as the stage has them
   * (`SkillBoards`).
   */
  | (Placed & { kind: 'skillBoard'; width: number; height: number; room: string })
  | (Placed & { kind: 'testLight'; state: TestState })
  /** The owner's mailbox: its flag up while anything waits for the owner. */
  | (Placed & { kind: 'mailbox'; raised: boolean })
  /** The cards that wait for the owner, piled on a desk. */
  | (Placed & { kind: 'cardPile'; count: number })

/** How one is at a place: standing, standing with a file in hand, or sitting on a chair, a stool or a sofa. */
export type PlacePose = 'stand' | 'present' | 'chair' | 'stool' | 'lounge'

/** The clip each pose plays. */
export const POSE_CLIP: Record<PlacePose, ClipName> = { stand: 'standIdle', present: 'holdFile', chair: 'typing', stool: 'stoolIdle', lounge: 'loungeIdle' }

/**
 * What a standing place is at, that one can work at: a board to write on, a shelf to look along, or a
 * screen on a desk, looked at over the shoulder of the one sitting before it.
 */
export type PlaceProp = 'board' | 'shelf' | 'screen'

/** Somewhere on a floor a worker can be at, by name. */
export interface Place {
  /** The floor under them: between their feet when they stand, under their hips when they sit. */
  at: Vec3
  facing: number
  pose: PlacePose
  /** Where one stands before sitting down and after getting up; there unless one stands at the place. */
  from?: Vec3
  /** What it is at, when one works there with it; nothing for most places. */
  prop?: PlaceProp
}

export interface FloorPlan {
  tint: FloorTint
  glass: readonly GlassRun[]
  items: readonly Item[]
  places: Readonly<Record<string, Place>>
}

// --- Measures of what has none of its own -------------------------------------

/** The bench a big screen stands on: its length, depth and height. */
export const SCREEN_BENCH = { length: 1.7, depth: 0.5, height: 0.42, thickness: 0.075 } as const
/** A potted plant, as every floor has them: its white pot, and the leaves over it. */
const PLANT = { potRadius: 0.2, potHeight: 0.3, leafCount: 13, leafLength: 0.62, leafWidth: 0.1 } as const
/** A stack of folders lies askew: this much more than a folder to each side. */
const FOLDERS_ASKEW = 0.045

// --- The layers ---------------------------------------------------------------

/** Where something is: on the floor, on top of something that is, on a wall, or under everything. */
type Layer = 'floor' | 'top' | 'wall' | 'rug'

const ON_WALLS = { whiteboard: WHITEBOARD, storyBoard: STORY_BOARD, moodBoard: MOOD_BOARD, wallCubes: WALL_CUBES, gauge: GAUGE, skillBoard: null } as const
const hangs = (item: Item): item is Item & { kind: keyof typeof ON_WALLS } => item.kind in ON_WALLS

/** How wide and high a thing that hangs on a wall is: its own measures, or those it says. */
function hungSize(item: Item & { kind: keyof typeof ON_WALLS }): { width: number; height: number } {
  if (item.kind === 'skillBoard') return { width: item.width, height: item.height }
  const own = ON_WALLS[item.kind]
  return (item.kind === 'storyBoard' || item.kind === 'moodBoard') && item.width !== undefined ? { width: item.width, height: own.height } : own
}

export function layer(item: Item): Layer {
  if (item.kind === 'rug' || item.kind === 'roundRug') return 'rug'
  if (hangs(item)) return 'wall'
  return item.onTop || item.at[1] > 0 ? 'top' : 'floor'
}

// --- What a thing covers ------------------------------------------------------

/** A box in an item's own frame, seen from above: its middle and half its width and depth. */
interface LocalBox {
  x: number
  z: number
  halfX: number
  halfZ: number
}
const box = (halfX: number, halfZ: number, x = 0, z = 0): LocalBox => ({ x, z, halfX, halfZ })
/** A box from how far it reaches behind its origin and before it. */
const between = (halfX: number, back: number, front: number): LocalBox => box(halfX, (back + front) / 2, 0, (front - back) / 2)
const round = (radius: number, x = 0, z = 0): LocalBox => box(radius, radius, x, z)

const armchairHalfWidth = SOFA_SIZE.arm.x + SOFA_SIZE.arm.tube
const armchairHalfDepth = SOFA_SIZE.cushion.depth / 2 + SOFA_SIZE.back.tube + 0.04
const sectionalLongSeatLeft = SECTIONAL_BOUNDS.right - SECTIONAL.chaise.width
/** The backdrop's sheet, from the stand at its back to where it ends on the floor. */
const BACKDROP_SHEET = between(BACKDROP.width / 2 + 0.06, 0.06, BACKDROP.reach)

/** What an item covers, seen from above, in its own frame; nothing for what hangs on a wall. */
function localBoxes(item: Item): LocalBox[] {
  switch (item.kind) {
    case 'stool':
      return [round(STOOL_REACH)]
    case 'plant':
      return [round(PLANT.potRadius)]
    case 'studioLight':
      return [round(STUDIO_LIGHT.foot)]
    case 'coatStand':
      return [round(COAT_STAND.base)]
    case 'officeChair':
      return [between(OFFICE_CHAIR_COVERS.halfWidth, OFFICE_CHAIR_COVERS.back, OFFICE_CHAIR_COVERS.front)]
    case 'desk':
      return [box(DESK_SIZE.width / 2, DESK_SIZE.depth / 2)]
    case 'table':
      return [box(item.length / 2, item.depth / 2)]
    case 'drawer':
      return [box(DRAWER_SIZE.width / 2, DRAWER_SIZE.depth / 2 + 0.02)]
    case 'bookshelf':
      return [box(BOOKSHELF_SIZE.width / 2, BOOKSHELF_SIZE.depth / 2)]
    case 'armchair':
      return [box(armchairHalfWidth, armchairHalfDepth)]
    case 'sideTable':
      return [box(SIDE_TABLE_SIZE.width / 2, SIDE_TABLE_SIZE.depth / 2)]
    case 'loopTable':
      return [box(LOOP_TABLE.width / 2, LOOP_TABLE.depth / 2)]
    case 'sectional': {
      // An L: the row of seats with its arm, and the long seat at its right end.
      const { left, right, rear, front, seatsFront } = SECTIONAL_BOUNDS
      return [
        box((sectionalLongSeatLeft - left) / 2, (seatsFront - rear) / 2, (left + sectionalLongSeatLeft) / 2, (rear + seatsFront) / 2),
        box((right - sectionalLongSeatLeft) / 2, (front - rear) / 2, (sectionalLongSeatLeft + right) / 2, (rear + front) / 2),
      ]
    }
    case 'serverRack':
      return [box(RACK.width / 2, RACK.depth / 2)]
    case 'screenBench':
      return [box(Math.max(SCREEN_BENCH.length, BIG_SCREEN.width) / 2, SCREEN_BENCH.depth / 2)]
    case 'partitionScreen':
      return [box(PARTITION_SCREEN.width / 2 + PARTITION_SCREEN.tube, PARTITION_SCREEN_FEET)]
    case 'backdrop':
      return [BACKDROP_SHEET]
    case 'compactor': {
      const { width, depth, tray } = COMPACTOR
      return [box(width / 2, depth / 2), box(tray.reach / 2, tray.width / 2, width / 2 + tray.reach / 2 - 0.04, 0)]
    }
    case 'summaryShelf':
      return [box(SUMMARY_SHELF.width / 2, SUMMARY_SHELF.depth / 2)]
    case 'archiveShelf':
      return [box(ARCHIVE_SHELF.width / 2, ARCHIVE_SHELF.depth / 2)]
    case 'hub':
      // The round table the column stands in, and each stool round it.
      return [round(ROUND_TABLE.radius), ...STOOLS.map(({ position }) => round(STOOL_REACH, position[0], position[2]))]
    case 'folders':
      return [box(FOLDER.width / 2 + FOLDERS_ASKEW, FOLDER.depth / 2 + FOLDERS_ASKEW)]
    case 'computer':
      return [between(COMPUTER_COVERS.halfWidth, COMPUTER_COVERS.back, COMPUTER_COVERS.front)]
    case 'laptop':
      // Its base, and its lid, which leans away from its user (+z) over the base's far edge.
      return [between(LAPTOP_SIZE.width / 2, LAPTOP_SIZE.depth / 2, LAPTOP_SIZE.depth / 2 + LAPTOP_SIZE.lidHeight * Math.sin(LAPTOP_SIZE.lidLean))]
    case 'lamp':
      return [round(LAMP_REACH)]
    case 'cup':
      return [round(CUP_REACH)]
    case 'testLight':
      return [round(TEST_LIGHT.foot)]
    case 'mailbox':
      return [box(MAILBOX.width / 2, MAILBOX.depth / 2)]
    case 'cardPile':
      return [box(CARD.width / 2 + CARD_ASKEW, CARD.depth / 2 + CARD_ASKEW)]
    case 'rug':
      return [box(item.width / 2, item.depth / 2)]
    case 'roundRug':
      return [round(item.radius)]
    case 'monitorWall':
      return [box(MONITOR_WALL.width / 2, MONITOR_WALL.depth / 2)]
    case 'chartWall':
      return [box(CHART_WALL.width / 2, CHART_WALL.depth / 2)]
    case 'databaseTanks':
      return [box(DATABASE_TANKS.width / 2, DATABASE_TANKS.depth / 2)]
    case 'roundMeetingTable':
      return [round(ROUND_MEETING_TABLE.radius)]
    case 'meetingChair':
      return [between(MEETING_CHAIR.halfWidth, MEETING_CHAIR.back, MEETING_CHAIR.front)]
    case 'inspectionBench':
      return [between(INSPECTION_BENCH.width / 2, INSPECTION_BENCH.back, INSPECTION_BENCH.front)]
    case 'narrowMonitorWall':
      return [box(NARROW_MONITOR_WALL.width / 2, NARROW_MONITOR_WALL.depth / 2)]
    case 'parcelShelf':
      return [box(PARCEL_SHELF.width / 2, PARCEL_SHELF.depth / 2)]
    case 'shippingCounter':
      return [box(SHIPPING_COUNTER.width / 2, SHIPPING_COUNTER.depth / 2)]
    case 'draftingTable':
      return [between(DRAFTING_TABLE.width / 2, DRAFTING_TABLE.back, DRAFTING_TABLE.front)]
    case 'coffeeCounter':
      return [between(COFFEE_COUNTER.width / 2, COFFEE_COUNTER.back, COFFEE_COUNTER.front)]
    case 'longSofa':
      return [between(LONG_SOFA.width / 2, LONG_SOFA.back, LONG_SOFA.front)]
    case 'bigTreePlanter':
      // Its pot: its crown is over the heads of those who sit under it.
      return [round(BIG_TREE_PLANTER.pot)]
    case 'bench':
      return [box(BENCH.width / 2, BENCH.depth / 2)]
    case 'floorLamp':
      // Its foot: its shade reaches out over what it stands beside.
      return [round(FLOOR_LAMP.foot)]
    case 'pingPongTable':
      return [box(PING_PONG_TABLE.width / 2, PING_PONG_TABLE.length / 2)]
    case 'arcade':
      return [between(ARCADE.width / 2, ARCADE.back, ARCADE.front)]
    case 'whiteboard':
    case 'storyBoard':
    case 'moodBoard':
    case 'wallCubes':
    case 'gauge':
    case 'skillBoard':
      return []
  }
}

/** A box on the floor, in the floor's frame: from `min` to `max` on x and z. */
export interface FloorBox {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

/**
 * A box of an item's own frame as a box of the floor, whose sides lie along
 * the floor's own. An item that is turned by other than a quarter is given
 * the box that holds it however it is turned.
 */
function onFloor(item: Item, { x, z, halfX, halfZ }: LocalBox): FloorBox {
  const yaw = item.yaw ?? 0
  const quarters = yaw / (Math.PI / 2)
  const square = Math.abs(quarters - Math.round(quarters)) < 1e-6
  const sideways = square && Math.abs(Math.round(quarters)) % 2 === 1
  const [cx, , cz] = from({ position: item.at, yaw }, [x, 0, z])
  const reach = Math.hypot(halfX, halfZ)
  const hx = square ? (sideways ? halfZ : halfX) : reach
  const hz = square ? (sideways ? halfX : halfZ) : reach
  return { minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz }
}

/** What an item covers, seen from above, whatever layer it is in; nothing for what hangs on a wall. */
export function covers(item: Item): FloorBox[] {
  return localBoxes(item).map((local) => onFloor(item, local))
}

/** What an item covers of the floor it stands on: nothing unless it stands on the floor. */
export function footprint(item: Item): FloorBox[] {
  return layer(item) === 'floor' ? covers(item) : []
}

/** The rug an item is, or brings with it: the hub stands on a round one of its own. */
export function rugs(item: Item): FloorBox[] {
  if (item.kind === 'hub') return [onFloor(item, round(RUG_RADIUS))]
  return layer(item) === 'rug' ? covers(item) : []
}

/** How far apart two boxes are along the axis on which they are furthest apart: negative when they overlap. */
export function gap(a: FloorBox, b: FloorBox): number {
  return Math.max(a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ)
}

/** Whether a box lies wholly within another. */
export function within(inner: FloorBox, outer: FloorBox, slack = 1e-6): boolean {
  return inner.minX >= outer.minX - slack && inner.maxX <= outer.maxX + slack && inner.minZ >= outer.minZ - slack && inner.maxZ <= outer.maxZ + slack
}

// --- What can be stood on -----------------------------------------------------

/** A top something can be put on: how high it is, and what it covers. */
interface Top {
  height: number
  area: FloorBox
}

/** The tops a thing on the floor offers to what is put on it. */
export function tops(item: Item): Top[] {
  if (layer(item) !== 'floor') return []
  const whole = (height: number): Top[] => covers(item).map((area) => ({ height, area }))
  switch (item.kind) {
    case 'table':
      return whole(TABLE_HEIGHT)
    case 'desk':
      return whole(DESK_TOP_Y)
    case 'loopTable':
      return whole(LOOP_TABLE.height)
    case 'sideTable':
      return whole(SIDE_TABLE_SIZE.height)
    case 'backdrop':
      return whole(BACKDROP.sheet)
    case 'roundMeetingTable':
      return whole(ROUND_MEETING_TABLE.top)
    case 'inspectionBench':
      return whole(INSPECTION_BENCH.top)
    case 'coffeeCounter': {
      // Either side of the machine
      const { from: out, to, depth } = COFFEE_COUNTER.free
      return [-1, 1].map((side) => ({ height: COFFEE_COUNTER.top, area: onFloor(item, box((to - out) / 2, depth, (side * (out + to)) / 2, 0)) }))
    }
    default:
      return []
  }
}

// --- What hangs on a wall -----------------------------------------------------

/** Something on a wall: which wall, from where to where along it, and from how high to how high. */
interface Hanging {
  wall: 'back' | 'left'
  from: number
  to: number
  bottom: number
  top: number
}

/** Where on a wall an item hangs; null for what does not hang, or hangs on no wall. */
export function hanging(item: Item): Hanging | null {
  if (!hangs(item)) return null
  const { width, height } = hungSize(item)
  const [x, y, z] = item.at
  const upright = { bottom: y - height / 2, top: y + height / 2 }
  // Hung a hair before the wall, so that the two do not flicker.
  if (Math.abs(z + ROOM.depth / 2) < 0.02) return { wall: 'back', from: x - width / 2, to: x + width / 2, ...upright }
  if (Math.abs(x + ROOM.width / 2) < 0.02) return { wall: 'left', from: z - width / 2, to: z + width / 2, ...upright }
  return null
}

/** How high a thing on the floor stands: what it hides of a wall it stands before. */
export function rises(item: Item): number {
  switch (item.kind) {
    case 'bookshelf':
      return BOOKSHELF_SIZE.height
    case 'serverRack':
      return RACK.height
    case 'archiveShelf':
      return ARCHIVE_SHELF.height
    case 'coatStand':
      return COAT_STAND.height
    case 'partitionScreen':
      return PARTITION_SCREEN_HEIGHT
    case 'backdrop':
      return BACKDROP.height
    case 'studioLight':
      return STUDIO_LIGHT.height + STUDIO_LIGHT.head
    case 'compactor':
      return COMPACTOR.height
    case 'mailbox':
      return MAILBOX.height
    case 'roundMeetingTable':
      return ROUND_MEETING_TABLE.top
    case 'meetingChair':
      return MEETING_CHAIR.height
    case 'inspectionBench':
      return INSPECTION_BENCH.height
    case 'narrowMonitorWall':
      return NARROW_MONITOR_WALL.height
    case 'parcelShelf':
      return PARCEL_SHELF.height
    case 'shippingCounter':
      return SHIPPING_COUNTER.height
    case 'draftingTable':
      return DRAFTING_TABLE.height
    case 'coffeeCounter':
      return COFFEE_COUNTER.height
    case 'longSofa':
      return LONG_SOFA.height
    case 'bigTreePlanter':
      return BIG_TREE_PLANTER.height
    case 'bench':
      return STOOL.seatHeight
    case 'floorLamp':
      return FLOOR_LAMP.height
    case 'pingPongTable':
      return PING_PONG_TABLE.height
    case 'arcade':
      return ARCADE.height
    case 'screenBench':
      return SCREEN_BENCH.height + BIG_SCREEN.stem + BIG_SCREEN.height + 0.03
    case 'plant':
      return PLANT.potHeight + PLANT.leafLength
    case 'hub':
      return CEILING_HEIGHT
    case 'summaryShelf':
      return SUMMARY_SHELF.height
    case 'stool':
      return STOOL.seatHeight
    case 'monitorWall':
      return MONITOR_WALL.height
    case 'chartWall':
      return CHART_WALL.height
    case 'databaseTanks':
      return DATABASE_TANKS.height
    case 'table':
    case 'desk':
    case 'drawer':
      return TABLE_HEIGHT
    case 'loopTable':
      return LOOP_TABLE.height
    case 'sideTable':
      return SIDE_TABLE_SIZE.height
    default:
      // A chair with a back, a sofa, a stack of folders: none is higher than a seated character.
      return 1.2
  }
}

// --- Places to sit and work ---------------------------------------------------

/** The kinds one can sit on. */
export const SEATS: readonly Item['kind'][] = ['stool', 'officeChair', 'armchair', 'sectional', 'hub', 'meetingChair', 'longSofa', 'bench']

/** How far behind the edge of a table the hips of whoever sits at it are, as at the desk. */
export const SEAT_BEHIND_EDGE = 0.31
/** An office chair stands this far behind the hips of whoever sits on it. */
const CHAIR_BEHIND_HIPS = 0.16
/** Before the hips of whoever sits at a table: where their laptop lies, and where the foot of their computer stands. */
const LAPTOP_AHEAD = 0.5
const COMPUTER_AHEAD = 0.74

interface Workplace {
  /** The floor under the sitter's hips, and the way the sitter faces. */
  hips: Vec3
  facing: number
  seat: 'officeChair' | 'stool'
  /** What is on the table before the sitter. */
  with?: 'computer' | 'laptop'
  /** How high the table's top is; the desk's unless it says otherwise. */
  top?: number
}

/** The seat of a workplace and what is on the table before it. */
export function workplace({ hips, facing, seat, with: tool, top = DESK_TOP_Y }: Workplace): Item[] {
  const sitter: Spot = { position: hips, yaw: facing }
  const chair: Item = { kind: 'officeChair', at: from(sitter, [0, 0, -CHAIR_BEHIND_HIPS]), yaw: facing }
  const items: Item[] = [seat === 'stool' ? { kind: 'stool', at: hips, yaw: facing } : chair]
  // A laptop is turned as its user is; a computer looks back at them.
  if (tool === 'laptop') items.push({ kind: 'laptop', at: from(sitter, [0, top, LAPTOP_AHEAD]), yaw: facing })
  if (tool === 'computer') items.push({ kind: 'computer', at: from(sitter, [0, top, COMPUTER_AHEAD]), yaw: facing + Math.PI })
  return items
}
