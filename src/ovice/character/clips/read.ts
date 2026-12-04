// Reading what is held: the folder in both hands, the eyes down on it, and a
// page turned now and then. On its feet, on a stool and back in a sofa; the
// legs and the root stay as the place has them.
import { ARM_HOLDING } from './holdFile'
import { loungeBase } from './lounge'
import { add, arms, breathing, hold, standingBase, TAU, type ArmPose, type Pose, type ProceduralClip } from './shared'
import { stoolBase } from './stool'

/** A page is turned once every this long (s), and the turn takes this long (s). */
export const PAGE = { every: 4.5, turn: 0.9 } as const

/** The sofa's sitter leans back by this much (rad): its arms are turned forward by as much, to hold the folder where the others do. */
const LOUNGE_LEAN = 0.15
const ARM_HOLDING_LOUNGE: ArmPose = { ...ARM_HOLDING, upper: [(ARM_HOLDING.upper?.[0] ?? 0) + LOUNGE_LEAN, ARM_HOLDING.upper?.[1] ?? 0, ARM_HOLDING.upper?.[2] ?? 0] }

/**
 * The upper body of one who reads what it holds, `t` seconds in: both hands
 * on the folder, the head bowed over it and following the lines, and once
 * every `PAGE.every` the right hand lifting a page over.
 */
export function reading(t: number, holding: ArmPose = ARM_HOLDING): Pose {
  const into = t % PAGE.every
  const turn = hold(into, PAGE.every - PAGE.turn, PAGE.every, PAGE.turn / 3)
  const lines = Math.sin((t * TAU) / 1.6)
  return add(arms(holding), {
    head: { rot: [0.32 - 0.05 * turn, 0.05 * lines - 0.12 * turn, 0] },
    'arm_R.002': { rot: [0, -0.3 * turn, 0.35 * turn] },
    'arm_R.003': { rot: [0.4 * turn, 0, 0] },
  })
}

/** Reading on its feet. */
export const read: ProceduralClip = {
  duration: null,
  sample: (t) => add({ ...standingBase, ...reading(t) }, breathing(t)),
}

/** Reading on a stool. */
export const stoolRead: ProceduralClip = {
  duration: null,
  sample: (t) => add({ ...stoolBase, ...reading(t) }, breathing(t)),
}

/** Reading back in a sofa; the head is bowed from where the sofa's sitter holds it. */
export const loungeRead: ProceduralClip = {
  duration: null,
  sample: (t) => add(add({ ...loungeBase, ...reading(t, ARM_HOLDING_LOUNGE) }, { head: { rot: [LOUNGE_LEAN, 0, 0] } }), breathing(t)),
}
