// Which skill of a harness is done where in the building: a map from the
// skills a worker calls to places on the floors, and from what a worker does
// to where it goes. Read by the stage reducer; it holds data and no moves.
import type { FloorName } from '../app/room'
import type { OutfitName } from '../character/outfits'
import type { FloorPlan } from '../scene/building/plan'

export interface PlaceRef {
  floor: FloorName
  place: string
}
/** reading: a hand that reads a file or looks things up on the web; writing: one that writes under a folder. */
export type Signal = { on: 'reading' } | { on: 'writing'; under: string }
export interface SubagentRule {
  /** Matches the subagent's task; null: any task. */
  like: RegExp | null
  places: PlaceRef[]
}
/** Where a hand sends one at work, for as long as it is at that hand: to read (a file, or the web) at a shelf, to write a plan at a board. */
export interface Move {
  signal: Signal
  to: PlaceRef
}
export interface SkillRule {
  /** Where the skill is done; null: stay where one is. */
  home: PlaceRef | null
  moves?: Move[]
  subagents?: SubagentRule[]
}

/** The folders a plan or a spec is written in, from the project's root: one who writes there writes it at a board. */
export const PLAN_FOLDERS: readonly string[] = ['docs/superpowers/specs/', 'docs/superpowers/plans/', 'docs/specs/', 'docs/plans/', '.omc/plans/', '.omc/specs/']

/** The moves of one who works at a desk: to `shelf` to read or to look things up on the web, to `board` to write a plan or a spec. */
export function deskMoves(shelf: PlaceRef, board: PlaceRef): Move[] {
  return [{ signal: { on: 'reading' }, to: shelf }, ...PLAN_FOLDERS.map((under): Move => ({ signal: { on: 'writing', under }, to: board }))]
}
/** The one in the building whose skill it is: it rests on its floor and does the skill's work there. */
export interface Resident {
  /** The skill's key ('brainstorming'). */
  skill: string
  /** The name tag over its head, in Korean. */
  label: string
  outfit: OutfitName
  /** Where it rests; no two residents share one. */
  rest: PlaceRef
  /** Where its skill is done: the skill's home where it has one. May be where it rests. */
  work: PlaceRef
  /** Where its aides, and extra calls of it, stand; none: the `aides` of its floor. */
  aides?: readonly PlaceRef[]
}
/** A room of an office built from a layout table: its floor, its slot from the left, its name, and its places. */
export interface MapRoom {
  floor: FloorName
  slot: number
  label: string
  places: readonly string[]
}
export interface BuildingMap {
  harness: string
  /** Top down. */
  floors: FloorName[]
  skills: Record<string, SkillRule>
  /** A command's name → the key of the skill it starts (`/superpowers:brainstorm` starts brainstorming). */
  aliases: Record<string, string>
  /** One for each skill of the harness that the building has someone for. */
  residents: Resident[]
  /**
   * The main worker's own desk (the Claude building's first staff desk); null where Claude has no seat (a company's office,
   * §5.3): no Claude is seen there, its work comes by mail to a resident, and nobody stands in a queue.
   */
  desk: PlaceRef | null
  /** Where those who need the owner stand, in order: the first is the report place. Empty for a building with an `inbox`, or with no desk. */
  queue: PlaceRef[]
  /**
   * Where what waits for the owner comes by mail, in a building where nobody stands in a queue for it (the
   * Claude building's mailbox, §5.2): one who asks waits at its own place, and its card is mailed here.
   * A map with one sends its work out by mail (`mailSent`) and takes it back (`mailReturned`).
   */
  inbox?: PlaceRef
  /** The floor whose stacks are the memory of the conversations, a section each (P12); none: no floor shows them. */
  memory?: FloorName
  /**
   * Whether Claude is at its desk only while a conversation works there (the Claude building's staff, §5.2):
   * nobody rests at a desk no conversation has, and each Claude comes out of the lift and leaves by it.
   */
  comesAndGoes?: boolean
  /** Where a subagent of the one at a seat of Claude's (the desk, or one of the bodies' seats, by its place's name) sits, beside it. */
  besides?: Record<string, PlaceRef[]>
  /**
   * Where Claude goes from a seat of its own (by the seat's place's name, as `besides`) while at a hand, as a skill's
   * `moves` send its resident: the same signals, in the same order, for every seat. None: it stays at its seat.
   */
  seatMoves?: Record<string, Move[]>
  /** Where a subagent no rule places goes, by its caller's floor. */
  spare: Partial<Record<FloorName, PlaceRef[]>>
  /**
   * A harness's office, where several projects work at once (§5.4): where Claude sits for each project
   * at work after the first, which has the desk; and where an aide works, come for a second or third
   * project that uses a skill its resident does already, by the resident's floor. None: only one is seen.
   */
  bodies?: PlaceRef[]
  aides?: Partial<Record<FloorName, PlaceRef[]>>
  /** A floor's own plan, where it has one (an office built from a layout table); else the floor's plan in `FLOOR_PLANS`. */
  plans?: Partial<Record<FloorName, FloorPlan>>
  /** A floor's name in this building, where it gives one; else the floor's own. */
  floorNames?: Partial<Record<FloorName, string>>
  /** The rooms of an office built from a layout table. */
  rooms?: readonly MapRoom[]
  /** A helper's type (no harness prefix, lower case) → the key of the resident that is that helper. */
  helpers?: Readonly<Record<string, string>>
  /** The key of the resident that does a started skill no rule or alias has; none: nobody does it. */
  fallback?: string
  /** A command that runs tests. */
  testCommand: RegExp
  /** Place name → index of the `testLight` item on that floor's list, in list order. */
  testLights: Record<string, number>
  /** Path fragments whose documents fill the archive. */
  shelves: { specs: string; plans: string }
}

/** Whether a path is in a folder given from the project's root (`docs/specs/`), wherever the project is: `x/docs/specs/a.md` is, `xdocs/specs/a.md` is not. */
export function isUnder(path: string, folder: string): boolean {
  return path.startsWith(folder) || path.includes(`/${folder}`)
}

/** 'superpowers:Brainstorming' → 'brainstorming'. */
export function skillKey(name: string): string {
  return name.slice(name.lastIndexOf(':') + 1).toLowerCase()
}

/**
 * The resident that does a started skill, by its name (`oh-my-claudecode:ralph`, `brainstorm`): the one whose
 * skill it is, through the map's aliases for a command's name, else the one the map's `fallback` names; none
 * where neither is.
 */
export function residentFor(map: Pick<BuildingMap, 'aliases' | 'residents' | 'fallback'>, name: string): Resident | undefined {
  const key = skillKey(name)
  const own = Object.hasOwn(map.aliases, key) ? map.aliases[key] : key
  const byKey = (skill: string) => map.residents.find((resident) => resident.skill === skill)
  return byKey(own) ?? (map.fallback === undefined ? undefined : byKey(map.fallback))
}

const samePlace = (a: PlaceRef, b: PlaceRef): boolean => a.floor === b.floor && a.place === b.place

/** The floor of Claude's desk, where what has no other floor is; in a building where Claude has no seat, its top floor. */
export function deskFloor(map: Pick<BuildingMap, 'desk' | 'floors'>): FloorName {
  return map.desk?.floor ?? map.floors[0]
}

/** Claude's seats in a building: its desk, then the other Claudes' seats; none where it has no seat. */
export function claudeSeats(map: Pick<BuildingMap, 'desk' | 'bodies'>): PlaceRef[] {
  return map.desk === null ? [] : [map.desk, ...(map.bodies ?? [])]
}

/** What in a map points at a place or floor the building does not have, or does not hold together; empty when nothing does. */
export function mapProblems(map: BuildingMap, plans: Record<FloorName, FloorPlan>): string[] {
  const problems: string[] = []
  const check = (where: string, ref: PlaceRef): void => {
    if (!map.floors.includes(ref.floor)) problems.push(`${where}: the ${ref.floor} floor is not one of this building's floors`)
    else if (!Object.hasOwn(plans[ref.floor].places, ref.place)) problems.push(`${where}: there is no place "${ref.place}" on the ${ref.floor} floor`)
  }
  if (map.desk === null) {
    // A company's office: nobody waits for the owner in it, and no Claude sits in it
    if (map.queue.length > 0) problems.push('queue: nobody waits in a queue where Claude has no seat')
    if ((map.bodies ?? []).length > 0) problems.push('bodies: Claude has no seat here')
  } else {
    check('desk', map.desk)
    if (map.queue.length === 0 && !map.inbox) problems.push('queue: there is no place to wait at')
  }
  map.queue.forEach((ref, i) => check(`queue[${i}]`, ref))
  if (map.inbox) check('inbox', map.inbox)
  if (map.memory !== undefined && !map.floors.includes(map.memory)) problems.push(`memory: the ${map.memory} floor is not one of this building's floors`)
  const seats = claudeSeats(map).map((ref) => ref.place)
  for (const [seat, refs] of Object.entries(map.besides ?? {})) {
    if (!seats.includes(seat)) problems.push(`besides.${seat}: it is not a seat of Claude's`)
    else refs.forEach((ref, i) => check(`besides.${seat}[${i}]`, ref))
  }
  const seatMoves = Object.entries(map.seatMoves ?? {})
  for (const [seat, moves] of seatMoves) {
    if (!seats.includes(seat)) problems.push(`seatMoves.${seat}: it is not a seat of Claude's`)
    else moves.forEach((move, i) => check(`seatMoves.${seat}[${i}]`, move.to))
    const signals = (list: Move[]) => JSON.stringify(list.map((move) => move.signal))
    if (seatMoves.length > 0 && signals(moves) !== signals(seatMoves[0][1])) problems.push(`seatMoves.${seat}: its signals are not those of every other seat`)
  }
  for (const [key, rule] of Object.entries(map.skills)) {
    const at = `skills.${key}`
    if (rule.home) check(`${at}.home`, rule.home)
    rule.moves?.forEach((move, i) => check(`${at}.moves[${i}]`, move.to))
    rule.subagents?.forEach((sub, i) => sub.places.forEach((ref, j) => check(`${at}.subagents[${i}].places[${j}]`, ref)))
  }
  for (const [name, key] of Object.entries(map.aliases)) {
    if (Object.hasOwn(map.skills, name)) problems.push(`aliases.${name}: it is a skill of the map itself`)
    else if (!Object.hasOwn(map.skills, key)) problems.push(`aliases.${name}: there is no rule for the skill "${key}"`)
  }
  map.residents.forEach((resident, i) => {
    const at = `residents[${i}]`
    const earlier = map.residents.slice(0, i)
    if (!Object.hasOwn(map.skills, resident.skill)) problems.push(`${at}: there is no rule for the skill "${resident.skill}"`)
    else if (earlier.some((one) => one.skill === resident.skill)) problems.push(`${at}: the skill "${resident.skill}" has a resident already`)
    check(`${at}.rest`, resident.rest)
    check(`${at}.work`, resident.work)
    resident.aides?.forEach((ref, j) => check(`${at}.aides[${j}]`, ref))
    const sharer = earlier.findIndex((one) => samePlace(one.rest, resident.rest))
    if (sharer >= 0) problems.push(`${at}.rest: residents[${sharer}] rests there already`)
    if (Object.hasOwn(map.skills, resident.skill)) {
      const home = map.skills[resident.skill].home
      if (!home) problems.push(`${at}.work: the skill has no home to be done at`)
      else if (!samePlace(home, resident.work)) problems.push(`${at}.work: the skill's home is ${home.floor}/${home.place}`)
    }
  })
  const lives = (key: string): boolean => map.residents.some((resident) => resident.skill === key)
  for (const [type, key] of Object.entries(map.helpers ?? {})) if (!lives(key)) problems.push(`helpers.${type}: there is no resident for "${key}"`)
  if (map.fallback !== undefined && !lives(map.fallback)) problems.push(`fallback: there is no resident for "${map.fallback}"`)
  map.rooms?.forEach((room, i) => room.places.forEach((place, j) => check(`rooms[${i}].places[${j}]`, { floor: room.floor, place })))
  for (const [floor, refs] of Object.entries(map.spare)) refs.forEach((ref, i) => check(`spare.${floor}[${i}]`, ref))
  if (map.desk !== null) map.bodies?.forEach((ref, i) => check(`bodies[${i}]`, ref))
  for (const [floor, refs] of Object.entries(map.aides ?? {})) {
    refs.forEach((ref, i) => (ref.floor === floor ? check(`aides.${floor}[${i}]`, ref) : problems.push(`aides.${floor}[${i}]: it is on the ${ref.floor} floor`)))
  }
  for (const place of Object.keys(map.testLights)) {
    if (!Object.hasOwn(plans.dev.places, place)) problems.push(`testLights.${place}: there is no place "${place}" on the dev floor`)
  }
  return problems
}
