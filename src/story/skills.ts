// 도구 회사 안 장면: 회사 하나(예: superpowers)의 지붕을 열고 본 맨 위층과 방마다 맡은 스킬. 순수 값만 둔다.
// 방과 스킬은 앱의 superpowers 배치표(`ovice/src/building/offices/tables/superpowers.json`)에서 골랐다.
// 두 층을 쌓으면 위에서 볼 때 아래층이 가려져서, 한 층에 세 방을 나란히 둔다.
import type { RoomKind } from '../ovice/building/offices/layout'

export type SkillRoomKey = 'ask' | 'run' | 'check'

export interface SkillRoom {
  key: SkillRoomKey & RoomKind
  /** 층 왼쪽부터 몇 번째 칸(0…2)인지. */
  slot: number
  skills: readonly string[]
}

export interface SkillFloor {
  /** 앱 배치표의 부서 번호(층 색이 이걸로 정해진다). */
  department: number
  rooms: readonly SkillRoom[]
}

/** 회사 이름(간판). 도구 이름이라 번역하지 않는다. */
export const COMPANY_NAME = 'superpowers'

/** 보여 주는 층(지금은 하나). */
export const SKILL_FLOORS: readonly SkillFloor[] = [
  {
    department: 0,
    rooms: [
      { key: 'ask', slot: 0, skills: ['brainstorming', 'writing-plans', 'using-superpowers'] },
      { key: 'run', slot: 1, skills: ['executing-plans', 'subagent-driven-development', 'using-git-worktrees', 'dispatching-parallel-agents'] },
      { key: 'check', slot: 2, skills: ['test-driven-development', 'systematic-debugging', 'verification-before-completion'] },
    ],
  },
]

/** 방 이름표에 다 적는 스킬 수. 넘치면 `+1`처럼 센다. */
export const SKILLS_SHOWN = 3

/** 이름표에 적을 스킬들과 남은 수. */
export function shownSkills(skills: readonly string[]): { names: readonly string[]; more: number } {
  return { names: skills.slice(0, SKILLS_SHOWN), more: Math.max(0, skills.length - SKILLS_SHOWN) }
}

/** 회사 속을 도시 크기에 맞춰 줄이는 배율: 층 폭(14.6m)이 회사 겉모습 폭(약 12.9m)쯤 되게. */
export const INSIDE_SCALE = 0.88
