import { describe, expect, it } from 'vitest'
import { nudgeWanted } from './nudge'

describe('계속 내려 보세요 안내', () => {
  it('첫 화면과 이야기 끝에서는 뜨지 않는다', () => {
    expect(nudgeWanted(0)).toBe(false)
    expect(nudgeWanted(1)).toBe(false)
  })
  it('이야기 중간에서 멈추면 뜬다', () => {
    expect(nudgeWanted(0.3)).toBe(true)
    expect(nudgeWanted(0.8)).toBe(true)
  })
})
