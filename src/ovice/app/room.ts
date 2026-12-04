// The pages' addresses (which page the address asks for, and the address of
// each), and the floors the live buildings are made of.

/** The floors of the superpowers building, from the top down, each with its name in Korean. */
export const FLOORS = [
  { room: 'dev', name: '개발' },
  { room: 'planning', name: '기획' },
  { room: 'archive', name: '자료실' },
] as const

/**
 * The floors of the other live buildings: the Claude building's three, from the top down (§5.2), and the
 * one floor of the workshop a company with no layout table has (§5.3). A building numbers each floor by
 * the map's own floors (`levelOf`).
 */
export const LIVE_FLOORS = [
  { room: 'staff', name: '직원층' },
  { room: 'chief', name: '대표실' },
  { room: 'memory', name: '기억 창고' },
  { room: 'workshop', name: '작업실' },
] as const

/**
 * The floors of an office built from a layout table (the office kit), from the bottom up: named for no harness,
 * each floor's department name is given by the table (`floorName`).
 */
export const KIT_FLOORS = [
  { room: 'kit1', name: '사무실' },
  { room: 'kit2', name: '사무실' },
  { room: 'kit3', name: '사무실' },
  { room: 'kit4', name: '사무실' },
] as const

export type FloorName = (typeof FLOORS)[number]['room'] | (typeof LIVE_FLOORS)[number]['room'] | (typeof KIT_FLOORS)[number]['room']

/** Every floor a building can have, the superpowers building's first and the kit's last. */
export const FLOOR_NAMES: readonly FloorName[] = [...FLOORS, ...LIVE_FLOORS, ...KIT_FLOORS].map((floor) => floor.room)

/** The floors that are under the ground, wherever a building has them. */
export const UNDERGROUND: readonly FloorName[] = ['archive', 'memory']

type FloorEntry = (typeof FLOORS)[number] | (typeof LIVE_FLOORS)[number] | (typeof KIT_FLOORS)[number]

/** A floor by its name, with its name in Korean. */
export function floorOf<F extends FloorName>(room: F): Extract<FloorEntry, { room: F }> {
  return [...FLOORS, ...LIVE_FLOORS, ...KIT_FLOORS].find((floor) => floor.room === room) as Extract<FloorEntry, { room: F }>
}

/** A floor's name in Korean: the one a building gives it, else its own. */
export function floorName(floor: FloorName, names?: Partial<Record<FloorName, string>>): string {
  return names?.[floor] ?? floorOf(floor).name
}

/**
 * A floor's level in a building of these floors (top down): those under the ground B1, B2… from the top
 * down; the others 1F, 2F… from the bottom up.
 */
export function levelOf(floors: readonly FloorName[], floor: FloorName): string {
  if (UNDERGROUND.includes(floor)) return `B${floors.filter((one) => UNDERGROUND.includes(one)).indexOf(floor) + 1}`
  const above = floors.filter((one) => !UNDERGROUND.includes(one))
  return `${above.length - above.indexOf(floor)}F`
}

/** A floor's level and name in a building of these floors, by the names the building gives its floors: `2F 직원층`. */
export function floorLabel(floors: readonly FloorName[], floor: FloorName, names?: Partial<Record<FloorName, string>>): string {
  return `${levelOf(floors, floor)} ${floorName(floor, names)}`
}

/**
 * The page the address asks for: the city (the first screen), a project by its id (`?building=<id>`, sent
 * on to the office of the harness it works for, or to the city; see `ProjectRedirect`), a company's office
 * by its harness's name, or the Claude building. The city and an office may say which project they open
 * on: its window, its tab. The Claude building (`?building=claude`) may say which staff member's chat it
 * opens on.
 */
export type LiveBuildingName =
  | { kind: 'city'; project?: string }
  | { kind: 'live'; id: string }
  | { kind: 'harness'; name: string; project?: string }
  | { kind: 'claude'; staff?: string }

/** The city's address. `?building=list`, where the list of buildings was, shows it too. */
export const CITY_HREF = '?building=city'

/** The city's address, opening with a project's window when one is given. */
export const cityHref = (project?: string) => (project === undefined ? CITY_HREF : `${CITY_HREF}&project=${encodeURIComponent(project)}`)

/** The Claude building's address (§5.2). */
export const CLAUDE_HREF = '?building=claude'

/** The Claude building's address, its chat on a staff member's tab when one is given. */
export const claudeHref = (staff?: string) => (staff === undefined ? CLAUDE_HREF : `${CLAUDE_HREF}&staff=${encodeURIComponent(staff)}`)

/** A company's office's address, its chat on a project's tab when one is given. */
export const harnessHref = (name: string, project?: string) =>
  `?harness=${encodeURIComponent(name)}${project === undefined ? '' : `&project=${encodeURIComponent(project)}`}`

/** A harness's name is as long as this at most. */
const NAME_MAX = 200
/** A building's id, as the manager gives it. */
const BUILDING_ID = /^[a-z0-9]{8}$/

/** `?project=`, when it is a building's id. */
function projectIn(params: URLSearchParams): { project?: string } {
  const project = params.get('project')
  return project !== null && BUILDING_ID.test(project) ? { project } : {}
}

/** `?staff=`, when it is a staff member's id (the manager's ids are a building's shape). */
function staffIn(params: URLSearchParams): { staff?: string } {
  const staff = params.get('staff')
  return staff !== null && BUILDING_ID.test(staff) ? { staff } : {}
}

/**
 * The page the address asks for (`?building=city`, `list` or `claude`, or an id of 8 lowercase letters
 * and digits; else `?harness=<name>`); the city when it asks for none or for one there is not. The
 * addresses of the pages that are gone (`?room=`, `?building=preview`, `?chat=`, `?style=`) ask for
 * none: they show the city.
 */
export function parseBuilding(search: string): LiveBuildingName {
  const params = new URLSearchParams(search)
  const asked = params.get('building')
  if (asked === 'city' || asked === 'list') return { kind: 'city', ...projectIn(params) }
  if (asked === 'claude') return { kind: 'claude', ...staffIn(params) }
  if (asked !== null && BUILDING_ID.test(asked)) return { kind: 'live', id: asked }
  const harness = params.get('harness')
  if (harness !== null && harness.trim() !== '' && harness.length <= NAME_MAX) return { kind: 'harness', name: harness, ...projectIn(params) }
  return { kind: 'city' }
}
