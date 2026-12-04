// Looking at a screen on a desk over the shoulder of the one sitting before
// it, on its feet: leaning in a little, the eyes down on the screen, the left
// hand down, and now and then the right hand pointing at something on
// the screen and going back down.
import { add, ARM_DOWN, arms, breathing, hold, mixArm, standingBase, TAU, type ArmPose, type Pose, type ProceduralClip } from './shared'

/** Leaning in over the shoulder before it, the head bowed to the screen below. */
const leaningIn: Pose = add(standingBase, {
  body: { rot: [0.14, 0, 0] },
  head: { rot: [0.16, 0, 0] },
})

/** The pointing arm, in left-arm numbers: swung forward and down to the screen, the forearm reaching on. */
const ARM_POINTING: ArmPose = { upper: [0, -0.95, -0.25], fore: [0, -0.25, 0.05], hand: [0, -0.1, 0] }

/** Once in this long (s) it points, for this long (s). */
const POINT = { every: 5, takes: 2 } as const

/** At a screen with another: looking on, and pointing now and then, as long as it is left to. */
export const lookScreen: ProceduralClip = {
  duration: null,
  sample: (t) => {
    const pointing = hold(t % POINT.every, POINT.every - POINT.takes, POINT.every, 0.5)
    const along = Math.sin((t * TAU) / 3.4)
    return add(add({ ...leaningIn, ...arms(ARM_DOWN, mixArm(ARM_DOWN, ARM_POINTING, pointing)) }, breathing(t)), {
      // The eyes go along the screen; while it points, the hand taps at what it points at.
      head: { rot: [0, 0.08 * along, 0] },
      'arm_R.003': { rot: [0, 0, 0.12 * Math.sin(t * TAU * 1.5) * pointing] },
    })
  },
}
