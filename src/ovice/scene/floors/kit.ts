// The floors of an office built from a layout table (the office kit), as the
// owner had them redrawn on 2026-12-04: three slots side by side, each a third
// of the floor. A room takes one slot, a wide room two, and every floor keeps
// at least one slot for a lounge; which slots hold what is the generator's to
// pack (`packFloors`). Glass runs between a room and what is beside it from
// the back wall to short of the front edge, leaving a walkway along the front,
// so that every room is open to it and to the lift.
//
// Every room is set out in its own x (its middle at 0), and shifted into its
// slots. All kinds share a frame:
// - at the back wall, on the right, a bookshelf (where one looks things up)
//   and the room's skill board (where one writes a plan, and which lists the
//   room's skills, the one at work lit): the owner's wall skill board, hung
//   on the wall, the skills written over its face;
// - along the right side, an aisle from the walkway to the back wall;
// - at the front, a row of desks, each a chair with a computer before it, all
//   turned to the front: one for each who lives in the room, and one or two
//   spare for the aides called in.
// Between the desks and the back wall, and on the back wall's left, each kind
// has its signature set, so that a room is known without its name plate: round
// meeting tables to talk at in a 질문방, server racks in a 관리실, and so on
// (`SIGNATURES`). A 실행방's signature is its desks themselves, in two rows,
// and the chart wall behind them. Every room is made of the owner's own
// furniture only, as the lounges are (`ROOM_FURNITURE`; "업무하는 공간들도
// 전부 있는 가구로 해 줘", the owner, 2026-12-06), group g among it since the
// owner drew what had been stood in for (the same day).
//
// A room has the places its people need (`roomPlaceNames`): a work place for
// each, four sub places (the spare desks first, then over the shoulder of one
// at work), and one place at its shelf and one at its board. Nobody rests in a
// room (the owner, 2026-12-06): everyone who lives on a floor rests in its
// lounge, at a place of its own (`lounge.rest1`…, `loungeRestNames`), and gets
// up from it to go to its desk when work comes. A lounge takes one of six
// looks (`LOUNGES`), so that floors next to each other differ, is made of the
// owner's own furniture only (`LOUNGE_FURNITURE`), and rests `LOUNGE_SEATS` in
// a way that fits its look.
import type { RoomKind } from '../../building/offices'
import { tokens } from '../../theme/tokens'
import { SCREEN_BENCH, SEAT_BEHIND_EDGE, workplace, type FloorPlan, type Item, type Place, type PlacePose } from '../building/plan'
import { from, ROOM, type GlassRun, type Spot } from '../building/shellSpec'
import { BOOKSHELF_SIZE, CHARACTER_BODY_RADIUS, SIDE_TABLE_SIZE, SOFA_POS, SOFA_SEAT_POS, SOFA_SIZE, type Vec3 } from '../layout'
import {
  ARCADE, BACKDROP, BENCH, BIG_SCREEN, CHART_WALL, COFFEE_COUNTER, DATABASE_TANKS, DRAFTING_TABLE, INSPECTION_BENCH, LAMP_REACH,
  LONG_SOFA, MEETING_CHAIR, MONITOR_WALL, MOOD_BOARD, NARROW_MONITOR_WALL, PARCEL_SHELF, PING_PONG_TABLE, RACK, ROUND_MEETING_TABLE,
  SECTIONAL, SECTIONAL_BOUNDS, STORY_BOARD, TABLE_HEIGHT,
} from '../building/measures'
import { RETRO } from '../retro/palette'

/** Four sub places in every room: its spare desks, then over the shoulder of those at work. */
export const SUBS_PER_ROOM = 4
/** How many desks a room of one slot and a wide room hold at most. */
export const MOST_DESKS = { narrow: 4, wide: 9 } as const

const BACK = -ROOM.depth / 2
const LEFT = -ROOM.width / 2
const WALL = BACK + 0.005
const SLOT_WIDTH = ROOM.width / 3

/** The three slots of a kit floor, left to right. */
export const ROOM_SLOTS: readonly { minX: number; maxX: number }[] = [0, 1, 2].map((slot) => ({
  minX: LEFT + slot * SLOT_WIDTH,
  maxX: LEFT + (slot + 1) * SLOT_WIDTH,
}))

/** What a room starting at a slot spans of the floor: its slot, and the next one too when it is wide. */
export function roomSpan(slot: number, wide: boolean): { minX: number; maxX: number } {
  return { minX: ROOM_SLOTS[slot].minX, maxX: ROOM_SLOTS[Math.min(ROOM_SLOTS.length - 1, slot + (wide ? 1 : 0))].maxX }
}

/** How many desks a room has: one for each who lives in it, and two spare for the aides (one, in a full room of one slot). */
export function deskCount(people: number, wide: boolean): number {
  const most = wide ? MOST_DESKS.wide : MOST_DESKS.narrow
  return Math.max(people, Math.min(most, people + 2))
}

/** A room's places by name: `plan.work1`…, `plan.sub1`…, `plan.shelf` and `plan.board` (its people rest in the lounge). */
interface RoomPlaceNames {
  work: string[]
  sub: string[]
  /** Where one stands at the bookshelf, looking something up. */
  shelf: string
  /** Where one stands at the skill board, writing a plan. */
  board: string
}

/** A room's place names, for the people who live in it (its helpers, or its one team member). */
export function roomPlaceNames(kind: RoomKind, people: number): RoomPlaceNames {
  const numbered = (sort: string, count: number) => Array.from({ length: count }, (_, index) => `${kind}.${sort}${index + 1}`)
  return { work: numbered('work', people), sub: numbered('sub', SUBS_PER_ROOM), shelf: `${kind}.shelf`, board: `${kind}.board` }
}

/** Every place of a room, by name: its work places, its subs, its shelf and its board. */
export function allPlaceNames(names: RoomPlaceNames): string[] {
  return [...names.work, ...names.sub, names.shelf, names.board]
}

/**
 * The seats of a floor's lounges, by name: `lounge.rest1`…, two lounges by turns. Those who live on the floor
 * rest at the first ones, in the order of its rooms and of each room's people.
 */
export function loungeRestNames(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `lounge.rest${index + 1}`)
}

/** How far the glass between the slots comes from the back wall: short of the front edge, by the walkway. */
const GLASS_END = 2.4

// --- The frame every room shares, in the room's own x ----------------------------

/** How far what stands in a room keeps from its sides. */
const EDGE = 0.07
/** The aisle along a room's right side, from the walkway to the back wall. */
const AISLE = 1.05
/** Where one stands before the shelf or the board, turned to the wall. */
const AT_WALL_Z = -3.5
/** Between the desks and the back wall: where a kind's signature set stands. */
const ZONE = { back: -3.12, front: -1.0 } as const
/** The skill board: how wide in a room of one slot and in a wide one, how high, and how high its middle hangs. */
const BOARD = { narrow: 1.35, wide: 1.9, height: 1.2, y: 1.6 } as const
/** Between things along the back wall. */
const WALL_GAP = 0.12
/** The desks: how far apart their seats are, how deep a desk is, and where the front and back rows' tables stand (their middle). */
const DESKS = { pitch: 0.9, depth: 0.7, front: 0.95, back: -1.35 } as const
/** A desk of its own (not a long table), as long as the seats are apart, less a gap. */
const SINGLE_DESK = DESKS.pitch - 0.08
/** A writing desk is deeper, for the lamp behind its computer. */
const WRITING_DEPTH = 0.8
/** One sits down from straight behind the seat; one who looks on stands there too, a little to the right. */
const BEHIND_SEAT = 0.9
const OVER_SHOULDER = 0.3
/** Between the parcel shelves of a 출시방, side by side along the back wall. */
const SHELF_GAP = 0.03
/** How far apart the server racks of a 관리실 stand, middle to middle less the gap: a rack and room to reach round it. */
const RACK_PITCH = RACK.width + 0.24
/** A stool is got onto from behind it. */
const STOOL_FROM = 0.6
/** The first seat of a row from the room's left side. */
const FIRST_SEAT = 0.62
/** What a screen bench covers along the floor: its bench or its screen, the wider. */
const SCREEN_BENCH_LENGTH = Math.max(SCREEN_BENCH.length, BIG_SCREEN.width)
const BOOKSHELF_Z = BACK + BOOKSHELF_SIZE.depth / 2 + 0.05
/** How far something stood against the back wall stands from it, its back to it. */
const againstWall = (depth: number) => BACK + depth / 2 + 0.05

/** The bounds a kind's signature set is laid out in: the zone before the back wall, and the back wall's free stretch on its left. */
interface Bounds {
  /** The zone's sides (x). */
  left: number
  right: number
  /** The back wall's free stretch: from the room's left side to short of the skill board. */
  wallLeft: number
  wallRight: number
  wide: boolean
}

/** The way the desks are: one long table to a row, a desk of its own for each, or a writing desk with a lamp. */
type DeskStyle = 'long' | 'single' | 'writing'

interface Signature {
  desks: DeskStyle
  /** The desks in two rows (a 실행방's), the back one in the zone. */
  twoRows?: boolean
  /** What stands in the zone and on and against the back wall's free stretch. */
  set(bounds: Bounds): Item[]
}

/** `count` middles of things `width` wide, spread evenly from `from` to `to`, each its width in. */
function spread(from: number, to: number, count: number, width: number): number[] {
  if (count <= 0) return []
  const free = to - from - count * width
  const gap = free / (count + 1)
  return Array.from({ length: count }, (_, index) => from + gap * (index + 1) + width * index + width / 2)
}

/** How many things `width` wide go along a stretch, `gap` apart, at most `most`. */
const fitting = (length: number, width: number, gap: number, most: number) => Math.max(0, Math.min(most, Math.floor((length + gap) / (width + gap))))

const plant = (x: number, z: number): Item => ({ kind: 'plant', at: [x, 0, z] })
const stool = (x: number, z: number, yaw = 0): Item => ({ kind: 'stool', at: [x, 0, z], yaw })

const meetingChair = (x: number, z: number, yaw: number): Item => ({ kind: 'meetingChair', at: [x, 0, z], yaw })

/** How far from the middle of a round meeting table the chairs round it stand, each turned to it. */
const ROUND_CHAIRS = 1.02
/** Where the round meeting tables of a 질문방 stand: far enough back that the chair before each is clear of the desks behind it. */
const ROUND_TABLE_Z = -2.3

/** The round meeting tables of a 질문방, each with four meeting chairs round it, a cup and a stack of papers on it. */
function talkTables({ left, right, wide }: Bounds): Item[] {
  const z = ROUND_TABLE_Z
  const reach = ROUND_CHAIRS + MEETING_CHAIR.back
  return spread(left, right, wide ? 2 : 1, reach * 2).flatMap((x): Item[] => [
    { kind: 'roundMeetingTable', at: [x, 0, z] },
    meetingChair(x, z - ROUND_CHAIRS, 0),
    meetingChair(x - ROUND_CHAIRS, z, Math.PI / 2),
    meetingChair(x + ROUND_CHAIRS, z, -Math.PI / 2),
    meetingChair(x, z + ROUND_CHAIRS, Math.PI),
    { kind: 'cup', at: [x + 0.22, ROUND_MEETING_TABLE.top, z + 0.1] },
    { kind: 'folders', at: [x - 0.12, ROUND_MEETING_TABLE.top, z - 0.08], count: 2 },
  ])
}

/** Something stood against the back wall's free stretch, in its middle: as wide as it is made, or as the stretch, the narrower. */
const onWallStretch = ({ wallLeft, wallRight }: Bounds, width: number) => ({ x: (wallLeft + wallRight) / 2, width: Math.min(width, wallRight - wallLeft) })

/**
 * Each kind's signature set (2026-12-04; made of the owner's furniture only on 2026-12-06): see the head of
 * this file.
 */
const SIGNATURES: Record<RoomKind, Signature> = {
  ask: {
    desks: 'long',
    set: (bounds) => [...talkTables(bounds), plant(bounds.wallLeft + 0.25, BACK + 0.3), { kind: 'coatStand', at: [bounds.wallLeft + 0.85, 0, BACK + 0.3] }],
  },
  plan: {
    desks: 'long',
    set: ({ left, right, wallLeft, wallRight, wide }) => {
      const length = Math.min(4.2, right - left - 0.5)
      const x = (left + right) / 2
      const z = -2.05
      // Meeting chairs either side of the long table, turned to it, those behind it clear of the board place
      const across = 0.45 + 0.32
      const along = spread(x - length / 2, x + length / 2, wide ? 3 : 2, 0.5)
      return [
        { kind: 'storyBoard', at: [(wallLeft + wallRight) / 2, 1.5, WALL], width: Math.min(STORY_BOARD.width, wallRight - wallLeft) },
        { kind: 'table', at: [x, 0, z], length, depth: 0.9 },
        { kind: 'folders', at: [x - length / 4, TABLE_HEIGHT, z], count: 3 },
        { kind: 'folders', at: [x + length / 4, TABLE_HEIGHT, z + 0.1], count: 1 },
        { kind: 'cup', at: [x, TABLE_HEIGHT, z - 0.15] },
        ...along.flatMap((sx) => [meetingChair(sx, z - across, 0), meetingChair(sx, z + across, Math.PI)]),
      ]
    },
  },
  lab: {
    desks: 'single',
    set: ({ left, right, wallLeft }) => {
      const count = fitting(right - left, SCREEN_BENCH_LENGTH, 0.15, 4)
      return [
        ...spread(left, right, count, SCREEN_BENCH_LENGTH).flatMap((x): Item[] => [{ kind: 'screenBench', at: [x, 0, -2.6] }, stool(x, -1.75, Math.PI)]),
        plant(wallLeft + 0.25, BACK + 0.3),
      ]
    },
  },
  run: {
    desks: 'long',
    twoRows: true,
    set: (bounds) => {
      // The chart wall behind the two rows, where the runs are watched; and, in a wide room, a plant and a coat stand by it
      const chart = onWallStretch(bounds, CHART_WALL.width)
      const beside = bounds.wallRight - bounds.wallLeft - CHART_WALL.width > 2.4
      const chartX = beside ? bounds.wallLeft + 1.3 + CHART_WALL.width / 2 : chart.x
      return [
        { kind: 'chartWall', at: [chartX, 0, againstWall(CHART_WALL.depth)] },
        ...(beside ? [plant(bounds.wallLeft + 0.25, BACK + 0.3), { kind: 'coatStand', at: [bounds.wallLeft + 0.85, 0, BACK + 0.3] } satisfies Item] : []),
      ]
    },
  },
  check: {
    desks: 'long',
    set: (bounds) => {
      // Against the back wall the screens to watch: in a room of one slot two narrow monitor walls side by side, in a wide one
      // the monitor wall. Before them inspection benches, two test lights on each at its back corners, clear of the lamp over
      // its middle, and a meeting chair drawn up to each, before its front edge (not under it).
      const { left, right, wallLeft, wallRight, wide } = bounds
      const z = -2.55
      const screens: Item[] = wide
        ? [{ kind: 'monitorWall', at: [onWallStretch(bounds, MONITOR_WALL.width).x, 0, againstWall(MONITOR_WALL.depth)] }]
        : spread(wallLeft, wallRight, 2, NARROW_MONITOR_WALL.width).map(
            (x): Item => ({ kind: 'narrowMonitorWall', at: [x, 0, againstWall(NARROW_MONITOR_WALL.depth)] }),
          )
      return [
        ...screens,
        ...spread(left, right, wide ? 3 : 2, INSPECTION_BENCH.width).flatMap((x): Item[] => [
          { kind: 'inspectionBench', at: [x, 0, z] },
          ...[-1, 1].map((side): Item => ({ kind: 'testLight', at: [x + side * 0.38, INSPECTION_BENCH.top, z - 0.25], state: 'off' })),
          meetingChair(x, z + INSPECTION_BENCH.front + 0.06 + MEETING_CHAIR.front, Math.PI),
        ]),
      ]
    },
  },
  ship: {
    desks: 'long',
    set: ({ left, right, wallLeft, wallRight }) => {
      // Parcel shelves against the back wall (they are lower than the skill board hangs, so the row may reach a little under
      // its near edge), and before them the shipping counter they go out over, its striped front to the desks and whoever
      // works it behind it
      const stretch = wallRight + WALL_GAP / 2 - wallLeft
      const count = fitting(stretch, PARCEL_SHELF.width, SHELF_GAP, 5)
      const row = count * PARCEL_SHELF.width + (count - 1) * SHELF_GAP
      const first = wallLeft + stretch / 2 - row / 2 + PARCEL_SHELF.width / 2
      return [
        ...Array.from({ length: count }, (_, index): Item => {
          const x = first + index * (PARCEL_SHELF.width + SHELF_GAP)
          return { kind: 'parcelShelf', at: [x, 0, againstWall(PARCEL_SHELF.depth)] }
        }),
        { kind: 'shippingCounter', at: [(left + right) / 2, 0, -2.0] },
      ]
    },
  },
  craft: {
    desks: 'writing',
    set: ({ left, wallLeft }) => [
      { kind: 'armchair', at: [left + 0.75, 0, -2.2] },
      { kind: 'sideTable', at: [left + 1.65, 0, -2.2] },
      { kind: 'lamp', at: [left + 1.65, 0.47, -2.2] },
      { kind: 'drawer', at: [wallLeft + 0.35, 0, againstWall(0.5)] },
      { kind: 'drawer', at: [wallLeft + 0.9, 0, againstWall(0.5)] },
      plant(wallLeft + 1.5, BACK + 0.3),
    ],
  },
  library: {
    desks: 'long',
    set: ({ left, right, wallLeft, wallRight }) => {
      const onWall = fitting(wallRight - wallLeft, BOOKSHELF_SIZE.width, 0.05, 5)
      const standing = fitting(right - left - 0.4, BOOKSHELF_SIZE.width, 0.1, 5)
      return [
        ...spread(wallLeft, wallRight, onWall, BOOKSHELF_SIZE.width).map((x): Item => ({ kind: 'bookshelf', at: [x, 0, BOOKSHELF_Z] })),
        ...spread(left, right, standing, BOOKSHELF_SIZE.width).map((x): Item => ({ kind: 'bookshelf', at: [x, 0, -1.85] })),
      ]
    },
  },
  admin: {
    desks: 'long',
    set: ({ left, right, wallLeft, wallRight }) => {
      // The database tanks at the left, server racks beside them, and the gauges on the back wall
      const tanksX = left + DATABASE_TANKS.width / 2 + 0.05
      const racksFrom = tanksX + DATABASE_TANKS.width / 2 + 0.1
      const racks = fitting(right - racksFrom, RACK_PITCH, 0.14, 5)
      const gauges = fitting(wallRight - wallLeft, 2, 0.2, 2)
      return [
        { kind: 'databaseTanks', at: [tanksX, 0, -2.5] },
        ...spread(racksFrom, right, racks, RACK_PITCH).map((x): Item => ({ kind: 'serverRack', at: [x, 0, -2.6] })),
        ...spread(wallLeft, wallRight, gauges, 2).map((x): Item => ({ kind: 'gauge', at: [x, 1.65, WALL], fill: 0.6 })),
      ]
    },
  },
  design: {
    desks: 'single',
    set: ({ left, right, wallLeft, wallRight, wide }) => {
      // The backdrop at the left, its studio lights, and drafting tables to draw at, each with an office chair drawn up to its
      // low front edge, turned to the back wall. In a room of one slot the drafting table takes the room right of the backdrop,
      // reaching a little into the aisle, and the light stands before the backdrop's sheet
      const backdropX = left + BACKDROP.width / 2 + 0.12
      const backdropRight = backdropX + BACKDROP.width / 2 + 0.06
      const z = -2.5
      const drafting = (x: number): Item[] => [
        { kind: 'draftingTable', at: [x, 0, z] },
        { kind: 'officeChair', at: [x, 0, z + DRAFTING_TABLE.chair], yaw: Math.PI },
      ]
      const lights: Item[] = wide
        ? [
            { kind: 'studioLight', at: [backdropRight + 0.55, 0, -2.3] },
            { kind: 'studioLight', at: [backdropRight + 1.5, 0, -2.9] },
          ]
        : [{ kind: 'studioLight', at: [left + 0.35, 0, -1.3] }]
      const tables = wide
        ? [right - DRAFTING_TABLE.width / 2 - 1.75, right - DRAFTING_TABLE.width / 2 - 0.1]
        : [backdropRight + 0.05 + DRAFTING_TABLE.width / 2]
      return [
        { kind: 'moodBoard', at: [(wallLeft + wallRight) / 2, 1.55, WALL], width: Math.min(MOOD_BOARD.width, wallRight - wallLeft) },
        { kind: 'backdrop', at: [backdropX, 0, ZONE.back + 0.06] },
        ...lights,
        ...tables.flatMap(drafting),
      ]
    },
  },
  misc: {
    desks: 'single',
    set: ({ left, wallLeft }) => [plant(wallLeft + 0.25, BACK + 0.3), { kind: 'drawer', at: [left + 0.4, 0, -2.4] }, plant(left + 1.1, -2.4)],
  },
}

/**
 * The furniture a room is made of: the owner's own, after their sheets and drawings (`src/scene/retro/office/a`…
 * `g`), and nothing else, as the lounges are ("업무하는 공간들도 전부 있는 가구로 해 줘", the owner, 2026-12-06).
 * Its skill board is the owner's wall skill board.
 */
export const ROOM_FURNITURE: readonly Item['kind'][] = [
  'table', 'officeChair', 'computer', 'lamp', 'bookshelf', 'skillBoard',
  'roundMeetingTable', 'meetingChair', 'stool', 'cup', 'folders', 'plant', 'coatStand',
  'storyBoard', 'screenBench', 'chartWall', 'monitorWall', 'narrowMonitorWall', 'inspectionBench', 'testLight',
  'parcelShelf', 'shippingCounter', 'armchair', 'sideTable', 'drawer',
  'serverRack', 'databaseTanks', 'gauge', 'moodBoard', 'backdrop', 'studioLight', 'draftingTable',
]

/** A seat at a desk turned to the front, whose table's near edge is at `edge` (z): its place, sat down on from behind. */
function seatAt(x: number, edge: number): Place {
  const hips = edge - SEAT_BEHIND_EDGE
  return { at: [x, 0, hips], facing: 0, pose: 'chair', from: [x, 0, hips - BEHIND_SEAT] }
}

/** A row of desks: its seats from the left, and its tables, chairs, computers and, on writing desks, lamps. */
function deskRow(xs: readonly number[], middle: number, style: DeskStyle): { seats: Place[]; items: Item[] } {
  const depth = style === 'writing' ? WRITING_DEPTH : DESKS.depth
  const near = middle - DESKS.depth / 2
  const z = near + depth / 2
  const seats = xs.map((x) => seatAt(x, near))
  const tables: Item[] =
    style === 'long'
      ? [{ kind: 'table', at: [(xs[0] + xs[xs.length - 1]) / 2, 0, z], length: xs[xs.length - 1] - xs[0] + DESKS.pitch, depth }]
      : xs.map((x): Item => ({ kind: 'table', at: [x, 0, z], length: SINGLE_DESK, depth }))
  const items: Item[] = [
    ...tables,
    ...seats.flatMap((seat) => workplace({ hips: seat.at, facing: seat.facing, seat: 'officeChair', with: 'computer', top: TABLE_HEIGHT })),
    // A lamp behind each writing desk's computer, to its right
    ...(style === 'writing' ? xs.map((x): Item => ({ kind: 'lamp', at: [x + 0.22, TABLE_HEIGHT, near + depth - LAMP_REACH - 0.02] })) : []),
  ]
  return { seats, items }
}

interface RoomFit {
  items: Item[]
  work: Place[]
  sub: Place[]
  shelf: Place
  board: Place
}

/** A room of a kind, `wide` or not, for `people` who live in it, in its own x. */
function roomFit(kind: RoomKind, wide: boolean, people: number): RoomFit {
  const half = (wide ? 2 : 1) * (SLOT_WIDTH / 2)
  const signature = SIGNATURES[kind]
  const desks = deskCount(people, wide)
  const boardWidth = wide ? BOARD.wide : BOARD.narrow
  const shelfX = half - EDGE - BOOKSHELF_SIZE.width / 2 - 0.09
  const boardX = shelfX - BOOKSHELF_SIZE.width / 2 - WALL_GAP - boardWidth / 2
  const bounds: Bounds = { left: -half + EDGE, right: half - AISLE, wallLeft: -half + EDGE, wallRight: boardX - boardWidth / 2 - WALL_GAP, wide }

  // The desks: along the front, from the left; a 실행방's in two rows, the front one the fuller
  const xs = (count: number) => Array.from({ length: count }, (_, index) => -half + FIRST_SEAT + index * DESKS.pitch)
  const frontCount = signature.twoRows ? Math.ceil(desks / 2) : desks
  const front = deskRow(xs(frontCount), DESKS.front, signature.desks)
  const back = signature.twoRows && desks > frontCount ? deskRow(xs(desks - frontCount), DESKS.back, signature.desks) : null
  const seats = [...front.seats, ...(back?.seats ?? [])]
  const work = seats.slice(0, people)
  const spare = seats.slice(people)
  // Over the shoulder of one at a desk, looking at the same screen: those at work first, then the spare desks
  const shoulders = seats.map(({ at: [x, , z] }): Place => ({ at: [x + OVER_SHOULDER, 0, z - BEHIND_SEAT], facing: 0, pose: 'stand', prop: 'screen' }))
  const sub = [...spare, ...shoulders].slice(0, SUBS_PER_ROOM)

  const items: Item[] = [
    { kind: 'bookshelf', at: [shelfX, 0, BOOKSHELF_Z] },
    { kind: 'skillBoard', at: [boardX, BOARD.y, WALL], width: boardWidth, height: BOARD.height, room: kind },
    ...signature.set(bounds),
    ...front.items,
    ...(back?.items ?? []),
  ]
  const shelf: Place = { at: [shelfX, 0, AT_WALL_Z], facing: Math.PI, pose: 'stand', prop: 'shelf' }
  const board: Place = { at: [boardX, 0, AT_WALL_Z], facing: Math.PI, pose: 'stand', prop: 'board' }
  return { items, work, sub, shelf, board }
}

// --- The lounges --------------------------------------------------------------

/**
 * The six looks of a lounge (2026-12-04; the game corner taken out on 2026-12-06, when the owner asked for the
 * lounges to be made of their own furniture only and none of it was for games, and back the same day, when the
 * owner drew a table tennis table and an arcade).
 */
export const LOUNGES = ['sofa', 'cafe', 'garden', 'nap', 'reading', 'game'] as const
type LoungeKind = (typeof LOUNGES)[number]

/**
 * The look of a lounge on a floor (1 at the bottom) in a slot: floors next to each other, and slots next to each
 * other, differ, and a slot goes through all six looks floor by floor (the right one, a lounge on every floor,
 * shows each of them on six floors).
 */
export function loungeOf(level: number, slot: number): LoungeKind {
  return LOUNGES[(level - 1 + 2 * slot) % LOUNGES.length]
}

/**
 * How many a lounge seats, whatever its look: more than a floor's rooms hold (two rooms of three, or a wide
 * room of five), and as many as the owner asked room for (about eight, 2026-12-06).
 */
export const LOUNGE_SEATS = 8

/**
 * The furniture a lounge is made of: the owner's own, after their sheets and drawings (`src/scene/retro/office/a`…
 * `g`), and nothing else ("내가 만든 가구만 사용해서 만들어 — 휴식공간은", the owner, 2026-12-06).
 */
export const LOUNGE_FURNITURE: readonly Item['kind'][] = [
  'sectional', 'armchair', 'stool', 'sideTable', 'lamp', 'rug', 'roundRug', 'plant', 'cup', 'loopTable', 'table', 'bookshelf',
  'coffeeCounter', 'longSofa', 'bigTreePlanter', 'bench', 'floorLamp', 'pingPongTable', 'arcade',
]

/** A lounge as it is fitted: what stands in it, and the places one rests at (a seat, or a place to play), the first taken first. */
interface LoungeFit {
  items: Item[]
  rests: Place[]
}

/** How far before the edge of what one sits on one stands to sit down: a body clear of it. */
const CLEAR = CHARACTER_BODY_RADIUS + 0.03
/** How far before an armchair's middle the hips of one sitting back in it are. */
const ARMCHAIR_SEAT = Math.hypot(SOFA_SEAT_POS[0] - SOFA_POS[0], SOFA_SEAT_POS[2] - SOFA_POS[2])
/** How far before its middle an armchair reaches on the floor, as the plan has it. */
const ARMCHAIR_FRONT = SOFA_SIZE.cushion.depth / 2 + SOFA_SIZE.back.tube + 0.04
/** A side table's top, for the lamp or the cup on it. */
const SIDE_TOP = SIDE_TABLE_SIZE.height

/** Sitting on what stands at a spot, turned as it is: the hips at a point of its own frame, got onto from another. */
const sitOn = (spot: Spot, hips: Vec3, stand: Vec3, pose: PlacePose): Place => ({ at: from(spot, hips), facing: spot.yaw, pose, from: from(spot, stand) })

/** A stool turned to `facing`, and the place to rest on it, got onto from behind. */
function stoolSeat(x: number, z: number, facing: number): { item: Item; place: Place } {
  return {
    item: stool(x, z, facing),
    place: { at: [x, 0, z], facing, pose: 'stool', from: [x - Math.sin(facing) * STOOL_FROM, 0, z - Math.cos(facing) * STOOL_FROM] },
  }
}

/** Four stools round a middle, `ring` from it, each turned to it: the one behind it first, then its left, its right and the one before it. */
const stoolRing = ([x, z]: readonly [number, number], ring: number) => [
  stoolSeat(x, z - ring, 0),
  stoolSeat(x - ring, z, Math.PI / 2),
  stoolSeat(x + ring, z, -Math.PI / 2),
  stoolSeat(x, z + ring, Math.PI),
]

/** A sectional's seats: its three in a row, the middle one first, and its long one. */
function sectionalSeats(sofa: Spot): { row: Place[]; long: Place } {
  const width = SECTIONAL.seat.width
  const chaise = SECTIONAL.seat.width * 1.5 + SECTIONAL.chaise.width / 2
  return {
    row: [0, -width, width].map((x) => sitOn(sofa, [x, 0, 0.05], [x, 0, SECTIONAL_BOUNDS.seatsFront + CLEAR], 'lounge')),
    long: sitOn(sofa, [chaise, 0, 0.15], [SECTIONAL_BOUNDS.right + CLEAR, 0, 0.15], 'lounge'),
  }
}

/** A café table: square, as wide as it is deep. */
const CAFE_TABLE = 0.8
/** The nap corner's long sofas, their backs to the slot's left side and to the strip on its right. */
const LEFT_SOFA_X = -SLOT_WIDTH / 2 + 0.08 + LONG_SOFA.back
const RIGHT_SOFA_X = 1.1 - LONG_SOFA.back
/** How far before the back of a long sofa's seat the hips of one sitting back on it are. */
const LONG_SOFA_HIPS = 0.22
/** How far from a big tree's middle the garden's benches stand, under its crown, each turned away from it. */
const UNDER_TREE = 0.8
/** One gets onto a bench from before it, a body clear of its edge. */
const BENCH_FROM = 0.6

/** A lamp on a side table. */
const lampTable = (x: number, z: number): Item[] => [
  { kind: 'sideTable', at: [x, 0, z] },
  { kind: 'lamp', at: [x, SIDE_TOP, z] },
]

/** A long sofa's three seats, the middle one first. */
const longSofaSeats = (sofa: Spot): Place[] =>
  [1, 0, 2].map((index) => LONG_SOFA.seats[index]).map((x) => sitOn(sofa, [x, 0, LONG_SOFA_HIPS], [x, 0, LONG_SOFA.seatFront + CLEAR], 'lounge'))

/** A bench at a spot, and its two seats, got onto from before it. */
function benchSeats(bench: Spot): { item: Item; seats: Place[] } {
  return {
    item: { kind: 'bench', at: bench.position, yaw: bench.yaw },
    seats: BENCH.seats.map((x) => sitOn(bench, [x, 0, 0], [x, 0, BENCH_FROM], 'stool')),
  }
}

/** A place to stand at, turned to `facing`. */
const standAt = (x: number, z: number, facing: number): Place => ({ at: [x, 0, z], facing, pose: 'stand' })

/**
 * A lounge in a slot, in the slot's own x: everything that stands keeps left of the strip along the slot's
 * right side, which in the right slot is the way off the lift's landing to the walkway, and short of the
 * walkway along the front; one gets onto its seats from that strip or from the aisles between them. Each look
 * is made of the owner's furniture only (`LOUNGE_FURNITURE`) and rests `LOUNGE_SEATS`, in what fits it
 * (2026-12-06):
 * - sofa: two sectionals, one behind the other, each with its low table, three seats and the long one, and a
 *   lamp on a side table;
 * - café: two tables, four stools round each and a cup on it, and the coffee counter against the back wall,
 *   cups either side of its machine;
 * - garden: two big trees in their pots, each on a round rug with a bench before and behind it under its crown,
 *   turned away from it, and plants all round;
 * - nap: four long sofas, two along each side, turned to each other across a long rug, three seats each (there
 *   is no lying down yet), and lamps on side tables in the front corners;
 * - reading: eight armchairs in two rows, turned to the open right side of the floor, as to a window, and floor
 *   lamps between them, each with its shade over a chair;
 * - game: a table tennis table, two arcade cabinets against the back wall and two benches beside the table; one
 *   rests standing at either end of the table and before each cabinet, as to play, or sitting on the benches.
 */
function lounge(kind: LoungeKind): LoungeFit {
  switch (kind) {
    case 'sofa': {
      // The front one first, from its middle seat
      const sofas: Spot[] = [-0.9, -3.69].map((z) => ({ position: [-0.9, 0, z], yaw: 0 }))
      const [front, back] = sofas.map(sectionalSeats)
      return {
        items: [
          { kind: 'rug', at: [-0.6, 0, -1.5], width: 3.5, depth: 5.6 },
          ...sofas.flatMap((sofa): Item[] => [
            { kind: 'sectional', at: sofa.position, yaw: sofa.yaw },
            { kind: 'loopTable', at: [-1.2, 0, sofa.position[2] + 1.59] },
          ]),
          ...lampTable(-2.05, 1.05),
          plant(-2.1, 1.75),
          plant(0.8, 1.7),
        ],
        rests: [...front.row, ...back.row, front.long, back.long],
      }
    }
    case 'cafe': {
      // Four stools round each table, the front one first; a cup on each, and two on the counter, either side of its machine
      const tables: [number, number][] = [[-0.6, 0.8], [-0.6, -2.0]]
      const seats = tables.map((middle) => stoolRing(middle, CAFE_TABLE / 2 + 0.32))
      const counter = { x: -1.2, z: BACK + 0.05 + COFFEE_COUNTER.back }
      const beside = (COFFEE_COUNTER.free.from + COFFEE_COUNTER.free.to) / 2
      return {
        items: [
          { kind: 'coffeeCounter', at: [counter.x, 0, counter.z] },
          ...[-1, 1].map((side): Item => ({ kind: 'cup', at: [counter.x + side * beside, COFFEE_COUNTER.top, counter.z + 0.05] })),
          ...tables.flatMap(([x, z]): Item[] => [
            { kind: 'table', at: [x, 0, z], length: CAFE_TABLE, depth: CAFE_TABLE },
            { kind: 'cup', at: [x + 0.12, TABLE_HEIGHT, z - 0.08] },
            { kind: 'cup', at: [x - 0.14, TABLE_HEIGHT, z + 0.1] },
          ]),
          ...seats.flat().map(({ item }) => item),
          plant(0.6, BACK + 0.3),
          plant(-2.1, 1.6),
        ],
        rests: [0, 1, 2, 3].flatMap((index) => seats.map((round) => round[index].place)),
      }
    }
    case 'garden': {
      // Two big trees, one behind the other, each on a round rug, a bench behind it and one before it, turned away from it
      const trees: [number, number][] = [[-0.65, 0.1], [-0.65, -2.65]]
      const benches = trees.map(([x, z]) => [
        benchSeats({ position: [x, 0, z + UNDER_TREE], yaw: 0 }),
        benchSeats({ position: [x, 0, z - UNDER_TREE], yaw: Math.PI }),
      ])
      return {
        items: [
          ...trees.flatMap(([x, z]): Item[] => [{ kind: 'roundRug', at: [x, 0, z], radius: 1.05 }, { kind: 'bigTreePlanter', at: [x, 0, z] }]),
          ...benches.flat().map(({ item }) => item),
          // And plants all round: in the corners, and on both sides between the trees
          plant(-2.15, BACK + 0.3),
          plant(0.85, BACK + 0.3),
          plant(-2.15, -1.25),
          plant(0.85, -1.25),
          plant(-2.15, 1.75),
          plant(0.85, 1.75),
        ],
        // The front tree's benches first, a seat of each by turns
        rests: [0, 1].flatMap((seat) => benches.flatMap((pair) => pair.map((bench) => bench.seats[seat]))),
      }
    }
    case 'nap': {
      // Four long sofas, two along each side of the slot, turned to each other across a long rug; the front ones first
      const along = [-0.48, -3.0]
      const sofas = along.map((z): [Spot, Spot] => [
        { position: [LEFT_SOFA_X, 0, z], yaw: Math.PI / 2 },
        { position: [RIGHT_SOFA_X, 0, z], yaw: -Math.PI / 2 },
      ])
      const seats = sofas.map((pair) => pair.map(longSofaSeats))
      return {
        items: [
          { kind: 'rug', at: [-0.62, 0, -1.74], width: 3.2, depth: 5.0 },
          ...sofas.flat().map((sofa): Item => ({ kind: 'longSofa', at: sofa.position, yaw: sofa.yaw })),
          ...lampTable(-2.05, 1.3),
          ...lampTable(0.75, 1.3),
          plant(-0.65, 1.7),
        ],
        // A seat of each sofa by turns, the middle ones first: the third seat of each is left over
        rests: [0, 1, 2].flatMap((seat) => seats.flatMap((pair) => pair.map((sofa) => sofa[seat]))).slice(0, LOUNGE_SEATS),
      }
    }
    case 'reading': {
      // Two rows of armchairs turned to the open right side of the floor, as to a window, the front ones first
      const chairs: Spot[] = [1.65, 0, -1.6, -3.25].flatMap((z) => [-1.8, -0.1].map((x): Spot => ({ position: [x, 0, z], yaw: Math.PI / 2 })))
      return {
        items: [
          { kind: 'rug', at: [-0.95, 0, -0.8], width: 2.8, depth: 6.1 },
          { kind: 'bookshelf', at: [-1.7, 0, BOOKSHELF_Z] },
          { kind: 'bookshelf', at: [-0.6, 0, BOOKSHELF_Z] },
          ...chairs.map((chair): Item => ({ kind: 'armchair', at: chair.position, yaw: chair.yaw })),
          // A floor lamp between two chairs of each row, its shade out over the chair behind it
          { kind: 'floorLamp', at: [-1.8, 0, -2.425], yaw: Math.PI / 2 },
          { kind: 'floorLamp', at: [-0.1, 0, 0.825], yaw: Math.PI / 2 },
          plant(0.75, BACK + 0.3),
        ],
        rests: chairs.map((chair) => sitOn(chair, [0, 0, ARMCHAIR_SEAT], [0, 0, ARMCHAIR_FRONT + CLEAR], 'lounge')),
      }
    }
    case 'game': {
      // The table tennis table down the middle, its ends to the back and the front; the arcade cabinets against the back wall,
      // turned to the front; and two benches along the slot's left side, turned to the table, to look on from
      const table = { x: -0.6, z: -0.9 }
      const arcadeZ = BACK + 0.05 + ARCADE.back
      const arcades = [-1.75, -0.75]
      const benches = [-1.4, -0.25].map((z) => benchSeats({ position: [-2.15, 0, z], yaw: Math.PI / 2 }))
      return {
        items: [
          { kind: 'pingPongTable', at: [table.x, 0, table.z] },
          ...arcades.map((x): Item => ({ kind: 'arcade', at: [x, 0, arcadeZ] })),
          ...benches.map(({ item }) => item),
          plant(0.75, BACK + 0.3),
          plant(-2.1, 1.6),
          plant(0.8, 1.7),
        ],
        rests: [
          // At the table's two ends, as to play, and before each cabinet, then on the benches
          standAt(table.x, table.z - PING_PONG_TABLE.player, 0),
          standAt(table.x, table.z + PING_PONG_TABLE.player, Math.PI),
          ...arcades.map((x) => standAt(x, arcadeZ + ARCADE.player, Math.PI)),
          ...benches.flatMap(({ seats }) => seats),
        ],
      }
    }
  }
}

const shiftItem = (item: Item, dx: number): Item => ({ ...item, at: [item.at[0] + dx, item.at[1], item.at[2]] })
const shiftPoint = ([x, y, z]: Vec3, dx: number): Vec3 => [x + dx, y, z]
const shiftPlace = (place: Place, dx: number): Place => ({
  ...place,
  at: shiftPoint(place.at, dx),
  ...(place.from ? { from: shiftPoint(place.from, dx) } : {}),
})

/** Each department's colours, in the table's order (and round again past the sixth): every floor of a department is in its own. */
const KIT_TINTS = [
  { floor: tokens.kitFloor1, wall: tokens.kitWall, band: tokens.kitBand1, retro: RETRO.floorMint },
  { floor: tokens.kitFloor2, wall: tokens.kitWall, band: tokens.kitBand2, retro: RETRO.floorYellow },
  { floor: tokens.kitFloor3, wall: tokens.kitWall, band: tokens.kitBand3, retro: RETRO.floorLavender },
  { floor: tokens.kitFloor4, wall: tokens.kitWall, band: tokens.kitBand4, retro: RETRO.floorPink },
  { floor: tokens.kitFloor5, wall: tokens.kitWall, band: tokens.kitBand5, retro: RETRO.floorBlue },
  { floor: tokens.kitFloor6, wall: tokens.kitWall, band: tokens.kitBand6, retro: RETRO.floorLime },
] as const

/** A department's colours, by its index in the table. */
const kitTint = (department: number) => KIT_TINTS[department % KIT_TINTS.length]

/** A room on a kit floor: its kind, the slot it starts at, whether it takes the next slot too, and how many live in it. */
export interface KitRoom {
  kind: RoomKind
  slot: number
  wide: boolean
  people: number
}

/** A kit floor: its department (for its colours), its level (1 at the bottom, for its lounges' looks) and its rooms. */
export interface KitFloor {
  department: number
  level: number
  rooms: readonly KitRoom[]
}

/**
 * A kit floor's plan: its rooms in their slots, a lounge in every slot no room takes, its seats named
 * `lounge.rest1`… (two lounges by turns), and glass beside every room.
 */
export function kitFloorPlan({ department, level, rooms }: KitFloor): FloorPlan {
  const items: Item[] = []
  const places: Record<string, Place> = {}
  /** What holds each slot: the index of a room, or null for a lounge. */
  const holder = ROOM_SLOTS.map((_, slot) => {
    const index = rooms.findIndex((room) => room.slot === slot || (room.wide && room.slot + 1 === slot))
    return index < 0 ? null : index
  })
  const lounges = ROOM_SLOTS.flatMap((slot, index) => {
    if (holder[index] !== null) return []
    const middle = (slot.minX + slot.maxX) / 2
    const fit = lounge(loungeOf(level, index))
    items.push(...fit.items.map((item) => shiftItem(item, middle)))
    return [fit.rests.map((place) => shiftPlace(place, middle))]
  })
  // Every seat of the floor's lounges, two lounges by turns: those who live on the floor take the first ones
  const seats = Array.from({ length: LOUNGE_SEATS }, (_, index) => lounges.map((rests) => rests[index])).flat()
  loungeRestNames(seats.length).forEach((name, index) => (places[name] = seats[index]))
  for (const room of rooms) {
    const span = roomSpan(room.slot, room.wide)
    const middle = (span.minX + span.maxX) / 2
    const fit = roomFit(room.kind, room.wide, room.people)
    const names = roomPlaceNames(room.kind, room.people)
    items.push(...fit.items.map((item) => shiftItem(item, middle)))
    const named: [string[], readonly Place[]][] = [
      [names.work, fit.work],
      [names.sub, fit.sub],
      [[names.shelf, names.board], [fit.shelf, fit.board]],
    ]
    for (const [list, spots] of named) list.forEach((name, i) => (places[name] = shiftPlace(spots[i], middle)))
  }
  // Glass between two slots where either holds a room, but not inside a wide room.
  const glass: GlassRun[] = ROOM_SLOTS.slice(1).flatMap((slot, index): GlassRun[] => {
    const [left, right] = [holder[index], holder[index + 1]]
    return (left === null && right === null) || left === right ? [] : [{ from: [slot.minX, BACK], to: [slot.minX, GLASS_END], panes: 5 }]
  })
  return { tint: kitTint(department), glass, items, places }
}
