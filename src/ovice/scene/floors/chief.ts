// The Claude building's owner's office (1F 대표실, §5.2): the owner's own
// desk, and by the lift the mailbox that whatever waits for the owner comes
// to, by mail, from the staff upstairs and from the companies' offices (a
// permission, a question). What has come lies on the desk as a pile of
// cards, as many as wait (up to eight are seen); the mailbox's flag stands
// up while any do. A screen of how things stand, and a sofa.
import { tokens } from '../../theme/tokens'
import { MAILBOX } from '../building/measures'
import { SEAT_BEHIND_EDGE, workplace, type FloorPlan } from '../building/plan'
import { ROOM } from '../building/shellSpec'
import { DESK_SIZE, DESK_TOP_Y } from '../layout'
import { RETRO } from '../retro/palette'

const BACK = -ROOM.depth / 2
const WALL = BACK + 0.005

/** The owner's desk, turned as the owner's floor's is: the seat on the viewer's side, facing the back. */
const DESK = { x: -2.6, z: -2.1 } as const
const OWNER_HIPS = [DESK.x, 0, DESK.z + DESK_SIZE.depth / 2 + SEAT_BEHIND_EDGE] as const
/** The mailbox, by the lift, and where one stands at it: before its slot. */
const MAILBOX_AT = { x: 5.3, z: BACK + 0.25 + MAILBOX.depth / 2 } as const
const MAILBOX_SPOT = [MAILBOX_AT.x, 0, MAILBOX_AT.z + MAILBOX.depth / 2 + 0.55] as const

export const CHIEF_FLOOR: FloorPlan = {
  tint: { floor: tokens.chiefFloor, wall: tokens.chiefWall, band: tokens.chiefBand, retro: RETRO.floorApricot },
  glass: [],
  items: [
    // 1. The owner's desk: the seat is the owner's, and stands empty; on the desk the cards that wait.
    { kind: 'wallCubes', at: [DESK.x, 1.75, WALL] },
    { kind: 'desk', at: [DESK.x, 0, DESK.z], yaw: Math.PI },
    ...workplace({ hips: [...OWNER_HIPS], facing: Math.PI, seat: 'officeChair' }),
    // The computer stands to one side, the cards to the other, the lamp at the end.
    { kind: 'computer', at: [DESK.x - 0.62, DESK_TOP_Y, DESK.z - 0.03] },
    { kind: 'cardPile', at: [DESK.x + 0.35, DESK_TOP_Y, DESK.z + 0.05], count: 3 },
    { kind: 'lamp', at: [DESK.x + 0.95, DESK_TOP_Y, DESK.z - 0.1] },
    { kind: 'coatStand', at: [-5.6, 0, -3.9] },
    // 2. The mailbox, by the lift.
    { kind: 'mailbox', at: [MAILBOX_AT.x, 0, MAILBOX_AT.z], raised: true },
    // 3. How things stand.
    { kind: 'screenBench', at: [1.6, 0, -4.05] },
    // 4. The sofa.
    { kind: 'rug', at: [-4.9, 0, 2.9], width: 4.2, depth: 2.6 },
    { kind: 'sectional', at: [-5.2, 0, 2.5] },
    { kind: 'loopTable', at: [-5.3, 0, 3.5] },
    { kind: 'plant', at: [-6.7, 0, -3.9] },
    { kind: 'plant', at: [6.85, 0, 3.95] },
    { kind: 'plant', at: [6.85, 0, -0.5] },
    { kind: 'plant', at: [-0.9, 0, 3.9] },
  ],
  places: {
    // Where the mail for the owner arrives, and where it comes from: the mailbox.
    mailbox: { at: [...MAILBOX_SPOT], facing: Math.PI, pose: 'stand' },
  },
}
