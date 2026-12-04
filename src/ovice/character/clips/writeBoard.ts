// Writing on a board on its feet: the right arm up at shoulder height in
// front of it, the hand going along a line in small strokes and starting the
// next one below, the eyes on the hand. The left arm stays down.
import { add, ARM_DOWN, arms, breathing, standingBase, TAU, type ArmPose, type ProceduralClip } from './shared'

/** The writing arm, in left-arm numbers: swung forward and raised a little over level, the forearm reaching on ahead. */
const ARM_AT_BOARD: ArmPose = { upper: [0, -1.0, 0.35], fore: [0, -0.2, 0.1], hand: [0, -0.1, 0] }

/** A line is written along and back in this long (s); strokes per second. */
const LINE = { period: 2.4, strokes: 3 } as const

/** At the board: one line after another, as long as it is left to. */
export const writeBoard: ProceduralClip = {
  duration: null,
  sample: (t) => {
    const along = Math.sin((t * TAU) / LINE.period)
    const stroke = Math.sin(t * TAU * LINE.strokes)
    // Once a line is done the hand goes down to the next and back up: a slow fall and rise over two lines.
    const line = 0.5 - 0.5 * Math.cos((t * TAU) / (LINE.period * 2))
    return add(add({ ...standingBase, ...arms(ARM_DOWN, ARM_AT_BOARD) }, breathing(t)), {
      'arm_R.001': { rot: [0, -0.16 * along, -(0.05 * stroke - 0.12 * line)] },
      'arm_R.003': { rot: [0, 0, -0.15 * stroke] },
      head: { rot: [0.05 * line - 0.12, -0.22 - 0.12 * along, 0] },
      body: { rot: [0, -0.06 - 0.03 * along, 0] },
    })
  },
}
