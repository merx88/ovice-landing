// The Claude building's staff floor (2F, §5.2): where each conversation the
// owner has with Claude sits as a staff member. Four desks, two at the back
// and two before them, each with Claude's seat and its computer at the left
// and, beside it along the desk, two stools for the subagents that staff
// member calls in without a harness's skill on (§5.2: they come out beside
// it). A staff member rests at its desk and thinks or works there when words
// come; the lift brings it in and takes it away. At the right, two shelves
// and a board at the back, and a corner to rest in. A staff member goes to
// the shelves to look something up, and to the board to write a plan: each
// desk has its own place at each (`shelf1`, `board1` for `desk1`).
import { tokens } from '../../theme/tokens'
import { LOOP_TABLE } from '../building/measures'
import { SEAT_BEHIND_EDGE, workplace, type FloorPlan, type Item, type Place } from '../building/plan'
import { ROOM } from '../building/shellSpec'
import { BOOKSHELF_SIZE } from '../layout'
import { RETRO } from '../retro/palette'

const BACK = -ROOM.depth / 2
const WALL = BACK + 0.005

/** A desk: a long table, Claude's seat this far left of its middle, and the subagents' stools these far right of it. */
const DESK = { length: 2.6, depth: 0.75, seat: -0.75, stools: [0.3, 0.95] } as const
/** The four desks' middles, in the order the staff take them: the back row, then the front. */
const DESKS = [
  { x: -4.6, z: -2.3 },
  { x: -0.6, z: -2.3 },
  { x: -4.6, z: 1.3 },
  { x: -0.6, z: 1.3 },
] as const
const hipsOf = (z: number) => z - DESK.depth / 2 - SEAT_BEHIND_EDGE
/** A subagent sits down from behind its stool. */
const STOOL_FROM = 0.6
/** The stools' names beside a desk, by its number. */
const STOOL_NAMES = ['a', 'b'] as const

const desks: Item[] = DESKS.flatMap(({ x, z }): Item[] => [
  { kind: 'table', at: [x, 0, z], length: DESK.length, depth: DESK.depth },
  ...workplace({ hips: [x + DESK.seat, 0, hipsOf(z)], facing: 0, seat: 'officeChair', with: 'computer' }),
  ...DESK.stools.flatMap((along) => workplace({ hips: [x + along, 0, hipsOf(z)], facing: 0, seat: 'stool', with: 'laptop' })),
])

/** The two bookshelves at the back, right of the desks, and the board right of them. */
const SHELVES = [1.2, 2.3] as const
const BOARD_X = 4.4
/** Where the staff stand at the shelves and at the board, a place for each desk, turned to the wall. */
const AT_SHELVES = [0.95, 1.5, 2.05, 2.6] as const
const AT_BOARD = [3.55, 4.15, 4.75, 5.35] as const
const AT_WALL_Z = -3.5

/** The rest corner, as the development floor has it: two armchairs and a table before them. */
const ARMCHAIRS = [3.7, 5.9] as const
const ARMCHAIR_Z = 2.4

export const STAFF_FLOOR: FloorPlan = {
  tint: { floor: tokens.staffFloor, wall: tokens.staffWall, band: tokens.staffBand, retro: RETRO.floorApricot },
  glass: [],
  items: [
    // 1. The desks.
    ...desks,
    // 2. Shelves and a board at the back.
    ...SHELVES.map((x): Item => ({ kind: 'bookshelf', at: [x, 0, BACK + BOOKSHELF_SIZE.depth / 2 + 0.05] })),
    { kind: 'whiteboard', at: [BOARD_X, 1.5, WALL], says: ['Ask', 'Think', 'Answer'] },
    // 3. A place to rest.
    { kind: 'rug', at: [4.8, 0, 2.9], width: 3.8, depth: 2.3 },
    ...ARMCHAIRS.map((x): Item => ({ kind: 'armchair', at: [x, 0, ARMCHAIR_Z] })),
    { kind: 'loopTable', at: [4.8, 0, 3.45] },
    { kind: 'cup', at: [5.05, LOOP_TABLE.height, 3.5] },
    { kind: 'plant', at: [-6.8, 0, -3.95] },
    { kind: 'plant', at: [6.85, 0, -0.6] },
    { kind: 'plant', at: [-6.8, 0, 3.95] },
    { kind: 'plant', at: [1.6, 0, 3.9] },
  ],
  places: {
    // Claude's seat at each desk, sat down on from its left; the stools beside it, sat down on from behind.
    ...Object.fromEntries(
      DESKS.flatMap(({ x, z }, index): [string, Place][] => {
        const hips = hipsOf(z)
        const seat = x + DESK.seat
        return [
          [`desk${index + 1}`, { at: [seat, 0, hips], facing: 0, pose: 'chair', from: [seat - 0.75, 0, hips - 0.2] }],
          ...DESK.stools.map((along, side): [string, Place] => [
            `stool${index + 1}${STOOL_NAMES[side]}`,
            { at: [x + along, 0, hips], facing: 0, pose: 'stool', from: [x + along, 0, hips - STOOL_FROM] },
          ]),
        ]
      }),
    ),
    // Each desk's places at the shelves and at the board.
    ...Object.fromEntries(AT_SHELVES.map((x, index): [string, Place] => [`shelf${index + 1}`, { at: [x, 0, AT_WALL_Z], facing: Math.PI, pose: 'stand', prop: 'shelf' }])),
    ...Object.fromEntries(AT_BOARD.map((x, index): [string, Place] => [`board${index + 1}`, { at: [x, 0, AT_WALL_Z], facing: Math.PI, pose: 'stand', prop: 'board' }])),
  },
}
