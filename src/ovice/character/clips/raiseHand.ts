// Waiting for the owner's answer with a hand up, as one does to be seen: the
// right hand comes up beside the head and stays there, open, its palm to the
// room, rocking a little now and then; the other hand stays where it was (on
// the keys at the desk, down at the side on its feet).
import { ARM_WAVE_IN as ARM_UP_STANDING } from './standing'
import {
  add, ARM_DOWN, ARM_ON_KEYS, armFromKeys, arms, breathing, evenRoll, mixArm, ramp, seatedBase, standingBase, TAU, type ArmPose,
  type Pose, type ProceduralClip,
} from './shared'

/** The raised arm at the desk: the wave's inner pose, the open hand up beside the head (see `wave`). */
const ARM_UP_SEATED: ArmPose = { upper: [0.23, -0.14, 0.44], fore: [-1.31, -0.89, 0.78], hand: [-0.14, -0.04, 0] }

/** Seconds the hand takes to go up when the clip begins. */
const RAISE = 0.5
/** Once in this long (s) the raised hand rocks, for this long (s): it is up still, to be seen, and not waving. */
const ROCK = { every: 4, takes: 1.2 } as const

/** The raised hand's little rock, `t` seconds in: nothing most of the time, a slow shake once every `ROCK.every`. */
function rocking(t: number): number {
  const into = t % ROCK.every
  if (into > ROCK.takes) return 0
  return Math.sin((into / ROCK.takes) * TAU * 2) * Math.sin((into / ROCK.takes) * Math.PI)
}

/** Over a body with its arms laid in, the hand at `raised` of the way up and rocking by `rock`. */
function handUp(base: Pose, raised: number, rock: number): Pose {
  return add(base, {
    // The head tips a little towards the raised hand, as one who waits looks up.
    head: { rot: [-0.05 * raised, 0, 0.06 * raised] },
    'arm_R.002': { rot: [0, 0.12 * rock, 0] },
    'arm_R.003': { rot: [0, 0, 0.15 * rock] },
  })
}

/** At the desk, a hand up: the right hand leaves the keys and stays raised beside the head. */
export const raiseHand: ProceduralClip = {
  duration: null,
  sample: (t) => {
    const raised = ramp(t, 0, RAISE)
    const arm = evenRoll(armFromKeys(ARM_UP_SEATED, raised), raised)
    return handUp(add({ ...seatedBase, ...arms(ARM_ON_KEYS, arm) }, breathing(t)), raised, rocking(t) * raised)
  },
}

/** On its feet, a hand up: the right hand comes up from its side and stays raised beside the head. */
export const standRaiseHand: ProceduralClip = {
  duration: null,
  sample: (t) => {
    const raised = ramp(t, 0, RAISE)
    const arm = evenRoll(mixArm(ARM_DOWN, ARM_UP_STANDING, raised), raised)
    return handUp(add({ ...standingBase, ...arms(ARM_DOWN, arm) }, breathing(t)), raised, rocking(t) * raised)
  },
}
