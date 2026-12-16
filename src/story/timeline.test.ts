import { describe, expect, it } from 'vitest'
import { CITY, TOWN } from './city'
import { HERO_STOPS } from './hero'
import {
  buildingLabelOpacity,
  cameraAt,
  floorLabelOpacity,
  heroTextOpacity,
  sceneAt,
  scene2TextOpacity,
  scene3TextOpacity,
  scene4TextOpacity,
  scene5TextOpacity,
  skillCompanyAt,
  skillsTextOpacity,
  companyOpenAt,
  roomLabelOpacity,
  shellRiseAt,
  siteFloorsAt,
  smokeAt,
  snapAt,
  STORY,
  townPopAt,
  walkGoalAt,
} from './timeline'

const startOf2 = STORY.scene1 / STORY.total
const startOf3 = (STORY.scene1 + STORY.scene2) / STORY.total
/** 장면 n 안에서 t 지점의 진행률. */
const at2 = (t: number) => startOf2 + (startOf3 - startOf2) * t
const startOf4 = (STORY.scene1 + STORY.scene2 + STORY.scene3) / STORY.total
const at3 = (t: number) => startOf3 + (startOf4 - startOf3) * t
const dist = (c: ReturnType<typeof cameraAt>) => Math.hypot(c.position[0] - c.target[0], c.position[1] - c.target[1], c.position[2] - c.target[2])

describe('이야기 시간표', () => {
  it('맨 위는 장면 1, 그다음 장면 2, 장면 3', () => {
    expect(sceneAt(0)).toEqual({ scene: 1, t: 0 })
    expect(sceneAt(startOf2 + 0.0001).scene).toBe(2)
    expect(sceneAt(startOf3 + 0.0001).scene).toBe(3)
  })

  it('범위 밖 값은 양 끝으로 붙는다', () => {
    expect(sceneAt(-1)).toEqual({ scene: 1, t: 0 })
    expect(sceneAt(2)).toEqual({ scene: 5, t: 1 })
  })

  it('첫 화면 글은 장면 1 동안 보이고, 장면 2가 시작되면 사라진다', () => {
    expect(heroTextOpacity(0)).toBe(1)
    expect(heroTextOpacity(startOf2)).toBe(1)
    expect(heroTextOpacity(startOf3)).toBe(0)
  })

  it('장면 2 글은 걸어가는 중간부터 보이고, 장면 3이 시작되면 사라진다', () => {
    expect(scene2TextOpacity(startOf2)).toBe(0)
    expect(scene2TextOpacity(startOf3)).toBe(1)
    expect(scene2TextOpacity(at3(0.2))).toBe(0)
    expect(scene2TextOpacity(1)).toBe(0)
  })

  it('장면 3 글과 층 이름표는 장면 3에서만 보인다', () => {
    expect(scene3TextOpacity(startOf3)).toBe(0)
    expect(scene3TextOpacity(startOf4)).toBe(1)
    expect(floorLabelOpacity(at2(0.9))).toBe(0)
    expect(floorLabelOpacity(startOf4)).toBe(1)
  })

  it('장면 2: 앉아 있다가 리프트 안까지 간다', () => {
    expect(walkGoalAt(0)).toBe('seated')
    expect(walkGoalAt(startOf2)).toBe('seated')
    const mid = walkGoalAt(at2(0.45)) as number
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(HERO_STOPS.staffLift)
    expect(walkGoalAt(startOf3)).toBeCloseTo(HERO_STOPS.staffLift, 5)
  })

  it('장면 3: 리프트로 내려가 1층 앞까지 걸어 나온다', () => {
    expect(walkGoalAt(at3(0.05))).toBeCloseTo(HERO_STOPS.staffLift, 5)
    const mid = walkGoalAt(at3(0.4)) as number
    expect(mid).toBeGreaterThan(HERO_STOPS.staffLift)
    expect(mid).toBeLessThan(HERO_STOPS.chiefFront)
    expect(walkGoalAt(startOf4)).toBeCloseTo(HERO_STOPS.chiefFront, 5)
  })

  it('카메라는 책상 앞 → 층 전체 → 건물 전체로 점점 물러난다', () => {
    for (const aspect of [1.6, 0.46]) {
      const desk = cameraAt(0, aspect)
      const floor = cameraAt(startOf3, aspect)
      const building = cameraAt(startOf4, aspect)
      expect(dist(floor)).toBeGreaterThan(dist(desk) * 3)
      expect(dist(building)).toBeGreaterThan(dist(floor))
      expect(cameraAt(startOf2, aspect)).toEqual(desk)
    }
  })

  it('세로 화면과 가로 화면은 카메라가 다르다', () => {
    expect(cameraAt(0, 0.5)).not.toEqual(cameraAt(0, 1.6))
    expect(cameraAt(startOf4, 0.5)).not.toEqual(cameraAt(startOf4, 1.6))
    expect(cameraAt(1, 0.5)).not.toEqual(cameraAt(1, 1.6))
  })

  it('움직임 줄이기: 장면에 들어서면 그 장면의 끝 모습으로 바로 넘어간다', () => {
    expect(snapAt(0)).toBe(0)
    expect(snapAt(startOf2 + 0.005)).toBe(0)
    expect(snapAt(at2(0.3))).toBeCloseTo(startOf3, 5)
  })
})

describe('장면 4: 건물 네 채', () => {
  const startOf5 = (STORY.scene1 + STORY.scene2 + STORY.scene3 + STORY.scene4) / STORY.total
  const at4 = (t: number) => startOf4 + (startOf5 - startOf4) * t

  it('장면 3 다음은 장면 4', () => {
    expect(sceneAt(startOf4 + 0.0001).scene).toBe(4)
  })

  it('장면 3 글과 층 이름표는 장면 4가 시작되면 사라지고, 장면 4 글이 나타난다', () => {
    expect(scene3TextOpacity(startOf4)).toBe(1)
    expect(scene3TextOpacity(at4(0.2))).toBe(0)
    expect(floorLabelOpacity(at4(0.2))).toBe(0)
    expect(scene4TextOpacity(startOf4)).toBe(0)
    expect(scene4TextOpacity(startOf5)).toBe(1)
  })

  it('건물 겉벽이 바닥부터 올라와 층들을 덮는다', () => {
    expect(shellRiseAt(startOf4)).toBe(0)
    expect(shellRiseAt(at4(0.15))).toBeGreaterThan(0)
    expect(shellRiseAt(at4(0.4))).toBe(1)
  })

  it('주인공은 장면 3 끝에 1층 앞에 있고, 장면 4에서 밖으로 걸어 나온다', () => {
    expect(walkGoalAt(startOf4)).toBeCloseTo(HERO_STOPS.chiefFront, 5)
    expect(walkGoalAt(startOf5)).toBe(1)
  })

  it('건물 이름표는 하나씩 차례로 나타난다', () => {
    const names = ['claude', 'company', 'site', 'plant'] as const
    expect(names.map((n) => buildingLabelOpacity(n, startOf4))).toEqual([0, 0, 0, 0])
    expect(names.map((n) => buildingLabelOpacity(n, startOf5))).toEqual([1, 1, 1, 1])
    const mid = names.map((n) => buildingLabelOpacity(n, at4(0.55)))
    for (let i = 1; i < mid.length; i++) expect(mid[i]).toBeLessThanOrEqual(mid[i - 1])
  })

  it('공사장은 층이 1층에서 3층까지 올라가고, 발전소 연기는 짙어진다', () => {
    expect(siteFloorsAt(startOf4)).toBe(1)
    expect(siteFloorsAt(startOf5)).toBe(3)
    expect(smokeAt(startOf4)).toBe(0)
    expect(smokeAt(startOf5)).toBe(1)
  })

  it('카메라는 건물 하나에서 도시 전체로 더 물러난다', () => {
    for (const aspect of [1.6, 0.46]) {
      expect(dist(cameraAt(startOf5, aspect))).toBeGreaterThan(dist(cameraAt(startOf4, aspect)))
    }
  })

  it('움직임 줄이기: 장면 3에 들어서면 장면 3 끝, 장면 4에 들어서면 맨 끝', () => {
    expect(snapAt(at3(0.3))).toBeCloseTo(startOf4, 5)
  })
})

describe('도구 회사 안: 스킬마다 방', () => {
  const startOfSkills = (STORY.scene1 + STORY.scene2 + STORY.scene3 + STORY.scene4) / STORY.total
  const startOf5 = startOfSkills + STORY.skills / STORY.total
  const atSkills = (t: number) => startOfSkills + (startOf5 - startOfSkills) * t

  it('장면 4와 5 사이에 낀다', () => {
    expect(sceneAt(atSkills(0.5)).scene).toBe(4.5)
    expect(sceneAt(startOf5 + 0.0001).scene).toBe(5)
  })

  it('장면 4 글과 건물 이름표는 사라지고, 회사가 열린 뒤 글과 방 이름표가 나타난다', () => {
    expect(scene4TextOpacity(startOfSkills)).toBe(1)
    expect(scene4TextOpacity(atSkills(0.2))).toBe(0)
    expect(buildingLabelOpacity('company', atSkills(0.2))).toBe(0)
    expect(companyOpenAt(startOfSkills)).toBe(0)
    expect(companyOpenAt(atSkills(0.3))).toBe(1)
    expect(skillsTextOpacity(atSkills(0.1))).toBe(0)
    expect(skillsTextOpacity(atSkills(0.3))).toBe(1)
    expect(roomLabelOpacity(atSkills(0.3))).toBe(1)
  })

  it('스크롤하면 회사 세 곳이 차례로 바뀌고, 바뀌는 곳에서 층이 내려앉았다 올라온다', () => {
    expect(skillCompanyAt(atSkills(0.3)).index).toBe(0)
    expect(skillCompanyAt(atSkills(0.6)).index).toBe(1)
    expect(skillCompanyAt(atSkills(0.95)).index).toBe(2)
    expect(skillCompanyAt(atSkills(0.6)).rise).toBe(1)
    const swap = 0.2 + 0.8 / 3
    expect(skillCompanyAt(atSkills(swap)).rise).toBeCloseTo(0, 5)
    expect(roomLabelOpacity(atSkills(swap))).toBeCloseTo(0, 5)
  })

  it('장면 5가 시작되면 회사는 다시 닫히고 글과 이름표는 사라진다', () => {
    expect(companyOpenAt(startOf5 + 0.2 * (1 - startOf5))).toBe(0)
    expect(skillsTextOpacity(startOf5 + 0.2 * (1 - startOf5))).toBe(0)
    expect(roomLabelOpacity(startOf5 + 0.2 * (1 - startOf5))).toBe(0)
  })

  it('카메라는 도시에서 회사로 다가간다', () => {
    for (const aspect of [1.6, 0.46]) expect(dist(cameraAt(startOf5, aspect))).toBeLessThan(dist(cameraAt(startOfSkills, aspect)))
  })

  it('움직임 줄이기: 회사 안 장면에서는 지금 회사가 한가운데 오는 곳으로', () => {
    const middle = (i: number) => atSkills(0.2 + ((i + 0.5) * 0.8) / 3)
    expect(snapAt(atSkills(0.1))).toBeCloseTo(middle(0), 5)
    expect(snapAt(atSkills(0.5))).toBeCloseTo(middle(1), 5)
    expect(snapAt(atSkills(0.9))).toBeCloseTo(middle(2), 5)
  })
})

describe('장면 5: 모여서 도시가 된다', () => {
  const startOf5 = (STORY.scene1 + STORY.scene2 + STORY.scene3 + STORY.scene4 + STORY.skills) / STORY.total
  const at5 = (t: number) => startOf5 + (1 - startOf5) * t

  it('장면 5가 마지막 장면이다', () => {
    expect(sceneAt(startOf5 + 0.0001).scene).toBe(5)
    expect(sceneAt(1)).toEqual({ scene: 5, t: 1 })
  })

  it('마지막 글이 나타난다', () => {
    expect(scene4TextOpacity(at5(0.2))).toBe(0)
    expect(buildingLabelOpacity('plant', at5(0.2))).toBe(0)
    expect(scene5TextOpacity(startOf5)).toBe(0)
    expect(scene5TextOpacity(1)).toBe(1)
  })

  it('장면 4에서 끝난 것(겉벽, 공사장 3층, 짙은 연기, 밖에 선 주인공)은 그대로 남는다', () => {
    expect(shellRiseAt(1)).toBe(1)
    expect(siteFloorsAt(1)).toBe(3)
    expect(smokeAt(1)).toBe(1)
    expect(walkGoalAt(1)).toBe(1)
  })

  it('둘레 건물은 가까운 것부터 차례로 솟아난다', () => {
    expect(TOWN.map((_, i) => townPopAt(i, startOf5))).toEqual(TOWN.map(() => 0))
    expect(TOWN.map((_, i) => townPopAt(i, 1))).toEqual(TOWN.map(() => 1))
    const mid = TOWN.map((_, i) => townPopAt(i, at5(0.3)))
    for (let i = 1; i < mid.length; i++) expect(mid[i]).toBeLessThanOrEqual(mid[i - 1] + 1e-9)
  })

  it('카메라는 도시 전체로 한 번 더 물러난다', () => {
    for (const aspect of [1.6, 0.46]) expect(dist(cameraAt(1, aspect))).toBeGreaterThan(dist(cameraAt(startOf5, aspect)))
  })

  it('움직임 줄이기: 장면 4에 들어서면 장면 4 끝, 장면 5에 들어서면 맨 끝', () => {
    const startOf4 = (STORY.scene1 + STORY.scene2 + STORY.scene3) / STORY.total
    const startOfSkills = startOf4 + STORY.scene4 / STORY.total
    expect(snapAt(startOf4 + (startOfSkills - startOf4) * 0.3)).toBeCloseTo(startOfSkills, 5)
    expect(snapAt(at5(0.3))).toBe(1)
  })
})

describe('도시 배치', () => {
  it('둘레 건물 터는 가운데 네 채와도, 서로도 겹치지 않는다', () => {
    const all = [...CITY.map((b) => b.at), ...TOWN.map((b) => b.at)]
    for (let i = 0; i < all.length; i++)
      for (let j = i + 1; j < all.length; j++) expect(Math.hypot(all[i][0] - all[j][0], all[i][2] - all[j][2])).toBeGreaterThan(20)
  })
})
