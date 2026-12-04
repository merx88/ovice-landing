// Looking along a shelf on its feet: the right hand up at the shelf going
// slowly along the spines and reaching in now and then, the head lifted to
// it. The left arm stays down.
import { add, ARM_DOWN, arms, breathing, hold, standingBase, TAU, type ArmPose, type ProceduralClip } from './shared'

/** The arm at the shelf, in left-arm numbers: swung forward and up over the shoulder, the forearm reaching on. */
const ARM_AT_SHELF: ArmPose = { upper: [0, -1.0, 0.55], fore: [0, -0.2, 0.15], hand: [0, -0.15, 0] }

/** One look along the shelf and back (s); a book is reached into once in this long (s), the reach taking a second. */
const ALONG = { period: 5 } as const
const REACH = { every: 6, takes: 1 } as const

/** At a shelf: along the spines and back, as long as it is left to. */
export const browseShelf: ProceduralClip = {
  duration: null,
  sample: (t) => {
    const along = Math.sin((t * TAU) / ALONG.period)
    const reach = hold(t % REACH.every, REACH.every - REACH.takes, REACH.every, REACH.takes / 3)
    return add(add({ ...standingBase, ...arms(ARM_DOWN, ARM_AT_SHELF) }, breathing(t)), {
      'arm_R.001': { rot: [0, -0.2 * along, -0.1 * reach] },
      'arm_R.002': { rot: [0, -0.25 * reach, 0] },
      head: { rot: [-0.2 - 0.05 * reach, -0.25 - 0.15 * along, 0] },
    })
  },
}
