import { describe, expect, it } from 'vitest'
import { STOREY } from '../ovice/scene/building/shellSpec'
import { GROUND_Y } from './city'
import { createHero, HERO_PATH, HERO_STOPS, heroHidden, liftDoorsWanted, stepHero } from './hero'

const run = (state: ReturnType<typeof createHero>, goal: 'seated' | number, seconds: number, still = false) => {
  let out = stepHero(state, goal, 0, still)
  for (let t = 0; t < seconds; t += 1 / 60) out = stepHero(state, goal, 1 / 60, still)
  return out
}

describe('주인공 움직임', () => {
  it('처음엔 앉아서 타자를 친다', () => {
    const hero = createHero()
    expect(stepHero(hero, 'seated', 1 / 60, false).clip).toBe('typing')
  })

  it('가라고 하면 먼저 일어선 뒤, 가까우면 걷는다', () => {
    const hero = createHero()
    expect(stepHero(hero, 0.02, 1 / 60, false).clip).toBe('standUp')
    expect(run(hero, 0.02, 1.0).clip).toBe('walk')
  })

  it('멀리 뒤처지면 뛰어서 따라잡는다', () => {
    const hero = createHero()
    expect(run(hero, 0.5, 1.2).clip).toBe('run')
  })

  it('목표에 닿으면 멈춰 서 있다', () => {
    const hero = createHero()
    const out = run(hero, 0.2, 12)
    expect(out.clip).toBe('standIdle')
    expect(hero.distance).toBeCloseTo(HERO_PATH.length * 0.2, 1)
  })

  it('다시 앉으라고 하면 자리로 돌아가 앉는다', () => {
    const hero = createHero()
    run(hero, 0.2, 12)
    const out = run(hero, 'seated', 12)
    expect(out.clip).toBe('typing')
    expect(hero.mode).toBe('seated')
  })

  it('움직임 줄이기면 걷지 않고 바로 그 자리에 있다', () => {
    const hero = createHero()
    const out = stepHero(hero, 1, 1 / 60, true)
    expect(out.clip).toBe('standIdle')
    expect(hero.distance).toBe(HERO_PATH.length)
  })
})

describe('주인공 리프트 타기', () => {
  it('리프트 안에서는 숨고, 아래층에 내리면 다시 보인다', () => {
    const hero = createHero()
    run(hero, HERO_STOPS.staffLift, 15)
    expect(heroHidden(hero.distance)).toBe(false)
    expect(heroHidden((HERO_STOPS.staffLift + HERO_STOPS.chiefLift) / 2 * HERO_PATH.length)).toBe(true)
    const out = run(hero, HERO_STOPS.chiefFront, 15)
    expect(heroHidden(hero.distance)).toBe(false)
    expect(out.position[1]).toBeCloseTo(-STOREY, 5)
  })

  it('장면 4: 1층 앞에서 건물 밖 땅으로 걸어 나간다', () => {
    const hero = createHero()
    const out = run(hero, 1, 25)
    expect(out.position[1]).toBeCloseTo(GROUND_Y, 5)
    expect(out.position[2]).toBeGreaterThan(6)
  })

  it('리프트 문: 다가가면 직원층 문이 열리고, 내릴 때 1층 문이 열린다', () => {
    const L = HERO_PATH.length
    expect(liftDoorsWanted(0)).toEqual({ staff: 0, chief: 0 })
    expect(liftDoorsWanted(HERO_STOPS.staffLift * L).staff).toBe(1)
    expect(liftDoorsWanted(HERO_STOPS.chiefLift * L).chief).toBe(1)
    expect(liftDoorsWanted(L)).toEqual({ staff: 0, chief: 0 })
  })
})

describe('주인공 따라잡기', () => {
  it('스크롤을 한 번에 끝까지 내려도 몇 초 안에 따라온다(말풍선이 뒤에 남지 않게)', () => {
    const hero = createHero()
    run(hero, 1, 7)
    expect(hero.distance).toBeCloseTo(HERO_PATH.length, 1)
  })
})
