// An office kit's layout table (배치표): one per harness, data only. The frame turns it into a
// building map; this file holds its types and the check that catches a table drawn wrong.

/** The standard rooms, by kind. */
export const ROOM_KINDS = {
  ask: '질문방',
  plan: '계획방',
  lab: '실험방',
  run: '실행방',
  check: '검사방',
  ship: '출시방',
  craft: '글방',
  library: '자료실',
  admin: '관리실',
  design: '디자인방',
  misc: '새 스킬',
} as const
export type RoomKind = keyof typeof ROOM_KINDS

/** The slots of a kit floor, side by side; a room takes one, a wide room two. */
const SLOTS_PER_FLOOR = 3
/** Every floor keeps a lounge, so its rooms take two slots at most. */
export const ROOM_SLOTS_PER_FLOOR = SLOTS_PER_FLOOR - 1
/** The most floors an office built from a table may have (`kit1`…`kit10`). */
export const KIT_FLOOR_COUNT = 10
export const HELPERS_PER_ROOM = 5
/**
 * A room is wide (two slots) when the table says so, else when it has this many skills or more, or this
 * many helpers or more: its skill board and its desks want the room.
 */
export const WIDE_SKILLS = 10
export const WIDE_HELPERS = 4

/** A helper (subagent) a room keeps; its type has no harness prefix (`executor`, not `oh-my-claudecode:executor`). */
interface LayoutHelper { type: string; label: string }
/**
 * What a room holds: its skills, and its helpers, of whom the first leads. `wide`: whether it takes two slots;
 * without it, the counts decide (`isWide`).
 */
export interface LayoutRoom { label?: string; wide?: boolean; skills: readonly string[]; helpers: readonly LayoutHelper[] }
/** A department: a name for its floors, and its rooms in order. The generator packs them onto floors (`packFloors`). */
export interface LayoutDepartment { name: string; rooms: readonly RoomKind[] }

/** Where a table was drawn from, so that a later run can see what changed since. */
export interface LayoutSource {
  /** The repository's address (`https://github.com/<owner>/<repo>`). */
  repo: string
  /** The plugin's folder in the repository, when it is not the root (`plugins/code-review`). */
  path?: string
  /** The plugin's version, as its `plugin.json` gives it, when it gives one. */
  version?: string
  /** The commit the table was drawn from: 40 hex digits. */
  commit: string
  /** The day it was drawn (`YYYY-MM-DD`). */
  date: string
}

export interface OfficeLayout {
  /** The plugin's name. */
  harness: string
  /** The sign's name. */
  short: string
  /** Bottom up: each department's rooms go on the next floors, as many as they fill. */
  departments: readonly LayoutDepartment[]
  /** A kind in a department with no entry is a room with no skills, run by a team member. */
  rooms: Partial<Record<RoomKind, LayoutRoom>>
  /** Another name of a listed skill, to its listed name. */
  aliases?: Readonly<Record<string, string>>
  fallback?: RoomKind
  source: LayoutSource
}

function isRoomKind(kind: string): kind is RoomKind {
  return Object.hasOwn(ROOM_KINDS, kind)
}

/** Each value that occurs more than once, once. */
function repeated(values: readonly string[]): string[] {
  const seen = new Set<string>()
  const again = new Set<string>()
  for (const value of values) (seen.has(value) ? again : seen).add(value)
  return [...again]
}

type Fields = Record<string, unknown>
const isObject = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string'
const isName = (value: unknown): value is string => isText(value) && value.trim() !== '' && !value.includes(':')
const COMMIT = /^[0-9a-f]{40}$/
const DAY = /^\d{4}-\d{2}-\d{2}$/

/**
 * What is wrong with a table's shape: a field missing or of the wrong type, a name that is empty or still has
 * its harness's prefix. A table read from a file may be anything, so this comes before every other check.
 */
function shapeProblems(value: unknown): string[] {
  if (!isObject(value)) return ['a layout must be an object']
  const where = isText(value.harness) ? value.harness : 'a layout'
  const problems: string[] = []
  for (const key of ['harness', 'short']) if (!isText(value[key]) || value[key].trim() === '') problems.push(`${where}: ${key} must be a name`)
  if (value.floors !== undefined) problems.push(`${where}: floors is the old shape; list departments instead, and the floors are packed from them`)
  if (!Array.isArray(value.departments)) problems.push(`${where}: departments must be a list`)
  else {
    value.departments.forEach((department: unknown, i) => {
      if (!isObject(department) || !isText(department.name) || !Array.isArray(department.rooms) || !department.rooms.every(isText)) {
        problems.push(`${where}: department ${i + 1} must have a name and a list of room kinds`)
      }
    })
  }
  if (!isObject(value.rooms)) problems.push(`${where}: rooms must be an object`)
  else {
    for (const [kind, room] of Object.entries(value.rooms)) {
      if (!isObject(room) || !Array.isArray(room.skills) || !Array.isArray(room.helpers) || (room.label !== undefined && !isText(room.label))) {
        problems.push(`room "${kind}" must have a list of skills and a list of helpers`)
        continue
      }
      if (room.wide !== undefined && typeof room.wide !== 'boolean') problems.push(`room "${kind}": wide must be true or false`)
      for (const skill of room.skills as unknown[]) {
        if (!isName(skill)) problems.push(`room "${kind}" has a skill ${JSON.stringify(skill)} that is no name, or has a prefix`)
      }
      ;(room.helpers as unknown[]).forEach((helper, i) => {
        if (!isObject(helper) || !isName(helper.type) || !isText(helper.label) || helper.label.trim() === '') {
          problems.push(`room "${kind}": helper ${i + 1} must have a type with no prefix and a label`)
        }
      })
    }
  }
  if (value.aliases !== undefined && (!isObject(value.aliases) || !Object.entries(value.aliases).every(([name, target]) => isName(name) && isName(target)))) {
    problems.push(`${where}: aliases must map names to names`)
  }
  if (value.fallback !== undefined && !isText(value.fallback)) problems.push(`${where}: fallback must be a room kind`)
  const source = value.source
  if (!isObject(source)) problems.push(`${where}: source must say where the table was drawn from`)
  else {
    if (!isText(source.repo) || !source.repo.startsWith('https://')) problems.push(`${where}: source.repo must be the repository's https address`)
    if (source.path !== undefined && !isText(source.path)) problems.push(`${where}: source.path must be a folder`)
    if (source.version !== undefined && !isText(source.version)) problems.push(`${where}: source.version must be a string`)
    if (!isText(source.commit) || !COMMIT.test(source.commit)) problems.push(`${where}: source.commit must be a commit's 40 hex digits`)
    if (!isText(source.date) || !DAY.test(source.date)) problems.push(`${where}: source.date must be a day, YYYY-MM-DD`)
  }
  return problems
}

/**
 * What is wrong with a layout, one problem each, naming the culprit; `[]` when fine. It checks raw values, so it
 * takes anything (a table read from a file) and never throws: a table of the wrong shape has only its shape's problems.
 */
export function layoutProblems(table: unknown): string[] {
  const shape = shapeProblems(table)
  if (shape.length > 0) return shape
  const layout = table as OfficeLayout
  const problems: string[] = []
  const departments = layout.departments
  const entries = Object.entries(layout.rooms) as [string, LayoutRoom][]
  const where = layout.harness

  if (departments.length === 0) problems.push(`${where} has no departments`)
  for (const department of departments) {
    if (department.rooms.length === 0) problems.push(`department "${department.name}" has no rooms`)
    if (department.name.trim() === '') problems.push(`${where}: a department has no name`)
    for (const kind of department.rooms) if (!isRoomKind(kind)) problems.push(`room kind "${kind}" in department "${department.name}" is not a standard room`)
  }
  for (const [kind] of entries) if (!isRoomKind(kind)) problems.push(`room kind "${kind}" in rooms is not a standard room`)

  const listed = departments.flatMap((department) => department.rooms)
  for (const kind of repeated(listed)) problems.push(`room kind "${kind}" is in the departments more than once`)
  const placed = new Set<string>(listed)
  for (const [kind] of entries) {
    if (isRoomKind(kind) && !placed.has(kind)) problems.push(`rooms has "${kind}", which is in no department`)
  }

  for (const [kind, room] of entries) {
    if (room.helpers.length > HELPERS_PER_ROOM) problems.push(`room "${kind}" has ${room.helpers.length} helpers, more than ${HELPERS_PER_ROOM}`)
    else if (room.wide === false && room.helpers.length >= WIDE_HELPERS) {
      problems.push(`room "${kind}" has ${room.helpers.length} helpers, too many for a room of one slot (wide: false)`)
    }
  }
  // The kit map lower-cases these names, so two that differ only in case are one
  const skills = entries.flatMap(([, room]) => room.skills.map((skill) => skill.toLowerCase()))
  for (const skill of repeated(skills)) problems.push(`skill "${skill}" is in more than one room`)
  const helpers = entries.flatMap(([, room]) => room.helpers.map((helper) => helper.type.toLowerCase()))
  for (const type of repeated(helpers)) problems.push(`helper "${type}" is in more than one room`)

  if (layout.fallback !== undefined && !placed.has(layout.fallback)) {
    problems.push(`fallback "${layout.fallback}" is in no department`)
  }

  const names = new Set(skills)
  for (const [name, target] of Object.entries(layout.aliases ?? {})) {
    if (names.has(name.toLowerCase())) problems.push(`alias "${name}" is a listed skill`)
    else if (!names.has(target.toLowerCase())) problems.push(`alias "${name}" points to "${target}", which is no listed skill`)
  }

  // Only a table of standard rooms, each once, is packed: the floors it fills, at most the kit's
  if (problems.length === 0) {
    const floors = packFloors(layout)
    if (floors.length > KIT_FLOOR_COUNT) {
      const past = [...new Set(floors.slice(KIT_FLOOR_COUNT).map((floor) => departments[floor.department].name))]
      const pastNames = past.map((name) => `"${name}"`).join(', ')
      problems.push(`the departments fill ${floors.length} floors, more than the ${KIT_FLOOR_COUNT} a layout may have (${pastNames} past them)`)
    }
  }
  return problems
}

/** A room's entry in a table, or none (a room run by a team member). */
export function roomOf(layout: Pick<OfficeLayout, 'rooms'>, kind: RoomKind): LayoutRoom | undefined {
  return Object.hasOwn(layout.rooms, kind) ? layout.rooms[kind] : undefined
}

/** Whether a room takes two slots: as its table says, else when it has `WIDE_SKILLS` skills or `WIDE_HELPERS` helpers or more. */
export function isWide(room: LayoutRoom | undefined): boolean {
  if (room === undefined) return false
  return room.wide ?? (room.skills.length >= WIDE_SKILLS || room.helpers.length >= WIDE_HELPERS)
}

/** How many live in a room: its helpers, or the one team member of a room with none. */
export function peopleOf(room: LayoutRoom | undefined): number {
  return Math.max(1, room?.helpers.length ?? 0)
}

/** A room as packed onto a floor: the slot it starts at (from the left), and whether it takes the next one too. */
interface PackedRoom {
  kind: RoomKind
  slot: number
  wide: boolean
}

/** A floor as the generator packs it: its department (an index into the table's), which of that department's floors it is, and its rooms. */
interface PackedFloor {
  department: number
  /** 1 for the department's first floor, 2 for the one its rooms overflow onto, and so on. */
  part: number
  /** How many floors the department fills. */
  parts: number
  rooms: PackedRoom[]
}

/** The circled numbers a department's floors are told apart by, when it fills more than one. */
const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩'

/** A packed floor's name: its department's, numbered (`개발 ①`) when the department fills more than one floor. */
export function packedFloorName(layout: Pick<OfficeLayout, 'departments'>, floor: PackedFloor): string {
  const name = layout.departments[floor.department].name
  return floor.parts > 1 ? `${name} ${CIRCLED[floor.part - 1] ?? floor.part}` : name
}

/**
 * The floors of a table, bottom up: each department's rooms, in order, on floors of its own. A floor has
 * `SLOTS_PER_FLOOR` slots and keeps one for a lounge, so its rooms take `ROOM_SLOTS_PER_FLOOR` at most; a
 * wide room takes two. A room goes onto the department's first floor it fits on, from the left; where it
 * fits on none, the department goes on onto the floor above, which is the same department's.
 */
export function packFloors(layout: Pick<OfficeLayout, 'departments' | 'rooms'>): PackedFloor[] {
  const floors: PackedFloor[] = []
  layout.departments.forEach((department, index) => {
    const own: { used: number; rooms: PackedRoom[] }[] = []
    for (const kind of department.rooms) {
      const wide = isWide(roomOf(layout, kind))
      const width = wide ? 2 : 1
      let floor = own.find((one) => one.used + width <= ROOM_SLOTS_PER_FLOOR)
      if (!floor) own.push((floor = { used: 0, rooms: [] }))
      floor.rooms.push({ kind, slot: floor.used, wide })
      floor.used += width
    }
    own.forEach((floor, part) => floors.push({ department: index, part: part + 1, parts: own.length, rooms: floor.rooms }))
  })
  return floors
}

/** The room that takes a skill the table lacks: the given one, else the last department's last room. */
export function fallbackRoom(layout: OfficeLayout): RoomKind {
  if (layout.fallback !== undefined) return layout.fallback
  const last = layout.departments[layout.departments.length - 1]
  return last.rooms[last.rooms.length - 1]
}

/** A room's name: its label, else the standard one. */
export function roomLabel(layout: OfficeLayout, kind: RoomKind): string {
  const room = Object.hasOwn(layout.rooms, kind) ? layout.rooms[kind] : undefined
  return room?.label ?? ROOM_KINDS[kind]
}
