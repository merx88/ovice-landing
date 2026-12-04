// On its feet with nothing to carry: standing about, greeting from where it
// stands, looking round, stretching and thinking it over. Every clip here
// starts and ends standing with the arms down, and leaves the legs and the
// root where they are.
import {
  add,
  ARM_DOWN,
  ARM_TO_CHIN,
  ARM_UP,
  arms,
  breathing,
  evenRoll,
  hold,
  mixArm,
  ramp,
  standingBase,
  TAU,
  upright,
  type ArmPose,
  type Pose,
  type ProceduralClip,
} from './shared'

/** How far the body rocks from foot to foot (rad), and how long one rock there and back takes (s). */
const SWAY = { angle: 0.018, period: 5.2 } as const

/** Standing with the arms down, breathing, rocking a little from foot to foot. */
export const standIdle: ProceduralClip = {
  duration: null,
  sample: (t) => {
    const sway = SWAY.angle * Math.sin((t * TAU) / SWAY.period)
    return add(add(standingBase, breathing(t)), {
      body: { rot: [0, 0, sway] },
      head: { rot: [0, 0, -sway * 0.6] },
    })
  },
}

const WAVE = { duration: 2.6, raise: 0.45, rate: 2.2 } as const

/**
 * The arm raised beside the head, the open hand up with its palm to the room,
 * at the inner and the outer end of a wave. They are the poses of the wave at
 * the desk, turned by as much as the seated body leans forward, which the
 * standing body does not.
 */
export const ARM_WAVE_IN: ArmPose = { upper: [0.55, -0.14, 0.44], fore: [-1.31, -0.89, 0.78], hand: [-0.14, -0.04, 0] }
export const ARM_WAVE_OUT: ArmPose = { upper: [0.55, -0.14, 0.44], fore: [-1.73, -0.37, 0.42], hand: [-0.14, 0.05, 0] }

/** A greeting on its feet: the right hand comes up from its side, waves beside the head and goes back down. */
export const standWave: ProceduralClip = {
  duration: WAVE.duration,
  sample: (time) => {
    const t = Math.min(time, WAVE.duration)
    const raised = hold(t, 0, WAVE.duration, WAVE.raise)
    const outwards = 0.5 - 0.5 * Math.cos((t - WAVE.raise) * TAU * WAVE.rate)
    // The poses roll the forearm a quarter turn and more against the upper arm: shared out as the arm comes up,
    // the sleeve does not crumple.
    const waving = evenRoll(mixArm(ARM_DOWN, mixArm(ARM_WAVE_IN, ARM_WAVE_OUT, outwards), raised), raised)
    return add(add({ ...standingBase, ...arms(ARM_DOWN, waving) }, breathing(t)), {
      // The head tips towards the waving hand.
      head: { rot: [-0.04 * raised, 0, 0.08 * raised] },
    })
  },
}

// --- Gestures of an upright body, wherever its legs are ------------------------
// A stool's sitter is as upright as one who stands: these layers are laid over
// either base, and touch nothing but the body, the head and the arms.

/** How long a look around takes (s). */
export const LOOK_AROUND_SECONDS = 3
const LOOK = { duration: LOOK_AROUND_SECONDS, turn: 0.66 } as const

/** The head alone turned to one side, then the other, `t` seconds in: nothing at the start and at the end. */
export function lookingAround(t: number): Pose {
  const side = hold(t, 0, 1.5, 0.5) - hold(t, 1.4, LOOK.duration, 0.5)
  return { head: { rot: [-0.06 * Math.abs(side), LOOK.turn * side, 0.05 * side] } }
}

/** How long a stretch takes (s). */
export const STRETCH_SECONDS = 3
const STRETCH = { duration: STRETCH_SECONDS } as const

/**
 * The arms of a stretch from `rest` (both arms) and the body leaning back with
 * it, `t` seconds in: arms up, a little shake at the top, and back to `rest`.
 */
export function stretching(t: number, rest: ArmPose): Pose {
  const up = hold(t, 0, STRETCH.duration, 0.8, 0.9)
  const shake = Math.sin(t * TAU * 3) * hold(t, 0.9, 2.1, 0.3)
  return add(arms(mixArm(rest, ARM_UP, up)), {
    // Upright, it leans back less than in a chair: nothing holds it there.
    body: { rot: [-0.12 * up, 0, 0.02 * shake] },
    head: { rot: [-0.16 * up, 0, 0] },
    'arm_L.001': { rot: [0, 0, 0.04 * shake] },
    'arm_R.001': { rot: [0, 0, 0.04 * shake] },
  })
}

/** The hand at the chin, for an upright body. */
const ARM_CHIN_UPRIGHT = upright(ARM_TO_CHIN)
/** How long the hand takes to come up to the chin when the clip begins (s). */
const RAISE_TO_CHIN = 0.45

/**
 * Thinking it over, upright: the right hand comes up from `rest` to the chin
 * (`chin`, for a body that leans otherwise) and taps there, the head tilting slowly.
 */
export function thinkingUpright(t: number, rest: ArmPose, chin: ArmPose = ARM_CHIN_UPRIGHT): Pose {
  const raised = ramp(t, 0, RAISE_TO_CHIN)
  const ponder = Math.sin((t * TAU) / 4.2)
  const tapping = Math.max(0, Math.sin(t * TAU * 1.1)) * raised
  return add(arms(rest, mixArm(rest, chin, raised)), {
    // The head is turned a little away from the hand and tips slowly as it thinks.
    head: { rot: [0.02 * ponder - 0.04 * raised, -0.08 * raised + 0.05 * ponder, -0.06 * raised + 0.04 * ponder] },
    'arm_R.003': { rot: [0, 0.1 * tapping, 0] },
  })
}

/** A look around the room on its feet: the head turns to one side, to the other, and back. */
export const standLookAround: ProceduralClip = {
  duration: LOOK.duration,
  sample: (time) => {
    const t = Math.min(time, LOOK.duration)
    return add(add(standingBase, breathing(t)), lookingAround(t))
  },
}

/** A stretch on its feet: both arms up, leaning back a little, a shake at the top, and the arms down again. */
export const standStretch: ProceduralClip = {
  duration: STRETCH.duration,
  sample: (time) => {
    const t = Math.min(time, STRETCH.duration)
    return { ...standingBase, ...stretching(t, ARM_DOWN) }
  },
}

/** Thinking it over on its feet: one hand at the chin, the other down. */
export const standThink: ProceduralClip = {
  duration: null,
  sample: (t) => add({ ...standingBase, ...thinkingUpright(t, ARM_DOWN) }, breathing(t)),
}
