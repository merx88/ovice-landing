// 도구 회사 안 장면: 유명한 도구 회사 세 곳의 지붕을 차례로 열고, 맨 위층의 방마다 맡은 스킬을 본다. 순수 값만 둔다.
// 회사는 GitHub 별이 많은 셋(소유자 고름, 2026-12-17): superpowers · Anthropic skills · ui-ux-pro-max.
// 방과 스킬은 앱의 배치표(`ovice/src/building/offices/tables/<도구>.json`)에서 한 층(세 칸)에 들어가게 셋씩 골랐다.
import type { OutfitName } from '../ovice/character/outfits'
import type { RoomKind } from '../ovice/building/offices/layout'

export type SkillCompanyId = 'superpowers' | 'anthropic' | 'uiux'

export interface SkillRoom {
  kind: RoomKind
  /** 층 왼쪽부터 몇 번째 칸(0…2)인지. */
  slot: number
  skills: readonly string[]
  /** 그 방 직원 옷. */
  outfit: OutfitName
}

export interface SkillCompany {
  id: SkillCompanyId
  /** 간판 이름. 도구 이름이라 번역하지 않는다. */
  name: string
  /** GitHub 별 수(2026-12-17에 센 값, 반올림). */
  stars: number
  /** 층 색(앱 배치표의 부서 번호로 정해진다): 회사마다 달라 바뀐 게 눈에 띄게. */
  department: number
  rooms: readonly SkillRoom[]
}

export const SKILL_COMPANIES: readonly SkillCompany[] = [
  {
    // obra/superpowers: 질문방과 계획방은 한 칸에 합쳤다.
    id: 'superpowers',
    name: 'superpowers',
    stars: 339_000,
    department: 0,
    rooms: [
      { kind: 'ask', slot: 0, outfit: 'amber', skills: ['brainstorming', 'writing-plans', 'using-superpowers'] },
      { kind: 'run', slot: 1, outfit: 'navy', skills: ['executing-plans', 'subagent-driven-development', 'using-git-worktrees', 'dispatching-parallel-agents'] },
      { kind: 'check', slot: 2, outfit: 'mint', skills: ['test-driven-development', 'systematic-debugging', 'verification-before-completion'] },
    ],
  },
  {
    // anthropics/skills: 문서방 · 발표·표방 · 스킬 공방.
    id: 'anthropic',
    name: 'Anthropic skills',
    stars: 209_000,
    department: 1,
    rooms: [
      { kind: 'craft', slot: 0, outfit: 'lavender', skills: ['docx', 'pdf', 'docs', 'google-workspace'] },
      { kind: 'ship', slot: 1, outfit: 'orange', skills: ['pptx', 'xlsx'] },
      { kind: 'admin', slot: 2, outfit: 'sage', skills: ['skill-creator'] },
    ],
  },
  {
    // nextlevelbuilder/ui-ux-pro-max-skill: 디자인 스튜디오 한 부서, 방 셋 그대로.
    id: 'uiux',
    name: 'ui-ux-pro-max',
    stars: 165_000,
    department: 2,
    rooms: [
      { kind: 'design', slot: 0, outfit: 'pink', skills: ['ui-ux-pro-max', 'ui-styling', 'design-system'] },
      { kind: 'craft', slot: 1, outfit: 'olive', skills: ['design', 'brand'] },
      { kind: 'ship', slot: 2, outfit: 'charcoal', skills: ['slides', 'banner-design'] },
    ],
  },
]

/** 방 이름(글은 `content.ts`): 회사마다, 방 종류마다. */
export type SkillRoomNames = { [C in SkillCompanyId]: Partial<Record<RoomKind, string>> }

/** 별 수를 짧게: 한국어 `33.9만`, 영어 `339k`. */
export function starsLabel(stars: number, lang: 'ko' | 'en'): string {
  if (lang === 'ko') return `${Math.round(stars / 1000) / 10}만`
  return `${Math.round(stars / 1000)}k`
}

/** 방 이름표에 다 적는 스킬 수. 넘치면 `+1`처럼 센다. */
export const SKILLS_SHOWN = 3

/** 이름표에 적을 스킬들과 남은 수. */
export function shownSkills(skills: readonly string[]): { names: readonly string[]; more: number } {
  return { names: skills.slice(0, SKILLS_SHOWN), more: Math.max(0, skills.length - SKILLS_SHOWN) }
}

/** 회사 속을 도시 크기에 맞춰 줄이는 배율: 층 폭(14.6m)이 회사 겉모습 폭(약 12.9m)쯤 되게. */
export const INSIDE_SCALE = 0.88
