// 주인공(하얀 후드티)의 움직임: 스크롤이 정한 목표를 따라간다.
// 스크롤을 빨리 내려도 순간이동하지 않고, 일어서기 → 걷기 → 멈추기 순서를 지킨다.
// 거꾸로 올리면 걸어 돌아가 다시 앉는다. 순수 계산만 하고, 그리기는 하지 않는다.
import type { ClipName } from '../ovice/character/clips'
import { RUN_SPEED } from '../ovice/character/clips/run'
import { WALK_SPEED } from '../ovice/character/clips/walk'
import { measurePath, roundCorners, samplePath, type PathSample } from '../ovice/character/path'
import { LIFT_DOOR, LIFT_SPOT, STOREY } from '../ovice/scene/building/shellSpec'
import { STAFF_FLOOR } from '../ovice/scene/floors/staff'
import type { Vec3 } from '../ovice/scene/layout'
import { CLAUDE_SCALE, GROUND_Y } from './city'

export const HERO_DESK = 'desk3'
const seat = STAFF_FLOOR.places[HERO_DESK]
if (!seat?.from) throw new Error('주인공 자리를 찾을 수 없어요')
/** 앉은 자리(엉덩이)와, 일어서면 서는 자리(의자 옆). */
export const HERO_SEAT = { at: seat.at, facing: seat.facing, from: seat.from }

/** 직원층: 의자 옆 → 책상 줄 사이 통로 → 오른쪽 끝 → 리프트 앞 → 리프트 안. */
const AISLE_Z = -0.8
const STAFF_WAY = roundCorners(
  [seat.from, [seat.from[0], 0, AISLE_Z], [6.2, 0, AISLE_Z], [7.9, 0, -1.9], LIFT_DOOR, LIFT_SPOT.position],
  0.5,
)
/** 1층(대표실, 한 층 아래): 리프트 안 → 리프트 앞 → 방 앞쪽 가장자리로 걸어 나온다. */
const down = (p: Vec3): Vec3 => [p[0], p[1] - STOREY, p[2]]
const CHIEF_WAY = roundCorners([down(LIFT_SPOT.position), down(LIFT_DOOR), [5.6, -STOREY, 0.6], [3.4, -STOREY, 3.2]], 0.5)
/**
 * 장면 4: 1층 앞에서 건물 한가운데 정문으로 나가 계단을 내려와 건물 앞 땅에 선다.
 * 정문은 Claude 건물 겉모습의 앞 가운데(x 1.3), 계단은 그 앞(모형 앞면 0.4 → 땅까지).
 */
const DOOR_X = 1.3
const OUT_WAY = roundCorners(
  [CHIEF_WAY[CHIEF_WAY.length - 1], [DOOR_X, -STOREY, 3.6], [DOOR_X, -STOREY, 0.85 + 0.42 * CLAUDE_SCALE], [DOOR_X, GROUND_Y, 0.85 + 0.62 * CLAUDE_SCALE], [DOOR_X + 1.2, GROUND_Y, 8.6]],
  0.4,
)
/** 길 하나로 잇는다: 리프트 안에서 곧장 아래로 내려가는 한 토막이 사이에 낀다. */
export const HERO_PATH = measurePath([...STAFF_WAY, ...CHIEF_WAY, ...OUT_WAY.slice(1)])

const lengthOf = (points: readonly Vec3[]) => measurePath(points).length
/** 길 위 멈춤 자리(전체의 몇 %): 직원층 리프트 안, 1층 리프트 안, 1층 앞쪽(장면 3 끝). */
export const HERO_STOPS = {
  staffLift: lengthOf(STAFF_WAY) / HERO_PATH.length,
  chiefLift: (lengthOf(STAFF_WAY) + STOREY) / HERO_PATH.length,
  chiefFront: (lengthOf(STAFF_WAY) + STOREY + lengthOf(CHIEF_WAY)) / HERO_PATH.length,
} as const
/** 리프트 문에서 리프트 안까지 거리. */
const DOOR_TO_SPOT = Math.abs(LIFT_DOOR[2] - LIFT_SPOT.position[2])

/** 리프트 안(내려가는 중)이면 숨긴다. */
export function heroHidden(distance: number): boolean {
  const L = HERO_PATH.length
  return distance > HERO_STOPS.staffLift * L + 0.05 && distance < HERO_STOPS.chiefLift * L - 0.05
}

/** 주인공이 길 위 어디 있느냐에 따라 열려 있어야 할 리프트 문(0 닫힘, 1 열림). */
export function liftDoorsWanted(distance: number): { staff: 0 | 1; chief: 0 | 1 } {
  const L = HERO_PATH.length
  const staffIn = HERO_STOPS.staffLift * L
  const chiefIn = HERO_STOPS.chiefLift * L
  return {
    staff: distance > staffIn - DOOR_TO_SPOT - 2.2 && distance < staffIn + 0.3 ? 1 : 0,
    chief: distance > chiefIn - 0.6 && distance < chiefIn + DOOR_TO_SPOT + 1.4 ? 1 : 0,
  }
}

/** 일어서기·앉기 동작 길이(초)와, 그중 몸이 의자에서 옆으로 옮겨 가는 시간. */
const SETTLE_CLIP = 0.9
const SETTLE_MOVE = 0.3
/** 따라가는 빠르기: 남은 거리에 비례하되 이 안에서(m/s). 천천히 스크롤하면 걷는 빠르기, 확 내리면 뛰듯이 따라잡는다. */
const CHASE_GAIN = 2.2
const MAX_SPEED = 16
/** 다리가 이보다 빨리 움직이면 어색하다: 걷는 동작은 이 배까지만 빠르게. */
const MAX_LEG = 3.2
/** 이보다 빠르면 걷지 않고 뛴다(m/s). */
const RUN_FROM = 3.4
const STOP_WITHIN = 0.02
const TURN_RATE = 9

export type HeroMode = 'seated' | 'rising' | 'moving' | 'sitting'

export interface HeroState {
  mode: HeroMode
  /** 지금 하는 일어서기·앉기가 몇 초째인지. */
  timer: number
  /** 길 위 어디쯤인지(m). */
  distance: number
  facing: number
  position: [number, number, number]
}

export interface HeroFrame {
  position: [number, number, number]
  facing: number
  clip: ClipName
  clipSpeed: number
}

export function createHero(): HeroState {
  return { mode: 'seated', timer: 0, distance: 0, facing: HERO_SEAT.facing, position: [...HERO_SEAT.at] }
}

const sample: PathSample = { position: [0, 0, 0], heading: 0 }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const mix = (a: Vec3, b: Vec3, t: number, into: [number, number, number]) => {
  for (let i = 0; i < 3; i++) into[i] = a[i] + (b[i] - a[i]) * t
}

/** 한 프레임 나아간다. `goal`은 앉기, 또는 길의 몇 % 지점(0…1). */
export function stepHero(state: HeroState, goal: 'seated' | number, dt: number, still: boolean): HeroFrame {
  const target = goal === 'seated' ? 0 : goal * HERO_PATH.length

  if (still) {
    // 움직임 줄이기: 걷는 과정 없이 그 자리에.
    if (goal === 'seated') {
      Object.assign(state, createHero())
      return { position: state.position, facing: state.facing, clip: 'typing', clipSpeed: 1 }
    }
    state.mode = 'moving'
    state.distance = target
    samplePath(HERO_PATH, target, sample)
    state.position = [...sample.position]
    state.facing = sample.heading
    return { position: state.position, facing: state.facing, clip: 'standIdle', clipSpeed: 1 }
  }

  switch (state.mode) {
    case 'seated': {
      if (goal === 'seated') return { position: state.position, facing: state.facing, clip: 'typing', clipSpeed: 1 }
      state.mode = 'rising'
      state.timer = 0
      return stepHero(state, goal, dt, still)
    }
    case 'rising': {
      state.timer += dt
      mix(HERO_SEAT.at, HERO_SEAT.from, Math.min(1, state.timer / SETTLE_MOVE), state.position)
      if (state.timer >= SETTLE_CLIP) {
        state.mode = 'moving'
        state.distance = 0
      }
      return { position: state.position, facing: state.facing, clip: 'standUp', clipSpeed: 1 }
    }
    case 'sitting': {
      state.timer += dt
      mix(HERO_SEAT.from, HERO_SEAT.at, Math.min(1, state.timer / SETTLE_MOVE), state.position)
      state.facing = wrap(state.facing + wrap(HERO_SEAT.facing - state.facing) * Math.min(1, dt * TURN_RATE * 2))
      if (state.timer >= SETTLE_CLIP) {
        state.mode = 'seated'
        state.facing = HERO_SEAT.facing
        return { position: state.position, facing: state.facing, clip: 'typing', clipSpeed: 1 }
      }
      return { position: state.position, facing: state.facing, clip: 'sitDown', clipSpeed: 1 }
    }
    case 'moving': {
      const gap = target - state.distance
      if (Math.abs(gap) <= STOP_WITHIN) {
        state.distance = target
        samplePath(HERO_PATH, state.distance, sample)
        state.position = [...sample.position]
        if (goal === 'seated') {
          state.mode = 'sitting'
          state.timer = 0
          return stepHero(state, goal, 0, still)
        }
        return { position: state.position, facing: state.facing, clip: 'standIdle', clipSpeed: 1 }
      }
      const speed = Math.min(MAX_SPEED, Math.abs(gap) * CHASE_GAIN + 0.4)
      const step = Math.min(Math.abs(gap), speed * dt) * Math.sign(gap)
      state.distance += step
      samplePath(HERO_PATH, state.distance, sample)
      state.position = [...sample.position]
      // 앞으로 가면 길 방향을, 되돌아가면 반대 방향을 본다.
      const want = gap > 0 ? sample.heading : sample.heading + Math.PI
      state.facing = wrap(state.facing + wrap(want - state.facing) * Math.min(1, dt * TURN_RATE))
      // 많이 뒤처지면 뛰어서 따라잡는다.
      if (speed > RUN_FROM) return { position: state.position, facing: state.facing, clip: 'run', clipSpeed: Math.min(MAX_LEG, speed / RUN_SPEED) }
      return { position: state.position, facing: state.facing, clip: 'walk', clipSpeed: Math.min(MAX_LEG, Math.max(0.8, speed / WALK_SPEED)) }
    }
  }
}
