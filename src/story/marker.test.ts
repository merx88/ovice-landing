import { describe, expect, it } from 'vitest'
import { LAG_FROM, LAG_UNTIL, lagShown, markerSpot } from './marker'

describe('오는 중 표시', () => {
  it('한참 뒤처져야 나타나고, 거의 따라잡아야 사라진다', () => {
    expect(lagShown(LAG_FROM - 0.1, false)).toBe(false)
    expect(lagShown(LAG_FROM + 0.1, false)).toBe(true)
    expect(lagShown(LAG_UNTIL + 0.1, true)).toBe(true)
    expect(lagShown(LAG_UNTIL - 0.1, true)).toBe(false)
  })

  it('주인공이 화면 안이면 머리 위에 뜨고 아래를 가리킨다', () => {
    const s = markerSpot(0, 0, false, 800, 600, 40)
    expect(s).toMatchObject({ x: 400, y: 300, onScreen: true })
    expect(s.angle).toBeCloseTo(Math.PI / 2)
  })

  it('화면 오른쪽 밖이면 오른쪽 끝에 붙어 오른쪽을 가리킨다', () => {
    const s = markerSpot(3, 0, false, 800, 600, 40)
    expect(s.onScreen).toBe(false)
    expect(s.x).toBeCloseTo(760)
    expect(s.y).toBeCloseTo(300)
    expect(s.angle).toBeCloseTo(0)
  })

  it('화면 아래 밖이면 아래 끝에 붙는다', () => {
    const s = markerSpot(0, -5, false, 800, 600, 40)
    expect(s.y).toBeCloseTo(560)
    expect(s.angle).toBeCloseTo(Math.PI / 2)
  })

  it('카메라 뒤에 있으면 반대쪽을 가리킨다', () => {
    const s = markerSpot(0.5, 0, true, 800, 600, 40)
    expect(s.onScreen).toBe(false)
    expect(s.x).toBeCloseTo(40)
  })

  it('늘 화면 안(띄운 거리 안쪽)에 있다', () => {
    for (const [x, y] of [[9, 9], [-9, 2], [0.2, -30], [-4, -4]]) {
      const s = markerSpot(x, y, false, 375, 812, 44)
      expect(s.x).toBeGreaterThanOrEqual(44 - 1e-6)
      expect(s.x).toBeLessThanOrEqual(375 - 44 + 1e-6)
      expect(s.y).toBeGreaterThanOrEqual(44 - 1e-6)
      expect(s.y).toBeLessThanOrEqual(812 - 44 + 1e-6)
    }
  })
})
