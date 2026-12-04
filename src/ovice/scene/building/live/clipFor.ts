// What a worker of a live building plays once it is at its place: chosen by
// what it does and how the place has it (on its feet, at a desk, on a stool,
// in a sofa) and what is there to work at (a board, a shelf, a screen looked
// at over a shoulder), and changed now and then, so that nobody at work holds
// one pose and rest is one still pose, held by every resident at rest.
//
// The owner's table of what each looks like (2026-12-02): at a computer one
// types; at the shelf one takes out a book and reads it; at the board one
// writes; one thinking sits with the chin on a hand; one waiting for the
// owner's answer has a hand up; one whose turn is over stretches; one who
// looks on stands behind another, at the same screen.
import type { Doing, Stage, StageWorker } from '../../../building/stage'
import { CLIPS, type ClipName } from '../../../character/clips'
import type { PlacePose, PlaceProp } from '../plan'

/**
 * What a worker is seen doing: what the stage has it do, or `done` once its turn is over and all it waits
 * for is the owner's next words (its every wait a turn end).
 */
export type Act = Doing | 'done'

/** What a worker is seen doing on a stage: `done` while it waits only for turn ends, else what the stage has it do. */
export function actOf(stage: Pick<Stage, 'queue' | 'asks'>, worker: Pick<StageWorker, 'id' | 'doing'>): Act {
  if ((worker.doing !== 'wait' && worker.doing !== 'rest') || !stage.queue.includes(worker.id)) return worker.doing
  const own = stage.asks.filter((ask) => ask.worker === worker.id)
  return own.length > 0 && own.every((ask) => ask.kind === 'turnEnd') ? 'done' : worker.doing
}

/** What each pose plays still: all of rest, and the last resort at work. */
export const STILL: Record<PlacePose, ClipName> = { chair: 'idle', stool: 'stoolIdle', lounge: 'loungeIdle', stand: 'standIdle', present: 'holdFile' }

/**
 * The clips each act may play at each pose, taken by turns, where the place
 * has nothing to work at (see `choicesFor` for a board, a shelf or a screen).
 * Every clip of a pose keeps the body where that pose has it: the desk's clips
 * sit leaning over the keys, the stool's and the sofa's sit on their seats,
 * and the standing ones stand (the clips of one pose are not safe at another:
 * each lifts and folds the legs its own way). At rest there are no turns:
 * one holds the pose's still clip (`STILL`) for good, so that a scene of
 * residents at rest has nothing to redraw; `called` greets once (see
 * `ONCE_CLIPS`) and then thinks; `wait` holds a hand up where the pose has
 * one to raise; `done` stretches once and then sits still.
 */
export const CLIP_CHOICES: Record<Act, Record<PlacePose, readonly ClipName[]>> = {
  rest: { chair: [STILL.chair], stool: [STILL.stool], lounge: [STILL.lounge], stand: [STILL.stand], present: [STILL.present] },
  called: {
    chair: ['wave'],
    stool: ['stoolWave'],
    lounge: ['loungeWave'],
    stand: ['standWave'],
    present: ['standWave'],
  },
  read: {
    chair: ['typing', 'think', 'tap'],
    stool: ['stoolRead', 'stoolLookAround'],
    lounge: ['loungeRead', 'loungeLookAround'],
    stand: ['read', 'standThink'],
    present: ['holdFile', 'holdFileLookAround'],
  },
  write: {
    chair: ['typing', 'tap'],
    stool: ['stoolRead', 'stoolThink'],
    lounge: ['loungeRead', 'loungeThink'],
    stand: ['read', 'standThink'],
    present: ['holdFile', 'holdFileLookAround'],
  },
  command: {
    chair: ['typing', 'tap'],
    stool: ['stoolThink', 'stoolRead'],
    lounge: ['loungeThink', 'loungeLookAround'],
    stand: ['standThink', 'standLookAround'],
    present: ['holdFile', 'holdFileLookAround'],
  },
  search: {
    chair: ['typing', 'lookAround', 'scratchHead'],
    stool: ['stoolLookAround', 'stoolThink'],
    lounge: ['loungeLookAround', 'loungeRead'],
    stand: ['standLookAround', 'read'],
    present: ['holdFile', 'holdFileLookAround'],
  },
  web: {
    chair: ['typing', 'lookAround', 'scratchHead'],
    stool: ['stoolRead', 'stoolLookAround'],
    lounge: ['loungeRead', 'loungeLookAround'],
    stand: ['read', 'standLookAround'],
    present: ['holdFile', 'holdFileLookAround'],
  },
  other: {
    chair: ['typing', 'think'],
    stool: ['stoolThink', 'stoolRead'],
    lounge: ['loungeRead', 'loungeThink'],
    stand: ['standThink', 'read'],
    present: ['holdFile', 'holdFileLookAround'],
  },
  think: {
    chair: ['think', 'scratchHead'],
    stool: ['stoolThink', 'stoolLookAround'],
    lounge: ['loungeThink', 'loungeLookAround'],
    stand: ['standThink', 'standLookAround'],
    present: ['holdFile', 'holdFileLookAround'],
  },
  wait: {
    chair: ['raiseHand'],
    stool: ['stoolIdle', 'stoolLookAround'],
    lounge: ['loungeIdle', 'loungeLookAround'],
    stand: ['standRaiseHand'],
    present: ['holdFile', 'holdFileLookAround'],
  },
  done: {
    chair: ['stretch'],
    stool: ['stoolStretch'],
    lounge: ['loungeStretch'],
    stand: ['standStretch'],
    present: [STILL.present],
  },
}

/**
 * What one standing at a prop plays there, by what it does: writing at a board, or stepping back to think it
 * over; at a shelf, looking along it and reading the book taken out; at a screen behind another, looking on
 * and pointing, or thinking it over. What it does not list, it plays as one standing with nothing to work at.
 */
const AT_PROP: Record<PlaceProp, Partial<Record<Act, readonly ClipName[]>>> = {
  board: {
    write: ['writeBoard', 'standThink'],
    command: ['writeBoard', 'standThink'],
    other: ['writeBoard', 'standThink'],
    think: ['writeBoard', 'standThink'],
  },
  shelf: {
    read: ['browseShelf', 'read'],
    search: ['browseShelf', 'read'],
    web: ['browseShelf', 'read'],
    write: ['browseShelf', 'read'],
    think: ['read', 'browseShelf'],
    other: ['read', 'browseShelf'],
  },
  screen: {
    read: ['lookScreen', 'standThink'],
    write: ['lookScreen', 'standThink'],
    command: ['lookScreen', 'standThink'],
    search: ['lookScreen', 'standThink'],
    web: ['lookScreen', 'standThink'],
    other: ['lookScreen', 'standThink'],
    think: ['standThink', 'lookScreen'],
  },
}

/** The clips an act may play at a place of this pose with this prop (a prop counts only where one stands at it). */
export function choicesFor(act: Act, pose: PlacePose, prop?: PlaceProp): readonly ClipName[] {
  return (pose === 'stand' && prop !== undefined ? AT_PROP[prop][act] : undefined) ?? CLIP_CHOICES[act][pose]
}

/** The clips at each pose that go on doing something for as long as they are played: what follows a one-shot at work. */
const BUSY_LOOPS: Record<PlacePose, readonly ClipName[]> = {
  chair: ['think', 'typing'],
  stool: ['stoolThink', 'stoolRead'],
  lounge: ['loungeThink', 'loungeRead'],
  stand: ['standThink', 'read'],
  present: ['holdFile', 'read'],
}

/** The clips played once on arrival, and never otherwise: the greetings, and getting on and off a seat. */
export const ONCE_CLIPS: readonly ClipName[] = ['wave', 'standWave', 'loungeWave', 'stoolWave', 'standUp', 'sitDown', 'hopOn', 'hopOff']

/** How long one turn is held (s) at work: the least and the most. */
const HOLD = { least: 3, most: 8 } as const

/** A number in [0, 1) for a worker and a count, the same every time. */
function unit(seed: number, count: number): number {
  let x = (seed ^ Math.imul(count + 0x632be5ab, 0x9e3779b1)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0
  return ((x ^ (x >>> 16)) >>> 0) / 2 ** 32
}

/** A worker's own number, from its id (FNV-1a): the same for one worker every time, different for its neighbours. */
export function seedOf(id: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 0x01000193) >>> 0
  return hash
}

/**
 * The turns, each held between `least` and `most` seconds as the worker's
 * seed has it: the first on its own, the others two at a time in spans of
 * `least + most`, split where the seed says. `turnAt` is which turn `seconds`
 * falls in, `turnStart` when a turn starts.
 */
function turnAt(seed: number, seconds: number, least: number, most: number): number {
  const first = least + unit(seed, 0) * (most - least)
  if (seconds < first) return 0
  const span = least + most
  const into = seconds - first
  const pair = Math.floor(into / span)
  const split = least + unit(seed, pair + 1) * (most - least)
  return 1 + 2 * pair + (into - pair * span >= split ? 1 : 0)
}

function turnStart(seed: number, turn: number, least: number, most: number): number {
  if (turn === 0) return 0
  const first = least + unit(seed, 0) * (most - least)
  const pair = Math.floor((turn - 1) / 2)
  const start = first + pair * (least + most)
  return turn % 2 === 1 ? start : start + least + unit(seed, pair + 1) * (most - least)
}

/**
 * What goes on once a turn's one-shot is done, until the turn ends: a clip
 * that keeps doing something, one of the doing's own loops if it has one.
 * Never the clip the next turn starts with, so that the turn's end is seen.
 */
function loopAfter(pose: PlacePose, choices: readonly ClipName[], next: ClipName): ClipName {
  for (const clip of choices) if (CLIPS[clip].duration === null && clip !== next) return clip
  for (const clip of BUSY_LOOPS[pose]) if (clip !== next) return clip
  return STILL[pose] !== next ? STILL[pose] : BUSY_LOOPS[pose][0]
}

/**
 * The clip a worker plays: by what it does, how its place has it and what
 * is there to work at, and the time, so that nobody at work holds one pose.
 * `seed` is the worker's own number (`seedOf` its id) and `seconds` how long
 * it has been at its place (since it came there, or was called, or stopped
 * being called, or its turn ended). One just called greets for as long as the
 * greeting takes, then thinks. One whose turn is over stretches once, then
 * sits still. One at rest holds the pose's still clip. Any other takes the clips
 * its act offers there by turns, from one its seed picks, each turn held
 * 3–8 s; a one-shot plays once, and a loop (`loopAfter`) fills the rest
 * of its turn.
 */
export function clipFor(act: Act, pose: PlacePose, seed: number, seconds: number, prop?: PlaceProp): ClipName {
  const t = Math.max(0, seconds)
  if (act === 'called') {
    const greeting = CLIP_CHOICES.called[pose][0]
    const lasts = CLIPS[greeting].duration ?? 0
    return t < lasts ? greeting : clipFor('think', pose, seed, t - lasts, prop)
  }
  if (act === 'done') {
    const stretch = CLIP_CHOICES.done[pose][0]
    return t < (CLIPS[stretch].duration ?? 0) ? stretch : STILL[pose]
  }
  const choices = choicesFor(act, pose, prop)
  if (act === 'rest') return choices[0]
  const { least, most } = HOLD
  const first = Math.floor(unit(seed, -1) * choices.length)
  const turn = turnAt(seed, t, least, most)
  const clip = choices[(first + turn) % choices.length]
  const { duration } = CLIPS[clip]
  if (duration === null || t - turnStart(seed, turn, least, most) < duration) return clip
  return loopAfter(pose, choices, choices[(first + turn + 1) % choices.length])
}
