// On a stool: no back to lean on and nothing in front to lean over. Every
// clip here keeps the sitter on the seat, its legs over the edge, and starts
// and ends with the arms down by its sides.
import { CHARACTER_HEM_HEIGHT } from '../../scene/layout'
import { STOOL } from '../../scene/meeting/layout'
import { add, arms, breathing, evenRoll, hold, legs, mixArm, TAU, type ArmPose, type Pose, type ProceduralClip } from './shared'
import { ARM_WAVE_IN, ARM_WAVE_OUT, LOOK_AROUND_SECONDS, lookingAround, STRETCH_SECONDS, stretching, thinkingUpright } from './standing'

/** How far a body is lifted off the floor for the hem of its hoodie to rest on a stool. */
export const STOOL_LIFT = STOOL.seatHeight - CHARACTER_HEM_HEIGHT

/**
 * An arm down by the side, the hand beside the hip at the seat's edge. The
 * legs are too short and too far under the hoodie for a hand to rest on.
 */
export const ARM_BY_SEAT: ArmPose = { upper: [-0.3, -0.12, -0.83], fore: [0.17, 0.1, -0.45], hand: [-0.05, 0.02, 0.03] }

/** Sitting upright on a stool, the legs over its edge, the feet hanging, and the arms down by its sides. */
export const stoolBase: Pose = {
  'root 1': { pos: [0, STOOL_LIFT, 0] },
  ...arms(ARM_BY_SEAT),
  ...legs({ thigh: [-1.3, 0, 0.1], shin: [1.1, 0, 0], foot: [0.15, 0, 0] }),
}

/** Sitting on a stool, breathing. */
export const stoolIdle: ProceduralClip = {
  duration: null,
  sample: (t) => add(stoolBase, breathing(t)),
}

/** A look around from the stool: the head alone turns, to one side, to the other, and back. */
export const stoolLookAround: ProceduralClip = {
  duration: LOOK_AROUND_SECONDS,
  sample: (time) => {
    const t = Math.min(time, LOOK_AROUND_SECONDS)
    return add(add(stoolBase, breathing(t)), lookingAround(t))
  },
}

/** A stretch on the stool: both arms up from its sides, leaning back a little, and down again. */
export const stoolStretch: ProceduralClip = {
  duration: STRETCH_SECONDS,
  sample: (time) => {
    const t = Math.min(time, STRETCH_SECONDS)
    return { ...stoolBase, ...stretching(t, ARM_BY_SEAT) }
  },
}

const WAVE = { duration: 2.6, raise: 0.45, rate: 2.2 } as const

/** A greeting from the stool: the right hand comes up from beside the seat, waves beside the head and goes back down. */
export const stoolWave: ProceduralClip = {
  duration: WAVE.duration,
  sample: (time) => {
    const t = Math.min(time, WAVE.duration)
    const raised = hold(t, 0, WAVE.duration, WAVE.raise)
    const outwards = 0.5 - 0.5 * Math.cos((t - WAVE.raise) * TAU * WAVE.rate)
    // The stool's sitter is as upright as one who stands: the wave on its feet, from beside the seat.
    const waving = evenRoll(mixArm(ARM_BY_SEAT, mixArm(ARM_WAVE_IN, ARM_WAVE_OUT, outwards), raised), raised)
    return add(add({ ...stoolBase, ...arms(ARM_BY_SEAT, waving) }, breathing(t)), {
      head: { rot: [-0.04 * raised, 0, 0.08 * raised] },
    })
  },
}

/** Thinking it over on the stool: one hand at the chin, the other beside the seat. */
export const stoolThink: ProceduralClip = {
  duration: null,
  sample: (t) => add({ ...stoolBase, ...thinkingUpright(t, ARM_BY_SEAT) }, breathing(t)),
}
