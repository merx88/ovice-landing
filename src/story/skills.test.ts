import { describe, expect, it } from 'vitest'
import { CONTENT } from '../content'
import { shownSkills, SKILL_FLOORS } from './skills'

describe('도구 회사 안 스킬 방', () => {
  it('이름표에는 스킬 세 개까지 적고 나머지는 센다', () => {
    expect(shownSkills(['a', 'b'])).toEqual({ names: ['a', 'b'], more: 0 })
    expect(shownSkills(['a', 'b', 'c', 'd', 'e'])).toEqual({ names: ['a', 'b', 'c'], more: 2 })
  })

  it('방은 세 칸 안에서 겹치지 않는다', () => {
    for (const floor of SKILL_FLOORS) {
      const slots = floor.rooms.map((r) => r.slot)
      expect(new Set(slots).size).toBe(slots.length)
      expect(slots.every((s) => s >= 0 && s <= 2)).toBe(true)
    }
  })

  it('방마다 두 언어로 이름이 있다', () => {
    for (const floor of SKILL_FLOORS) for (const room of floor.rooms) for (const lang of ['ko', 'en'] as const) expect(CONTENT[lang].skillRooms[room.key]).toBeTruthy()
  })
})
