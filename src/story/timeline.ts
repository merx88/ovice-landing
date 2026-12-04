// 이야기 시간표: 스크롤 진행률(0 맨 위 … 1 이야기 끝)로 지금 무엇이 보여야 하는지 정한다.
// 순수 함수만 둔다. 화면·3D는 이 값을 읽기만 한다.
import type { Vec3 } from '../ovice/scene/layout'

/** 장면마다 스크롤 길이(화면 높이 몇 개만큼). 장면 1은 잠깐 머문다. */
export const STORY = { scene1: 0.5, scene2: 2.5, total: 3 } as const

export type SceneNumber = 1 | 2

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
/** a…b 사이에서 0→1로 부드럽게. */
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** 진행률이 어느 장면의 몇 % 지점인지. */
export function sceneAt(p: number): { scene: SceneNumber; t: number } {
  const at = clamp01(p) * STORY.total
  if (at <= STORY.scene1) return { scene: 1, t: at / STORY.scene1 }
  return { scene: 2, t: clamp01((at - STORY.scene1) / STORY.scene2) }
}

/** 장면 2 안에서의 위치(0…1). 장면 1이면 0. */
const t2 = (p: number) => {
  const s = sceneAt(p)
  return s.scene === 2 ? s.t : 0
}

/** 첫 화면 글: 장면 2가 시작되면 서서히 사라진다. */
export const heroTextOpacity = (p: number) => 1 - smooth(0, 0.12, t2(p))

/** 장면 2 글: 캐릭터가 걷기 시작한 뒤 나타난다. */
export const scene2TextOpacity = (p: number) => smooth(0.3, 0.45, t2(p))

/** 일어서는 때와 리프트 앞에 닿는 때(장면 2 안에서). */
const RISE_AT = 0.1
const ARRIVE_AT = 0.85

/** 주인공이 가야 할 곳: 앉아 있기, 또는 길의 몇 % 지점. */
export function walkGoalAt(p: number): 'seated' | number {
  const t = t2(p)
  if (t < RISE_AT) return 'seated'
  return smooth(RISE_AT, ARRIVE_AT, t)
}

/** 리프트 문이 열린 정도: 주인공이 리프트에 다가갈 때 열린다. */
export const liftOpenAt = (p: number) => smooth(0.6, 0.75, t2(p))

export interface CameraSpot {
  position: Vec3
  target: Vec3
  fov: number
}

/**
 * 카메라 자리. 넓은 화면은 주인공을 오른쪽에(왼쪽은 글 자리), 세로 화면은 아래 가운데에(위는 글 자리).
 * `floor`는 장면 2 끝: 층 전체가 보이도록 앞 오른쪽 위에서 멀리(앱의 층 보기와 같은 방향).
 */
export const CAMERAS: Record<'wide' | 'tall', { desk: CameraSpot; floor: CameraSpot }> = {
  wide: {
    desk: { position: [-1.7, 2.3, 5.0], target: [-6.9, 0.9, 0.2], fov: 32 },
    floor: { position: [14.0, 15.6, 27.2], target: [-1.1, 1.4, 0.3], fov: 28 },
  },
  tall: {
    desk: { position: [-2.9, 3.1, 6.6], target: [-5.3, 1.75, 0.6], fov: 42 },
    // 세로 화면은 옆 폭이 좁아서, 층 폭(약 17m)이 다 들어오게 훨씬 멀리서 거의 정면으로 본다.
    floor: { position: [9.5, 32, 48], target: [1.5, 5.4, 0], fov: 40 },
  },
}

export function cameraAt(p: number, aspect: number): CameraSpot {
  const set = aspect >= 1 ? CAMERAS.wide : CAMERAS.tall
  const k = smooth(0.05, 0.95, t2(p))
  if (k === 0) return set.desk
  const { desk, floor } = set
  return {
    position: [0, 1, 2].map((i) => lerp(desk.position[i], floor.position[i], k)) as unknown as Vec3,
    target: [0, 1, 2].map((i) => lerp(desk.target[i], floor.target[i], k)) as unknown as Vec3,
    fov: lerp(desk.fov, floor.fov, k),
  }
}
