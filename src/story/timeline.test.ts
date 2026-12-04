import { describe, expect, it } from 'vitest'
import { cameraAt, heroTextOpacity, liftOpenAt, sceneAt, scene2TextOpacity, STORY, walkGoalAt } from './timeline'

const startOf2 = STORY.scene1 / STORY.total

describe('이야기 시간표', () => {
  it('맨 위는 장면 1, 끝은 장면 2의 끝', () => {
    expect(sceneAt(0)).toEqual({ scene: 1, t: 0 })
    expect(sceneAt(1)).toEqual({ scene: 2, t: 1 })
    expect(sceneAt(startOf2 + 0.0001).scene).toBe(2)
  })

  it('범위 밖 값은 양 끝으로 붙는다', () => {
    expect(sceneAt(-1)).toEqual({ scene: 1, t: 0 })
    expect(sceneAt(2)).toEqual({ scene: 2, t: 1 })
  })

  it('첫 화면 글은 장면 1 동안 보이고, 장면 2가 시작되면 사라진다', () => {
    expect(heroTextOpacity(0)).toBe(1)
    expect(heroTextOpacity(startOf2)).toBe(1)
    expect(heroTextOpacity(1)).toBe(0)
  })

  it('장면 2 글은 처음엔 없고, 걸어가는 중간부터 보인다', () => {
    expect(scene2TextOpacity(0)).toBe(0)
    expect(scene2TextOpacity(startOf2)).toBe(0)
    expect(scene2TextOpacity(1)).toBe(1)
  })

  it('캐릭터는 장면 2 초반까지 앉아 있고, 그 뒤 길을 따라 끝까지 간다', () => {
    expect(walkGoalAt(0)).toBe('seated')
    expect(walkGoalAt(startOf2)).toBe('seated')
    const mid = walkGoalAt(startOf2 + (1 - startOf2) * 0.45)
    expect(typeof mid).toBe('number')
    expect(mid as number).toBeGreaterThan(0)
    expect(mid as number).toBeLessThan(1)
    expect(walkGoalAt(1)).toBe(1)
  })

  it('리프트 문은 끝 무렵에만 열린다', () => {
    expect(liftOpenAt(0)).toBe(0)
    expect(liftOpenAt(startOf2 + (1 - startOf2) * 0.3)).toBe(0)
    expect(liftOpenAt(1)).toBe(1)
  })

  it('카메라는 장면 1 자리에서 층 전체가 보이는 자리로 물러난다', () => {
    const near = cameraAt(0, 1.6)
    const far = cameraAt(1, 1.6)
    const dist = (c: typeof near) => Math.hypot(c.position[0] - c.target[0], c.position[1] - c.target[1], c.position[2] - c.target[2])
    expect(dist(far)).toBeGreaterThan(dist(near) * 3)
    expect(cameraAt(startOf2, 1.6)).toEqual(near)
  })

  it('세로 화면과 가로 화면은 카메라가 다르다', () => {
    expect(cameraAt(0, 0.5)).not.toEqual(cameraAt(0, 1.6))
  })
})
