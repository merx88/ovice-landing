// The Claude building's memory (B1 기억 창고, §5.2): what each staff member
// has in mind. The stacks are drawn as the archive's are, in four columns
// with a way between each: in a live building each staff member has a
// section of them (`livePlan`), every shelf of it as full as that
// conversation's context, a sign on it with the percent, and the gauge on the
// wall shows the fullest. The fills here are the floor's own, drawn where it
// is seen on its own. A desk to look things up at, at the front.
import { tokens } from '../../theme/tokens'
import { SEAT_BEHIND_EDGE, workplace, type FloorPlan, type Item } from '../building/plan'
import { ROOM } from '../building/shellSpec'
import { DESK_SIZE, DESK_TOP_Y } from '../layout'
import { RETRO } from '../retro/palette'

const BACK = -ROOM.depth / 2
const WALL = BACK + 0.005

/** The stacks: four columns of three shelves, a way between each column; one column for each desk upstairs. */
const STACKS = { rows: [-3.6, -2, -0.4], along: [-5.6, -3.6, -1.6, 0.4] } as const
/** How full each column is, seen on its own: one nearly full, one half, one begun, one empty. */
const FILL = [0.9, 0.5, 0.2, 0] as const
const stacks: Item[] = STACKS.rows.flatMap((z) => STACKS.along.map((x, column): Item => ({ kind: 'archiveShelf', at: [x, 0, z], fill: FILL[column] })))

const READING = { x: 4.2, z: 2.6 } as const
const readingHips = READING.z - DESK_SIZE.depth / 2 - SEAT_BEHIND_EDGE

export const MEMORY_FLOOR: FloorPlan = {
  tint: { floor: tokens.memoryFloor, wall: tokens.memoryWall, band: tokens.memoryBand, retro: RETRO.floorApricot },
  glass: [],
  items: [
    // 1. The stacks, and the gauge of the fullest.
    ...stacks,
    { kind: 'gauge', at: [3.2, 1.7, WALL], fill: Math.max(...FILL) },
    // 2. The desk to look things up at.
    { kind: 'desk', at: [READING.x, 0, READING.z] },
    ...workplace({ hips: [READING.x, 0, readingHips], facing: 0, seat: 'officeChair', with: 'computer' }),
    { kind: 'lamp', at: [READING.x + 0.9, DESK_TOP_Y, READING.z] },
    { kind: 'plant', at: [1.6, 0, -3.95] },
    { kind: 'plant', at: [6.85, 0, -0.5] },
    { kind: 'plant', at: [6.85, 0, 3.95] },
    { kind: 'plant', at: [-6.8, 0, 3.9] },
  ],
  places: {},
}
