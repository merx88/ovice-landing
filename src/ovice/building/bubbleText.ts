/**
 * What a worker's bubble says: text cut to the bubble's size, and the short
 * Korean lines for what a hand does and what a worker waits for.
 */
import type { HandKind, HandOutcome, HumanTurnKind } from './events'
import { isUnder, type BuildingMap } from './map'

export const BUBBLE_LINE = 20
export const BUBBLE_LINES = 2

/** A line may end at a space this close to its end, so that a word is not cut. */
const BREAK_WINDOW = 6

const segmenter = new Intl.Segmenter()

function graphemes(text: string): string[] {
  return Array.from(segmenter.segment(text), (part) => part.segment)
}

/**
 * The bubble's lines for a text: line breaks and runs of space become one
 * space, a line holds at most BUBBLE_LINE characters as a reader counts them,
 * and what does not fit in BUBBLE_LINES lines ends the last with `…`.
 */
export function bubbleLines(text: string): string[] {
  let rest = graphemes(text.replace(/\s+/g, ' ').trim())
  const lines: string[] = []
  while (rest.length > 0 && lines.length < BUBBLE_LINES) {
    if (rest.length <= BUBBLE_LINE) {
      lines.push(rest.join(''))
      break
    }
    if (lines.length === BUBBLE_LINES - 1) {
      lines.push(rest.slice(0, BUBBLE_LINE - 1).join('').trimEnd() + '…')
      break
    }
    let cut = BUBBLE_LINE
    if (rest[cut] !== ' ') {
      const space = rest.lastIndexOf(' ', cut - 1)
      if (space >= cut - BREAK_WINDOW) cut = space
    }
    lines.push(rest.slice(0, cut).join('').trimEnd())
    rest = rest.slice(cut)
    while (rest[0] === ' ') rest = rest.slice(1)
  }
  return lines
}

/** The host of a web page's address (http or https), else null: words looked up on the web are no page. */
function webHost(target: string): string | null {
  try {
    const url = new URL(target)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.hostname : null
  } catch {
    return null
  }
}

function lastSegment(path: string): string {
  const parts = path.split('/').filter((part) => part !== '')
  return parts[parts.length - 1] ?? path
}

/**
 * What a hand says it is doing; a file is named by its last path segment
 * only, and a web page by its host. A write into the folders of the design
 * docs or the plans (`shelves`, as the map has them) says which it is. A command says its description
 * (`target`) as it comes, and how it ended once it has; a test command,
 * known by its command line (`detail`), says it runs the tests and how they
 * went.
 */
export function sayHand(
  kind: HandKind,
  target: string,
  outcome: HandOutcome,
  map: Pick<BuildingMap, 'shelves' | 'testCommand'>,
  detail?: string,
): string {
  switch (kind) {
    case 'read':
      return `살펴보는 중 · ${lastSegment(target)}`
    case 'search':
      return `찾는 중 · ${target}`
    case 'web':
      return `웹에서 찾는 중 · ${webHost(target) ?? target}`
    case 'write':
      if (isUnder(target, map.shelves.specs)) return '설계 문서 쓰는 중'
      if (isUnder(target, map.shelves.plans)) return '계획 쓰는 중'
      return `쓰는 중 · ${lastSegment(target)}`
    case 'command':
      if (detail !== undefined && map.testCommand.test(detail)) {
        return outcome === 'started' ? '테스트 돌리는 중' : outcome === 'ok' ? '테스트 통과' : '테스트 실패'
      }
      return outcome === 'started' ? target : `${target} ${outcome === 'ok' ? '끝' : '실패'}`
    case 'other':
      return `${target} 쓰는 중`
  }
}

/** What a worker says while a person's turn is awaited. */
export function sayWaiting(kind: HumanTurnKind): string {
  return kind === 'permission' ? '명령 허락을 기다리는 중' : '답을 기다리는 중'
}
