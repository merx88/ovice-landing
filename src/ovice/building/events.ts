/**
 * What a building is moved by: the events of a run. An event is read by hand,
 * field by field, so that one which is wrong says where.
 */

export type WorkerId = string
export const MAIN_WORKER: WorkerId = 'main'

/** search: in the project's files (Grep, Glob, LS); web: on the web (a search, or a page fetched). An old record has its web hands as searches. */
export type HandKind = 'read' | 'write' | 'command' | 'search' | 'web' | 'other'
export type HandOutcome = 'started' | 'ok' | 'failed'
export type HumanTurnKind = 'question' | 'choice' | 'permission' | 'turnEnd'

export type BuildingEvent =
  | { type: 'workStarted' }
  | { type: 'skillStarted'; worker: WorkerId; skill: string }
  /** agentType: the subagent's type as Claude Code names it (`oh-my-claudecode:executor`), when the feed has it. */
  | { type: 'workerArrived'; worker: WorkerId; parent: WorkerId; task: string; agentType?: string }
  | { type: 'workerLeft'; worker: WorkerId }
  // detail: the command line of a command, when the feed has it
  | { type: 'hand'; worker: WorkerId; kind: HandKind; target: string; outcome: HandOutcome; detail?: string }
  | { type: 'said'; worker: WorkerId; text: string }
  /** The owner's words, typed in Claude Code. */
  | { type: 'ownerSaid'; text: string }
  /** A finished subagent's report reached the one that called it. */
  | { type: 'workerReported'; worker: WorkerId }
  // detail: the command or file the card is about ('' for none); here: whether ovice may answer it;
  // cardId: the card a live run shows for the turn and takes the answer of; a recording has none
  | { type: 'humanTurn'; worker: WorkerId; kind: HumanTurnKind; prompt: string; detail: string; options: string[]; structured: boolean; here: boolean; cardId?: string }
  | { type: 'humanAnswered'; answer: string; cardId?: string }
  | { type: 'workEnded'; reason: 'done' | 'stopped' | 'error'; message: string }
  /** The main conversation started a skill of a harness (`<harness>:<skill>`): its work goes to that company by mail. */
  | { type: 'mailSent'; harness: string; skill: string }
  /** That mail came back: another skill started, the conversation's work or session ended, or it went quiet. */
  | { type: 'mailReturned'; harness: string; skill: string }
  /** A subagent's work went by mail to `harness`'s office, a helper of its (`helper`: its type, no prefix): it is that office's to show. */
  | { type: 'helperSent'; harness: string; helper: string; worker: WorkerId }
  /** That helper's work came back: it left, or the conversation's work or session ended. */
  | { type: 'helperReturned'; harness: string; helper: string; worker: WorkerId }

/** An event and when it happened, in ms from the start. */
export interface TimedEvent {
  at: number
  event: BuildingEvent
}

/** An event of one lane in an office's fold: a lane key (a staff, or a project) and its event. */
export interface ProjectEvent {
  project: string
  event: BuildingEvent
}

/**
 * An event of one staff member: the manager follows each conversation as one, from its first event
 * that reaches a building until its work or session ends or it goes quiet. `staff`: 8 of [a-z0-9],
 * made by the manager; `project`: the building id its events go to.
 */
export interface StaffEvent {
  staff: string
  project: string
  event: BuildingEvent
}

/**
 * The latest context fill of a staff member's conversation, in %, or null when none is known; `tokens`: how
 * many tokens it holds, where they were counted from its transcript (with no window size to make a % of them).
 */
export interface StaffContext {
  type: 'context'
  staff: string
  used: number | null
  tokens?: number | null
}

/** An item of the Claude building's stream: a staff member's event, or its context fill. */
export type ClaudeItem = StaffEvent | StaffContext

/** An item of the Claude building's stream and when it happened, in epoch ms. */
export interface TimedClaudeItem {
  at: number
  event: ClaudeItem
}

/** Whether an item of the Claude building's stream is a context fill (else it is a staff member's event). */
export function isStaffContext(value: unknown): value is StaffContext {
  if (!isRecord(value) || value.type !== 'context' || typeof value.staff !== 'string') return false
  const fill = (one: unknown) => one === null || (typeof one === 'number' && Number.isFinite(one))
  return fill(value.used) && (value.tokens === undefined || fill(value.tokens))
}

/** An item of a harness's stream: an event of a staff member while its mail is with that harness. */
export type HarnessEvent = StaffEvent

/** An item of a harness's stream and when it happened, in epoch ms (its staff started at different times). */
export interface TimedHarnessEvent {
  at: number
  event: StaffEvent
}

const HAND_KINDS: readonly HandKind[] = ['read', 'write', 'command', 'search', 'web', 'other']
const HAND_OUTCOMES: readonly HandOutcome[] = ['started', 'ok', 'failed']
const HUMAN_TURN_KINDS: readonly HumanTurnKind[] = ['question', 'choice', 'permission', 'turnEnd']
const END_REASONS = ['done', 'stopped', 'error'] as const

type Fields = Record<string, unknown>

function isRecord(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function fail(where: string, what: string): never {
  throw new Error(`${where}: ${what}`)
}

function text(fields: Fields, key: string, where: string): string {
  const value = fields[key]
  if (typeof value !== 'string') fail(where, `${key} must be a string`)
  return value
}

function oneOf<T extends string>(fields: Fields, key: string, allowed: readonly T[], where: string): T {
  const value = fields[key]
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    fail(where, `${key} must be one of ${allowed.join(', ')}`)
  }
  return value as T
}

/** The card id of a turn or an answer, when it has one. */
function cardIdOf(fields: Fields, where: string): { cardId?: string } {
  return fields.cardId === undefined ? {} : { cardId: text(fields, 'cardId', where) }
}

function parseEvent(value: unknown, where: string): BuildingEvent {
  if (!isRecord(value)) fail(where, 'event must be an object')
  const type = value.type
  switch (type) {
    case 'workStarted':
      return { type }
    case 'skillStarted':
      return { type, worker: text(value, 'worker', where), skill: text(value, 'skill', where) }
    case 'workerArrived':
      return {
        type,
        worker: text(value, 'worker', where),
        parent: text(value, 'parent', where),
        task: text(value, 'task', where),
        ...(value.agentType === undefined ? {} : { agentType: text(value, 'agentType', where) }),
      }
    case 'workerLeft':
      return { type, worker: text(value, 'worker', where) }
    case 'hand':
      return {
        type,
        worker: text(value, 'worker', where),
        kind: oneOf(value, 'kind', HAND_KINDS, where),
        target: text(value, 'target', where),
        outcome: oneOf(value, 'outcome', HAND_OUTCOMES, where),
        ...(value.detail === undefined ? {} : { detail: text(value, 'detail', where) }),
      }
    case 'said':
      return { type, worker: text(value, 'worker', where), text: text(value, 'text', where) }
    case 'ownerSaid':
      return { type, text: text(value, 'text', where) }
    case 'workerReported':
      return { type, worker: text(value, 'worker', where) }
    case 'humanTurn': {
      const options = value.options
      if (!Array.isArray(options) || !options.every((option) => typeof option === 'string')) {
        fail(where, 'options must be a list of strings')
      }
      if (typeof value.structured !== 'boolean') fail(where, 'structured must be true or false')
      if (typeof value.here !== 'boolean') fail(where, 'here must be true or false')
      return {
        type,
        worker: text(value, 'worker', where),
        kind: oneOf(value, 'kind', HUMAN_TURN_KINDS, where),
        prompt: text(value, 'prompt', where),
        detail: text(value, 'detail', where),
        options: options as string[],
        structured: value.structured,
        here: value.here,
        ...cardIdOf(value, where),
      }
    }
    case 'humanAnswered':
      return { type, answer: text(value, 'answer', where), ...cardIdOf(value, where) }
    case 'workEnded':
      return { type, reason: oneOf(value, 'reason', END_REASONS, where), message: text(value, 'message', where) }
    case 'mailSent':
    case 'mailReturned':
      return { type, harness: text(value, 'harness', where), skill: text(value, 'skill', where) }
    case 'helperSent':
    case 'helperReturned':
      return { type, harness: text(value, 'harness', where), helper: text(value, 'helper', where), worker: text(value, 'worker', where) }
    default:
      return fail(where, `unknown event type ${JSON.stringify(type)}`)
  }
}

/** Reads one event from parsed JSON; throws an Error that names the first thing wrong. */
export function parseBuildingEvent(value: unknown): BuildingEvent {
  return parseEvent(value, 'event')
}
