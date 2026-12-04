/**
 * The stage: who is where in a building and what they are doing, folded from
 * the events of a run. Pure: no drawing, no clock; the scene reads the result.
 *
 * The building is lived in (§6.4): Claude itself (the main worker) at its desk
 * on the owner's floor, a resident for every skill of the map resting on its
 * floor, and the subagents that come and go by the lift. The latest skill the
 * main conversation started is done by its resident (`acting`); a skill with
 * no resident, and work with no skill, by the main worker. A hand-over between
 * them is a mail, not a walk. Whoever needs the owner (a permission, a
 * question, the end of a turn) stands in the queue at the owner's desk; in a
 * building with no queue (the Claude building, §5.2) it waits at its own
 * place, and its card goes by mail to the map's `inbox`, else to its floor's
 * lift. A building with an inbox sends its work out by mail when a harness's
 * skill starts (`mailSent`), and takes it back by mail (`mailReturned`).
 *
 * A company's office has no desk (§5.3): no Claude is in it, and its work comes
 * by mail. A skill's mail comes from the lift of its resident's floor; when the
 * mail returns, the resident that acted goes home and its mail leaves by the lift.
 *
 * In an office built from a layout table (a map with `helpers`), a subagent of a helper type the office has
 * is drawn as that helper's resident: it gets up and works at its work place while the subagent works, and
 * rests once it leaves. A helper already at work (leading a skill, or helping) brings an assistant in its
 * outfit at its aides' places instead. A subagent whose work was mailed to another office is not shown.
 */
import { floorLabel, type FloorName } from '../app/room'
import type { OutfitName } from '../character/outfits'
import type { TestState } from '../scene/building/measures'
import { sayHand, sayWaiting } from './bubbleText'
import { MAIN_WORKER, type BuildingEvent, type HumanTurnKind, type WorkerId } from './events'
import { deskFloor, isUnder, residentFor, skillKey, type BuildingMap, type Move, type PlaceRef, type Resident, type SkillRule } from './map'

export type Light = 'off' | 'on' | 'waiting'
/** What a worker is doing: resting, just called by mail, at a hand of a kind, thinking, or waiting for the owner. */
export type Doing = 'rest' | 'called' | 'read' | 'write' | 'command' | 'search' | 'web' | 'other' | 'think' | 'wait'
/** 'aide': in a harness's office, one in a resident's outfit doing its skill for another project (§5.4). */
export type Role = 'main' | 'resident' | 'subagent' | 'aide'
export interface StageWorker {
  /** 'main'; a resident's is `skill:<key>`; a subagent's is its agent id (in a harness's office, see `harnessStage`). */
  id: WorkerId
  role: Role
  /** 'Claude' for the main worker, the resident's name tag, the subagent's task. */
  label: string
  outfit: OutfitName
  at: PlaceRef | null // null: there is no free place for it; it is counted in `crowd`
  doing: Doing
  bubble: string // what it does, uncut; '' for nothing
  /** In a harness's office, the project (a building id) and its name that it works for now; none in a building's own stage. */
  project?: { id: string; name: string }
}
export interface WaitingCard {
  id: string
  kind: HumanTurnKind
  /** Who asked: the worker that stands in the queue for it. */
  worker: WorkerId
  /** In a harness's office, the project (a building id) whose card it is: its answer goes to that building. */
  project?: string
}
/** A wait for the owner's turn: a card of a live run, or one of a recording (no id). */
export interface Ask {
  id: string | null
  kind: HumanTurnKind
  worker: WorkerId
}
/** A mail between two places: a hand-over, a report, the owner's words reaching the one at work. */
export interface Mail {
  id: number
  from: PlaceRef
  to: PlaceRef
}
/** Where a subagent sits, and the places its arrival rule offered, in order: one without a seat waits for one of them. */
export interface Seat {
  worker: WorkerId
  seat: PlaceRef | null
  pool: PlaceRef[]
}
export interface Stage {
  running: boolean
  /** The main worker, then the residents in the map's order, then the subagents by arrival. */
  workers: StageWorker[]
  /** Who stands in for the main conversation: a resident's id, else 'main'. */
  acting: WorkerId
  crowd: { at: PlaceRef; more: number }[] // workers without a place, by the place they wait at
  /**
   * Who waits for the owner, in asking order: in a building with a queue, standing at its places (the first
   * at `map.queue[0]`, and so on); in one without, each at its own place.
   */
  queue: WorkerId[]
  /** The cards of a live run that wait for an answer, oldest first; `waiting` is that of the latest wait. */
  cards: WaitingCard[]
  waiting: HumanTurnKind | null
  /** The latest MAILS_KEPT mails, ids rising by one from 1 over the stage's life. */
  mails: Mail[]
  /** One line for the strip over the building; '' while nothing runs and nobody waits. */
  now: string
  testLights: Record<string, TestState> // by place name
  shelves: { specs: number; plans: number }
  wrote: string[] // every path written since the stage began
  /** The mail the main conversation's work is out with, at a harness's company (a building with an `inbox` only); null while it is in. */
  out: { harness: string; skill: string } | null
  // The stage's own bookkeeping, not drawn:
  /** Every wait open, in asking order: the cards with their ids, and a recording's without. */
  asks: Ask[]
  /**
   * Where a `moves` rule sent each worker for the hand it is at, by its id: the acting resident (its skill's
   * rule), a helper at work for a subagent (its own), Claude acting at its seat (the map's `seatMoves`). One
   * not here is at its work place.
   */
  moved: Readonly<Record<WorkerId, PlaceRef>>
  seats: Seat[]
  /** The floor each subagent that left this work was on, the latest DEPARTED_KEPT: its report comes from that floor's lift. */
  departed: { worker: WorkerId; floor: FloorName }[]
  /** The subagents drawn as a helper's resident (its id), in arrival order: they have no worker of their own. */
  helping: { worker: WorkerId; resident: WorkerId }[]
  /** The subagents whose work is with another office by mail (`helperSent`): nothing of theirs is shown here. */
  helpersOut: WorkerId[]
  /**
   * Those whose work came back from there (`helperReturned`, or the work's end), the latest DEPARTED_KEPT: that mail back
   * was their report, so a `workerReported` of theirs brings none, even one that comes after the work ended.
   */
  helpersBack: WorkerId[]
}

export const MAILS_KEPT = 8
const DEPARTED_KEPT = 32
/** The place a mail names for the lift of its floor: no floor has a place of that name. */
export const LIFT_PLACE = 'lift'
export const MAIN_LABEL = 'Claude'
const THINKING = '생각하는 중'
/** What a staff member says while its work is out with a harness's company: `superpowers에 맡김`. */
export const sayOut = (harness: string): string => `${harness}에 맡김`
/** What the one that acts says while the subagents it called in work. */
export const HANDING_OUT = '일 맡기는 중'

const SUBAGENT_OUTFITS: readonly OutfitName[] = ['yellow', 'blue', 'cream']

const same = (a: PlaceRef, b: PlaceRef): boolean => a.floor === b.floor && a.place === b.place
const keyOf = (ref: PlaceRef): string => `${ref.floor}/${ref.place}`

/** A resident's id: `skill:<key>`. */
export const residentId = (skill: string): WorkerId => `skill:${skill}`

export function darkLights(map: BuildingMap): Record<string, TestState> {
  return Object.fromEntries(Object.keys(map.testLights).map((place) => [place, 'off' as const]))
}

export function initialStage(map: BuildingMap, shelves: { specs: number; plans: number } = { specs: 0, plans: 0 }): Stage {
  // Where Claude has no seat, it is not on the stage: whatever it does is the Claude building's to show
  const main: StageWorker[] = map.desk === null ? [] : [{ id: MAIN_WORKER, role: 'main', label: MAIN_LABEL, outfit: 'white', at: map.desk, doing: 'rest', bubble: '' }]
  const residents = map.residents.map(
    (resident): StageWorker => ({ id: residentId(resident.skill), role: 'resident', label: resident.label, outfit: resident.outfit, at: resident.rest, doing: 'rest', bubble: '' }),
  )
  return {
    running: false,
    workers: [...main, ...residents],
    acting: MAIN_WORKER,
    crowd: [],
    queue: [],
    cards: [],
    waiting: null,
    mails: [],
    now: '',
    testLights: darkLights(map),
    shelves: { ...shelves },
    wrote: [],
    out: null,
    asks: [],
    moved: {},
    seats: [],
    departed: [],
    helping: [],
    helpersOut: [],
    helpersBack: [],
  }
}

// --- Looking things up ---------------------------------------------------------

const find = (stage: Stage, id: WorkerId): StageWorker | undefined => stage.workers.find((worker) => worker.id === id)

/** The resident of a worker id, by exact id; none for the main worker and the subagents. */
function residentOf(map: BuildingMap, id: WorkerId): Resident | undefined {
  return map.residents.find((resident) => residentId(resident.skill) === id)
}

/** The map's rule for a skill; none for a skill it does not have, whatever its name. */
function skillRule(map: BuildingMap, key: string): SkillRule | undefined {
  return Object.hasOwn(map.skills, key) ? map.skills[key] : undefined
}

/** Whether a worker is a subagent on the stage (residents and the main worker are found by role, never by a subagent's id). */
function isSubagent(stage: Stage, id: WorkerId): boolean {
  return find(stage, id)?.role === 'subagent'
}

/** The resident a subagent is drawn as, while it is a helper of the office at work; none for any other. */
function helpedBy(stage: Stage, worker: WorkerId): WorkerId | undefined {
  return stage.helping.find((one) => one.worker === worker)?.resident
}

/** Whether a resident is drawn for a subagent, as the helper it is. */
const isHelping = (stage: Stage, id: WorkerId): boolean => stage.helping.some((one) => one.resident === id)

/**
 * The worker an event of this worker is drawn on: the acting one for the main conversation, the resident a
 * helper is drawn as, a subagent itself; none for one never seen arriving.
 */
function drawnOn(stage: Stage, worker: WorkerId): WorkerId | null {
  if (worker === MAIN_WORKER) return stage.acting
  return helpedBy(stage, worker) ?? (isSubagent(stage, worker) ? worker : null)
}

/**
 * The resident a subagent's type names in an office built from a layout table: its prefix is the office's
 * harness, and the rest (`executor`) one of its helpers. None for any other type, and on any other map.
 */
function helperResident(map: BuildingMap, agentType: string | undefined): Resident | undefined {
  if (agentType === undefined || map.helpers === undefined) return undefined
  const colon = agentType.indexOf(':')
  if (colon < 0 || agentType.slice(0, colon) !== map.harness) return undefined
  const type = agentType.slice(colon + 1).toLowerCase()
  if (!Object.hasOwn(map.helpers, type)) return undefined
  const key = map.helpers[type]
  return map.residents.find((resident) => resident.skill === key)
}

/** The floor a worker belongs to when not in the queue: its work's floor for a resident, the desk's for the main worker. */
function homeFloor(stage: Stage, id: WorkerId, map: BuildingMap): FloorName {
  const resident = residentOf(map, id)
  if (resident) return resident.work.floor
  const seat = stage.seats.find((one) => one.worker === id)
  return seat?.seat?.floor ?? seat?.pool[0]?.floor ?? deskFloor(map)
}

/** The floor a worker is on, or is counted on while it has no place; null for one not on the stage. */
export function workerFloor(stage: Stage, id: WorkerId, map: BuildingMap): FloorName | null {
  const worker = find(stage, id)
  if (!worker) return null
  if (worker.at) return worker.at.floor
  if (stage.queue.includes(id) && map.queue.length > 0) return map.queue[map.queue.length - 1].floor
  return homeFloor(stage, id, map)
}

// --- Changing workers ----------------------------------------------------------

/** Where a `moves` rule has sent a worker; null: nowhere, it is at its work place. */
function movedTo(stage: Stage, id: WorkerId): PlaceRef | null {
  return Object.hasOwn(stage.moved, id) ? stage.moved[id] : null
}

/** The stage with a worker sent by a `moves` rule to `to`, or back to its work place (null): the very stage when that changes nothing. */
function moveTo(stage: Stage, id: WorkerId, to: PlaceRef | null): Stage {
  const was = movedTo(stage, id)
  if (to === null ? was === null : was !== null && same(was, to)) return stage
  const moved = { ...stage.moved }
  if (to === null) delete moved[id]
  else moved[id] = to
  return { ...stage, moved }
}

/** The moves of a worker at a hand: a resident's are its skill's; Claude's, those of its seat. */
function movesOf(map: BuildingMap, id: WorkerId): readonly Move[] {
  const resident = residentOf(map, id)
  if (resident) return skillRule(map, resident.skill)?.moves ?? []
  if (id === MAIN_WORKER && map.desk !== null) return map.seatMoves?.[map.desk.place] ?? []
  return []
}

function change(stage: Stage, id: WorkerId, patch: Partial<StageWorker>): Stage {
  if (!find(stage, id)) return stage
  return { ...stage, workers: stage.workers.map((worker) => (worker.id === id ? { ...worker, ...patch } : worker)) }
}

/** What a worker does once nothing keeps it waiting or at work: one who acts, a subagent, or a helper at work, thinks; any other rests. */
function doingAfter(stage: Stage, id: WorkerId): Doing {
  return stage.acting === id || isSubagent(stage, id) || isHelping(stage, id) ? 'think' : 'rest'
}

/**
 * Lets out of the queue each worker that has nothing left to wait for (no
 * ask of its own): those behind move up, and each goes back to what it did,
 * its bubble cleared.
 */
function release(stage: Stage, map: BuildingMap): Stage {
  const leaving = stage.queue.filter((id) => !stage.asks.some((ask) => ask.worker === id))
  let next: Stage = leaving.length === 0 ? stage : { ...stage, queue: stage.queue.filter((id) => !leaving.includes(id)) }
  for (const id of leaving) next = change(next, id, { doing: doingAfter(next, id), bubble: '' })
  // One that still waits says what for: its latest wait left; one left with only turn ends it rests at goes back to resting
  for (const id of next.queue) {
    const own = next.asks.filter((ask) => ask.worker === id)
    const bubble = sayWaiting(own[own.length - 1].kind)
    const doing = own.every((ask) => restsAt(ask.kind, map)) ? 'rest' : 'wait'
    const worker = find(next, id)
    if (worker && (worker.bubble !== bubble || worker.doing !== doing)) next = change(next, id, { doing, bubble })
  }
  return next
}

/** Ends every turn end that waits (part 1's P7), as an answer to it would. */
function endTurnEnds(stage: Stage, map: BuildingMap): Stage {
  if (!stage.asks.some((ask) => ask.kind === 'turnEnd')) return stage
  return release({ ...stage, asks: stage.asks.filter((ask) => ask.kind !== 'turnEnd') }, map)
}

/** Whether an event is the main conversation at work again: after a turn end, it ends it. */
function worksAgain(event: BuildingEvent): boolean {
  switch (event.type) {
    case 'ownerSaid':
    case 'workerReported':
    case 'workEnded':
      return true
    case 'hand':
      return event.worker === MAIN_WORKER && event.outcome === 'started'
    case 'skillStarted':
      return event.worker === MAIN_WORKER
    default:
      return false
  }
}

// --- Places --------------------------------------------------------------------

/**
 * Stands every worker where the stage has it, from scratch, so that no two
 * ever share a place. In this order, each taking only a place nobody before
 * it took: those in the queue at its places, the main worker where a `moves`
 * rule sent it, else at its desk, the subagents at their seats (one in the
 * queue keeps its seat for its return), the acting resident where a `moves`
 * rule sent it, else at its work, else at its rest, a helper at work the
 * same, the other residents at their rests; last the subagents
 * without a seat at the first free place their rule offered. Whoever finds
 * no place is counted. In a building with no queue, those who wait are
 * placed as if they did not: each waits where it is.
 */
function place(stage: Stage, map: BuildingMap): Stage {
  const taken = new Set<string>()
  const at = new Map<WorkerId, PlaceRef | null>()
  const claim = (ref: PlaceRef | null | undefined): boolean => {
    if (!ref || !map.floors.includes(ref.floor) || taken.has(keyOf(ref))) return false
    taken.add(keyOf(ref))
    return true
  }
  const queue = map.queue.length > 0 ? stage.queue : []
  const queued = new Set(queue)

  queue.forEach((id, i) => at.set(id, i < map.queue.length && claim(map.queue[i]) ? map.queue[i] : null))
  if (!queued.has(MAIN_WORKER) && map.desk !== null) at.set(MAIN_WORKER, [movedTo(stage, MAIN_WORKER), map.desk].find((wish) => claim(wish)) ?? null)

  let seats = stage.seats.map((one) => (claim(one.seat) ? one : { ...one, seat: null }))
  for (const one of seats) if (!queued.has(one.worker)) at.set(one.worker, one.seat)

  for (const resident of map.residents) {
    const id = residentId(resident.skill)
    if (queued.has(id)) continue
    const wishes = stage.acting === id || isHelping(stage, id) ? [movedTo(stage, id), resident.work, resident.rest] : [resident.rest]
    at.set(id, wishes.find((wish) => claim(wish)) ?? null)
  }

  seats = seats.map((one) => {
    if (one.seat !== null || queued.has(one.worker)) return one
    const seat = one.pool.find((candidate) => claim(candidate)) ?? null
    at.set(one.worker, seat)
    return seat ? { ...one, seat } : one
  })

  let moved = false
  const workers = stage.workers.map((worker) => {
    const where = at.get(worker.id) ?? null
    if (where === null ? worker.at === null : worker.at !== null && same(worker.at, where)) return worker
    moved = true
    return { ...worker, at: where }
  })
  const reseated = seats.some((one, i) => one !== stage.seats[i])
  return moved || reseated ? { ...stage, workers: moved ? workers : stage.workers, seats: reseated ? seats : stage.seats } : stage
}

/**
 * Those without a place, counted where they wait: at the last queue place, at the first place their rule
 * offered, at their rest, at Claude's desk; one with none of these (a subagent with no place to go, where
 * Claude has no seat) at the lift of its floor.
 */
export function crowdOf(stage: Stage, map: BuildingMap): Stage['crowd'] {
  const crowd: Stage['crowd'] = []
  for (const worker of stage.workers) {
    if (worker.at) continue
    const key = stage.queue.includes(worker.id) && map.queue.length > 0
      ? map.queue[map.queue.length - 1]
      : (stage.seats.find((one) => one.worker === worker.id)?.pool[0] ?? residentOf(map, worker.id)?.rest ?? map.desk ?? { floor: homeFloor(stage, worker.id, map), place: LIFT_PLACE })
    const entry = crowd.find((item) => same(item.at, key))
    if (entry) entry.more += 1
    else crowd.push({ at: key, more: 1 })
  }
  return crowd
}

/** A booth's test light goes dark as the one who stood in the booth leaves it (the lights are the dev floor's, as `mapProblems` checks). */
function darkenLeft(before: Stage, after: Stage): Stage {
  const standing = (stage: Stage, placeName: string): WorkerId | null =>
    stage.workers.find((worker) => worker.at?.floor === 'dev' && worker.at.place === placeName)?.id ?? null
  let testLights = after.testLights
  for (const name of Object.keys(after.testLights)) {
    if (after.testLights[name] !== 'off' && standing(before, name) !== standing(after, name)) testLights = { ...testLights, [name]: 'off' }
  }
  return testLights === after.testLights ? after : { ...after, testLights }
}

// --- What the strip says ---------------------------------------------------------

/** The strip: who waits first while anyone does (at the desk, or where it waits with no queue), else who acts, where and doing what; '' while nothing runs. */
export function nowOf(stage: Stage, map: BuildingMap): string {
  const head = stage.queue.length > 0 ? find(stage, stage.queue[0]) : undefined
  const headFloor = head ? (map.queue[0]?.floor ?? workerFloor(stage, head.id, map)) : null
  if (head && headFloor) return `${floorLabel(map.floors, headFloor, map.floorNames)} · ${head.label} · ${head.bubble}`
  if (!stage.running) return ''
  const acting = find(stage, stage.acting)
  const floor = workerFloor(stage, stage.acting, map)
  if (!acting || !floor) return ''
  return `${floorLabel(map.floors, floor, map.floorNames)} · ${acting.label} · ${acting.bubble !== '' ? acting.bubble : THINKING}`
}

// --- Mail ----------------------------------------------------------------------

/** A mail to come: from a place known now, to a place or to wherever a worker stands once the event is done. */
interface MailTo {
  from: PlaceRef | null
  to: PlaceRef | { worker: WorkerId }
}

function post(stage: Stage, mail: MailTo | null): Stage {
  if (!mail || !mail.from) return stage
  const to = 'worker' in mail.to ? (find(stage, mail.to.worker)?.at ?? null) : mail.to
  if (!to || same(mail.from, to)) return stage
  const id = stage.mails.length > 0 ? stage.mails[stage.mails.length - 1].id + 1 : 1
  return { ...stage, mails: [...stage.mails, { id, from: mail.from, to }].slice(-MAILS_KEPT) }
}

/** Where the acting worker is, for a mail from it: the main worker's desk when it acts, unless it waits in the queue; none where it has no seat. */
function actingPlace(stage: Stage, map: BuildingMap): PlaceRef | null {
  const at = find(stage, stage.acting)?.at ?? null
  return stage.acting === MAIN_WORKER ? (at ?? map.desk) : at
}

// --- The events ------------------------------------------------------------------

interface Stepped {
  stage: Stage
  mail: MailTo | null
}
const only = (stage: Stage): Stepped => ({ stage, mail: null })

/** Sets what a worker does and says, unless it waits at the desk: one in the queue waits, whatever it did before. */
function busy(stage: Stage, id: WorkerId | null, doing: Doing, bubble: string): Stage {
  if (id === null || stage.queue.includes(id)) return stage
  const worker = find(stage, id)
  if (!worker || (worker.doing === doing && worker.bubble === bubble)) return stage
  return change(stage, id, { doing, bubble })
}

/**
 * What one called to do a skill says: in an office built from a layout table (a map with `helpers`), where one
 * resident leads a room of many skills, which skill it starts (`ralph 시작`); elsewhere, its own name.
 */
function sayCalled(map: BuildingMap, resident: Resident, skill: string): string {
  return map.helpers === undefined ? `${resident.label} 시작` : `${skillKey(skill)} 시작`
}

function skillStarted(stage: Stage, event: Extract<BuildingEvent, { type: 'skillStarted' }>, map: BuildingMap): Stepped {
  // Its resident, through the map's aliases, else the one the map's fallback names
  const resident = residentFor(map, event.skill)
  const key = skillKey(event.skill)
  if (event.worker !== MAIN_WORKER) {
    // A subagent's skill moves nobody: it only says which it is, on itself or on the helper it is drawn as
    const on = drawnOn(stage, event.worker)
    if (on === null) return only(stage)
    const bubble = map.helpers === undefined ? (resident?.label ?? key) : `${key} 시작`
    return only(busy(stage, on, find(stage, on)?.doing ?? 'think', bubble))
  }
  const id = resident ? residentId(resident.skill) : MAIN_WORKER
  if (resident && stage.acting === id) {
    // The one at work starts another of its skills: where it leads many, it says which; nobody moves, and no mail comes
    return only(map.helpers === undefined ? stage : busy(stage, id, 'called', sayCalled(map, resident, event.skill)))
  }

  const before = stage.acting
  // Where Claude has no seat (a company's office), the work comes in by mail: from the lift of the resident's floor
  const from = resident && map.desk === null ? { floor: resident.work.floor, place: LIFT_PLACE } : actingPlace(stage, map)
  const mail: MailTo | null = resident ? { from, to: resident.work } : before !== MAIN_WORKER && map.desk !== null ? { from, to: map.desk } : null
  // Whoever a rule had sent somewhere for the work before comes back to its work place
  let next: Stage = moveTo(moveTo({ ...stage, acting: id }, before, null), id, null)
  // The one that acted goes to rest (a helper still at work for a subagent thinks on); one waiting at the desk stays there until its turn is over
  if (before !== id) next = busy(next, before, doingAfter(next, before), '')
  next = resident ? busy(next, id, 'called', sayCalled(map, resident, event.skill)) : busy(next, MAIN_WORKER, 'think', key)
  return { stage: next, mail }
}

function hand(stage: Stage, event: Extract<BuildingEvent, { type: 'hand' }>, map: BuildingMap): Stage {
  const { kind, target, outcome, detail } = event
  // While the main conversation's work is out by mail, its hands are the company's to show, not the staff member's
  const id = stage.out !== null && event.worker === MAIN_WORKER ? null : drawnOn(stage, event.worker)
  let next = stage
  if (id !== null && !next.queue.includes(id)) {
    next = busy(next, id, outcome === 'started' ? kind : 'think', sayHand(kind, target, outcome, map, detail))
    // The one acting (a resident, or Claude at its seat) and a helper at work go where their rule sends them for a hand, until
    // a hand that sends them nowhere starts: to the shelf to read or to look things up on the web, to the board to write a plan,
    // back to the desk for the rest (a search of the code, too, is done at the computer)
    if (outcome === 'started' && (next.acting === id || isHelping(next, id))) {
      const move = movesOf(map, id).find(({ signal }) => (signal.on === 'reading' ? kind === 'read' || kind === 'web' : kind === 'write' && isUnder(target, signal.under)))
      next = moveTo(next, id, move?.to ?? null)
    }
  }
  // What it wrote counts once the write has gone through, whoever wrote it
  if (kind === 'write' && outcome === 'ok' && !next.wrote.includes(target)) {
    const shelves = { ...next.shelves }
    if (isUnder(target, map.shelves.specs)) shelves.specs += 1
    else if (isUnder(target, map.shelves.plans)) shelves.plans += 1
    next = { ...next, wrote: [...next.wrote, target], shelves }
  }
  return next
}

/** A test that ended lights the booth of the one who ran it, once it stands where it does after the event. */
function lightTest(stage: Stage, event: Extract<BuildingEvent, { type: 'hand' }>, map: BuildingMap): Stage {
  if (event.kind !== 'command' || event.outcome === 'started' || event.detail === undefined || !map.testCommand.test(event.detail)) return stage
  const id = drawnOn(stage, event.worker)
  const placeName = id === null ? undefined : find(stage, id)?.at?.place
  if (placeName === undefined || !Object.hasOwn(stage.testLights, placeName)) return stage
  const state: TestState = event.outcome === 'failed' ? 'red' : 'green'
  return stage.testLights[placeName] === state ? stage : { ...stage, testLights: { ...stage.testLights, [placeName]: state } }
}

/**
 * The mail of a wait, in a building with no queue: the card goes from where the asker waits to the map's
 * inbox, else to the lift of the asker's floor. One asked while the work is out comes from outside the
 * building, to the inbox's floor by the lift. None in a building with a queue: the asker walks there.
 */
function waitMail(stage: Stage, event: Extract<BuildingEvent, { type: 'humanTurn' }>, map: BuildingMap): MailTo | null {
  const asker = drawnOn(stage, event.worker)
  if (map.queue.length > 0 || asker === null || find(stage, asker) === undefined || restsAt(event.kind, map)) return null
  const where = find(stage, asker)?.at ?? null
  const floor = where?.floor ?? workerFloor(stage, asker, map) ?? deskFloor(map)
  const to = map.inbox ?? { floor, place: LIFT_PLACE }
  const from = stage.out !== null && map.inbox ? { floor: map.inbox.floor, place: LIFT_PLACE } : where
  return { from, to }
}

/**
 * Whether a turn is one the asker rests at: a turn end where Claude comes and goes (the Claude building's
 * staff, §5.2). Its conversation waits for the owner's next words seated, still, at its own desk; nothing
 * goes to the owner's desk for it, which has only what the owner is to answer (P6).
 */
function restsAt(kind: HumanTurnKind, map: BuildingMap): boolean {
  return kind === 'turnEnd' && map.comesAndGoes === true
}

function humanTurn(stage: Stage, event: Extract<BuildingEvent, { type: 'humanTurn' }>, map: BuildingMap): Stage {
  // The main conversation's turn is asked by whoever acts for it now; it stays that one's however the acting changes.
  // Where Claude has no seat (an office) and no resident acts, nobody on the stage asks: no ghost of Claude waits
  const asker = drawnOn(stage, event.worker)
  if (asker === null || find(stage, asker) === undefined) return stage
  const asks = [...stage.asks, { id: event.cardId ?? null, kind: event.kind, worker: asker }]
  let next: Stage = { ...stage, asks }
  // One already in the queue keeps its place; it comes back to its work place, not where a hand had sent it
  const doing = restsAt(event.kind, map) ? 'rest' : 'wait'
  if (!next.queue.includes(asker)) next = change({ ...next, queue: [...next.queue, asker] }, asker, { doing, bubble: sayWaiting(event.kind) })
  // One resting at a turn end that is asked something to answer waits for that now (R2a)
  else if (doing === 'wait' && find(next, asker)?.doing === 'rest') next = change(next, asker, { doing, bubble: sayWaiting(event.kind) })
  next = moveTo(next, asker, null)
  return next
}

function humanAnswered(stage: Stage, event: Extract<BuildingEvent, { type: 'humanAnswered' }>, map: BuildingMap): Stage {
  // An answer with no card id answers every wait, as a recording's does
  const asks = event.cardId === undefined ? [] : stage.asks.filter((ask) => ask.id !== event.cardId)
  if (asks.length === stage.asks.length) return stage
  return release({ ...stage, asks }, map)
}

/** A subagent comes in: drawn as the helper it is, as an assistant of a helper already at work, or as a subagent of its own. */
function arrive(stage: Stage, event: Extract<BuildingEvent, { type: 'workerArrived' }>, map: BuildingMap): Stepped {
  const { worker: id, task } = event
  if (id === MAIN_WORKER || find(stage, id) || helpedBy(stage, id) !== undefined) return only(stage)
  const helper = helperResident(map, event.agentType)
  if (helper) {
    const helperId = residentId(helper.skill)
    if (stage.acting !== helperId && !isHelping(stage, helperId)) {
      // The helper itself gets up and works at its work place; where Claude has no seat, the work comes by mail from its floor's lift
      const next = busy({ ...stage, helping: [...stage.helping, { worker: id, resident: helperId }] }, helperId, 'called', task)
      return { stage: next, mail: map.desk === null ? { from: { floor: helper.work.floor, place: LIFT_PLACE }, to: helper.work } : null }
    }
    // A helper already at work: the call stands as an assistant in its outfit, at its aides' places
    const places = helper.aides ?? map.aides?.[helper.work.floor] ?? []
    return only(seated(stage, { id, role: 'subagent', label: helper.label, outfit: helper.outfit, at: null, doing: 'think', bubble: '' }, places))
  }
  // Where the acting skill's rule seats it, else at the places of the helper that called it, else at the spare places of the acting worker's floor
  const resident = residentOf(map, stage.acting)
  const rule = resident ? skillRule(map, resident.skill)?.subagents?.find((sub) => sub.like === null || sub.like.test(task)) : undefined
  const callerId = helpedBy(stage, event.parent)
  const caller = callerId === undefined ? undefined : residentOf(map, callerId)
  const floor = resident ? resident.work.floor : deskFloor(map)
  // One called by Claude itself sits beside its desk where the map has places for that, else at the floor's spare places
  const beside = !resident && map.desk !== null && map.besides && Object.hasOwn(map.besides, map.desk.place) ? map.besides[map.desk.place] : undefined
  const pool = rule ? rule.places : (caller?.aides ?? beside ?? map.spare[floor] ?? [])
  const subagents = stage.workers.filter((worker) => worker.role === 'subagent')
  const worn = new Set(subagents.map((worker) => worker.outfit))
  const outfit = SUBAGENT_OUTFITS.find((name) => !worn.has(name)) ?? SUBAGENT_OUTFITS[subagents.length % SUBAGENT_OUTFITS.length]
  return only(seated(stage, { id, role: 'subagent', label: task, outfit, at: null, doing: 'think', bubble: '' }, pool))
}

/** A subagent on the stage, with no seat yet, waiting for one of the places it is offered. */
function seated(stage: Stage, worker: StageWorker, pool: readonly PlaceRef[]): Stage {
  return { ...stage, workers: [...stage.workers, worker], seats: [...stage.seats, { worker: worker.id, seat: null, pool: [...pool] }] }
}

/**
 * A helper's subagent leaves: the helper goes home, its waits with it, and where Claude has no seat its work
 * leaves by mail from where it is to its floor's lift. A helper that leads a skill now works on at it.
 */
function helperLeft(stage: Stage, worker: WorkerId, helperId: WorkerId, map: BuildingMap): Stepped {
  const helper = residentOf(map, helperId)
  const where = find(stage, helperId)?.at ?? null
  let next: Stage = { ...stage, helping: stage.helping.filter((one) => one.worker !== worker) }
  if (helper) next = { ...next, departed: [...next.departed.filter((one) => one.worker !== worker), { worker, floor: helper.work.floor }].slice(-DEPARTED_KEPT) }
  if (next.acting !== helperId) {
    next = { ...next, queue: next.queue.filter((id) => id !== helperId), asks: next.asks.filter((ask) => ask.worker !== helperId) }
    next = moveTo(busy(next, helperId, 'rest', ''), helperId, null)
  }
  return { stage: next, mail: map.desk === null && where !== null ? { from: where, to: { floor: where.floor, place: LIFT_PLACE } } : null }
}

/** Takes subagents off the stage, with their places in the queue and their waits. */
function without(stage: Stage, gone: (id: WorkerId) => boolean, map: BuildingMap): Stage {
  if (!stage.workers.some((worker) => worker.role === 'subagent' && gone(worker.id))) return stage
  const leaves = (id: WorkerId) => isSubagent(stage, id) && gone(id)
  const left = stage.workers
    .filter((worker) => worker.role === 'subagent' && gone(worker.id))
    .map((worker) => ({ worker: worker.id, floor: workerFloor(stage, worker.id, map) ?? deskFloor(map) }))
  return {
    ...stage,
    departed: [...stage.departed.filter((one) => !left.some((gone) => gone.worker === one.worker)), ...left].slice(-DEPARTED_KEPT),
    workers: stage.workers.filter((worker) => !leaves(worker.id)),
    seats: stage.seats.filter((one) => !leaves(one.worker)),
    queue: stage.queue.filter((id) => !leaves(id)),
    asks: stage.asks.filter((ask) => !leaves(ask.worker)),
  }
}

function workEnded(stage: Stage, map: BuildingMap): Stepped {
  // The one that acted hands the work back: to Claude's desk, or where Claude has no seat, out by its floor's lift
  const from = actingPlace(stage, map)
  const to = map.desk ?? (from === null ? null : { floor: from.floor, place: LIFT_PLACE })
  const mail: MailTo | null = stage.acting !== MAIN_WORKER && to !== null ? { from, to } : null
  // The subagents go, the helpers' with their waits; the cards stay until each is answered (a card that is cancelled
  // is answered too), but nobody waits for them at the desk: everyone goes home. A recording's waits, with no card, no longer wait.
  const helpers = stage.helping.map((one) => one.resident).filter((id) => id !== stage.acting)
  const next = without(helpers.length === 0 ? stage : { ...stage, asks: stage.asks.filter((ask) => !helpers.includes(ask.worker)) }, () => true, map)
  const workers = next.workers.map((worker) => (worker.doing === 'rest' && worker.bubble === '' ? worker : { ...worker, doing: 'rest' as const, bubble: '' }))
  return {
    stage: {
      ...next,
      running: false,
      workers,
      acting: MAIN_WORKER,
      moved: {},
      queue: [],
      asks: next.asks.filter((ask) => ask.id !== null),
      testLights: darkLights(map),
      departed: [],
      out: null,
      helping: [],
      // Those still away are taken back with the work (its end mailed them back before it): their reports bring nothing
      helpersOut: [],
      helpersBack: [...stage.helpersBack, ...stage.helpersOut].slice(-DEPARTED_KEPT),
    },
    mail,
  }
}

/**
 * The work goes out by mail to a harness's company: the one that acts thinks it handed it over, and its mail
 * leaves by its floor's lift. In the company's office the skill's start has brought it already: nothing more.
 */
function mailSent(stage: Stage, event: Extract<BuildingEvent, { type: 'mailSent' }>, map: BuildingMap): Stepped {
  if (!map.inbox) return only(stage)
  const from = actingPlace(stage, map)
  const next = busy({ ...stage, out: { harness: event.harness, skill: event.skill } }, stage.acting, 'think', sayOut(event.harness))
  return { stage: next, mail: { from, to: { floor: from?.floor ?? deskFloor(map), place: LIFT_PLACE } } }
}

/**
 * The work comes back by mail, by the lift of the floor of the one that acts, who thinks on. In a company's
 * office, the work goes back: the resident that acted goes home, and its mail leaves by its floor's lift.
 */
function mailReturned(stage: Stage, map: BuildingMap): Stepped {
  if (map.desk === null) return sentBack(stage, map)
  if (!map.inbox || stage.out === null) return only(stage)
  const floor = actingPlace(stage, map)?.floor ?? deskFloor(map)
  const back: Stage = { ...stage, out: null }
  return { stage: back.running ? busy(back, back.acting, 'think', '') : back, mail: { from: { floor, place: LIFT_PLACE }, to: { worker: stage.acting } } }
}

/** A company's office sends its work back: the resident that acted rests, at home, and its mail goes to its floor's lift. */
function sentBack(stage: Stage, map: BuildingMap): Stepped {
  if (stage.acting === MAIN_WORKER) return only(stage)
  const from = actingPlace(stage, map)
  const back: Stage = moveTo({ ...stage, acting: MAIN_WORKER }, stage.acting, null)
  const next = busy(back, stage.acting, doingAfter(back, stage.acting), '')
  return { stage: next, mail: from === null ? null : { from, to: { floor: from.floor, place: LIFT_PLACE } } }
}

/**
 * A subagent's work goes by mail to another office: nothing of it is shown here from now. In a building with
 * an inbox (the Claude building), its mail leaves from the one that acts by its floor's lift.
 */
function helperSent(stage: Stage, worker: WorkerId, map: BuildingMap): Stepped {
  if (stage.helpersOut.includes(worker)) return only(stage)
  const next: Stage = { ...stage, helpersOut: [...stage.helpersOut, worker] }
  if (!map.inbox) return only(next)
  const from = actingPlace(stage, map)
  return { stage: next, mail: { from, to: { floor: from?.floor ?? deskFloor(map), place: LIFT_PLACE } } }
}

/** That work comes back: in a building with an inbox, by mail from the lift of the acting one's floor to it. */
function helperReturned(stage: Stage, worker: WorkerId, map: BuildingMap): Stepped {
  if (!stage.helpersOut.includes(worker)) return only(stage)
  const next: Stage = {
    ...stage,
    helpersOut: stage.helpersOut.filter((id) => id !== worker),
    helpersBack: [...stage.helpersBack.filter((id) => id !== worker), worker].slice(-DEPARTED_KEPT),
  }
  if (!map.inbox) return only(next)
  const floor = actingPlace(stage, map)?.floor ?? deskFloor(map)
  return { stage: next, mail: { from: { floor, place: LIFT_PLACE }, to: { worker: stage.acting } } }
}

function step(stage: Stage, event: BuildingEvent, map: BuildingMap): Stepped {
  switch (event.type) {
    case 'workStarted': {
      const next = stage.running ? stage : { ...stage, running: true }
      const main = find(next, MAIN_WORKER)
      const thinks = next.acting === MAIN_WORKER && main && main.doing !== 'think' && !next.queue.includes(MAIN_WORKER)
      return only(thinks ? change(next, MAIN_WORKER, { doing: 'think' }) : next)
    }
    case 'ownerSaid': {
      // The owner's words reach the one at work: a mail from the owner's desk to the resident that acts; in a building
      // with an inbox, from it to whoever acts, Claude itself too
      const from = map.inbox ?? map.queue[0] ?? null
      const mail: MailTo | null = stage.acting !== MAIN_WORKER || map.inbox ? { from, to: { worker: stage.acting } } : null
      return { stage: busy(stage, stage.acting, 'think', ''), mail }
    }
    case 'skillStarted':
      return skillStarted(stage, event, map)
    case 'hand':
      return only(hand(stage, event, map))
    case 'said': {
      // Words of the main conversation: a resident just called is at it now, and its greeting is over
      if (event.worker !== MAIN_WORKER || find(stage, stage.acting)?.doing !== 'called') return only(stage)
      return only(busy(stage, stage.acting, 'think', ''))
    }
    case 'humanTurn':
      return { stage: humanTurn(stage, event, map), mail: waitMail(stage, event, map) }
    case 'humanAnswered':
      return only(humanAnswered(stage, event, map))
    case 'workerArrived': {
      // While the work is out by mail, its subagents come out in that company's office, not here (spec §5.2); so do a
      // helper's whose work was mailed to another office, and those it calls
      if ((map.inbox && stage.out !== null) || stage.helpersOut.includes(event.worker) || stage.helpersOut.includes(event.parent)) return only(stage)
      // A subagent called in: the one that acts is handing out work now, no longer just greeting
      const arrived = arrive(stage, event, map)
      if (arrived.stage === stage || find(arrived.stage, arrived.stage.acting)?.doing !== 'called') return arrived
      return { ...arrived, stage: busy(arrived.stage, arrived.stage.acting, 'think', HANDING_OUT) }
    }
    case 'workerLeft': {
      const helperId = helpedBy(stage, event.worker)
      if (helperId !== undefined) return helperLeft(stage, event.worker, helperId, map)
      return only(without(stage, (id) => id === event.worker, map))
    }
    case 'workerReported': {
      // A helper's whose work went to another office came back as its work did, or comes back so: no mail of it here
      if (stage.helpersOut.includes(event.worker) || stage.helpersBack.includes(event.worker)) return only(stage)
      // The report comes by mail from where the subagent is, else from the lift of the floor it left from. One never
      // seen at all still reports, from the lift of the acting one's floor (the real record has a report after its
      // subagent left): the one exception to "a worker never seen changes nothing".
      const reporter = isSubagent(stage, event.worker) ? find(stage, event.worker)?.at : null
      // One that worked in the office while the mail was out reports there: no mail here
      if (map.inbox && stage.out !== null && !reporter && !stage.departed.some((one) => one.worker === event.worker)) return only(stage)
      const floor = stage.departed.find((one) => one.worker === event.worker)?.floor ?? workerFloor(stage, stage.acting, map) ?? deskFloor(map)
      return { stage, mail: { from: reporter ?? { floor, place: LIFT_PLACE }, to: { worker: stage.acting } } }
    }
    case 'workEnded':
      return workEnded(stage, map)
    // Mail between the Claude building and a company's office: a building with no inbox sends none (an office's own fold reads it)
    case 'mailSent':
      return mailSent(stage, event, map)
    case 'mailReturned':
      return mailReturned(stage, map)
    case 'helperSent':
      return helperSent(stage, event.worker, map)
    case 'helperReturned':
      return helperReturned(stage, event.worker, map)
  }
}

/** The derived parts (cards, the latest wait, the crowd, the strip), right after a change. */
function settle(stage: Stage, map: BuildingMap): Stage {
  const cards = stage.asks.flatMap((ask): WaitingCard[] => (ask.id === null ? [] : [{ id: ask.id, kind: ask.kind, worker: ask.worker }]))
  const latest = stage.asks[stage.asks.length - 1]
  return { ...stage, cards, waiting: latest?.kind ?? null, crowd: crowdOf(stage, map), now: nowOf(stage, map) }
}

/** The workers who wait for the owner's turn: those in the queue at the owner's desk, in asking order. */
export function whoWaits(stage: Stage): WorkerId[] {
  return [...stage.queue]
}

/** Which workers are active: doing anything but 'rest'. */
export function activeWorkers(stage: Stage): WorkerId[] {
  return stage.workers.filter((worker) => worker.doing !== 'rest').map((worker) => worker.id)
}

/** The stage after an event, unguarded: never changes the stage it is given; a mistake in it throws (the tests run it). */
export function stepStage(stage: Stage, event: BuildingEvent, map: BuildingMap): Stage {
  // A turn is over once the main conversation works again: what the event does is done after that
  const ready = worksAgain(event) ? place(endTurnEnds(stage, map), map) : stage
  const { stage: stepped, mail } = step(ready, event, map)
  if (stepped === stage && mail === null) return stage
  let next = darkenLeft(stage, place(stepped, map))
  if (event.type === 'hand') next = lightTest(next, event, map)
  return settle(post(next, mail), map)
}

/** The stage after an event, as the page folds it: `stepStage`, and the stage as it was should that ever throw. */
export function reduceStage(stage: Stage, event: BuildingEvent, map: BuildingMap): Stage {
  try {
    return stepStage(stage, event, map)
  } catch {
    return stage
  }
}
