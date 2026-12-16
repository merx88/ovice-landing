// The layout tables ovice has, by harness: a harness with one gets an office built from it (§5.3). Each table is
// one file, `tables/<harness>.json`, picked up here as it is: adding a harness's office is adding its file
// (docs/office-tables.md). The manager learns the same names by listing that folder (`manager/plugins.ts`).
import { tr } from '../../i18n'
import { layoutProblems, type OfficeLayout } from './layout'

export { ROOM_KINDS, type RoomKind } from './layout'

const FOLDER = './tables/'
const files = import.meta.glob<unknown>('./tables/*.json', { eager: true, import: 'default' })

/** Every table file as it is read, by its file's name (`oh-my-claudecode` for `tables/oh-my-claudecode.json`), drawn right or not: for the tests. */
export const TABLE_FILES: Readonly<Record<string, unknown>> = Object.fromEntries(
  Object.entries(files).map(([path, table]) => [path.slice(FOLDER.length, -'.json'.length), table]),
)

/**
 * The tables drawn right, by harness: each one `layoutProblems` finds nothing wrong with and named for its
 * harness. A table that is not is left out, so its harness gets a workshop as one with no table does (never a
 * throw); the tests (`tables.test.ts`) fail on it.
 */
export function goodTables(tables: Readonly<Record<string, unknown>>): Record<string, OfficeLayout> {
  return Object.fromEntries(
    Object.entries(tables).filter(
      (entry): entry is [string, OfficeLayout] => layoutProblems(entry[1]).length === 0 && (entry[1] as OfficeLayout).harness === entry[0],
    ),
  )
}

export const OFFICE_LAYOUTS: Readonly<Record<string, OfficeLayout>> = goodTables(TABLE_FILES)

/** A harness's layout table, or none. */
export function layoutOf(harness: string): OfficeLayout | undefined {
  return Object.hasOwn(OFFICE_LAYOUTS, harness) ? OFFICE_LAYOUTS[harness] : undefined
}

/** The company the manager makes of the owner's own skills (`MY_SKILLS` in manager/plugins.ts), named in Korean. */
const MY_SKILLS = '내 스킬'

/** The name on a harness's sign: its layout's short name, else the name itself (the owner's own skills' in the language now). */
export function signName(harness: string): string {
  if (harness === MY_SKILLS) return tr({ ko: MY_SKILLS, en: 'My skills' })
  return layoutOf(harness)?.short ?? harness
}
