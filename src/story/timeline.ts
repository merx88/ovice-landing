// 이야기 시간표: 스크롤 진행률(0 맨 위 … 1 이야기 끝)로 지금 무엇이 보여야 하는지 정한다.
// 순수 함수만 둔다. 화면·3D는 이 값을 읽기만 한다.
import type { Vec3 } from '../ovice/scene/layout'
import type { BuildingName } from './city'
import { HERO_STOPS } from './hero'

/** 장면마다 스크롤 길이(화면 높이 몇 개만큼). 장면 1은 잠깐 머문다. */
export const STORY = { scene1: 0.5, scene2: 2.5, scene3: 2.5, scene4: 3, skills: 6, scene5: 3, total: 17.5 } as const

/**
 * 장면 번호. 4.5는 장면 4(건물 네 채)와 장면 5(도시) 사이에 끼운 '도구 회사 안' 장면(소유자 요청, 2026-12-16):
 * 번호를 밀지 않아 "장면 4 이상", "장면 5"가 예전 뜻 그대로다.
 */
export type SceneNumber = 1 | 2 | 3 | 4 | 4.5 | 5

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
  if (at <= STORY.scene1 + STORY.scene2) return { scene: 2, t: (at - STORY.scene1) / STORY.scene2 }
  const to3 = STORY.scene1 + STORY.scene2
  if (at <= to3 + STORY.scene3) return { scene: 3, t: (at - to3) / STORY.scene3 }
  const to4 = to3 + STORY.scene3
  if (at <= to4 + STORY.scene4) return { scene: 4, t: (at - to4) / STORY.scene4 }
  const toSkills = to4 + STORY.scene4
  if (at <= toSkills + STORY.skills) return { scene: 4.5, t: (at - toSkills) / STORY.skills }
  return { scene: 5, t: clamp01((at - toSkills - STORY.skills) / STORY.scene5) }
}

/** 장면 2 안에서의 위치(0…1). 장면 1이면 0, 장면 3이면 1. */
const t2 = (p: number) => {
  const s = sceneAt(p)
  return s.scene === 1 ? 0 : s.scene === 2 ? s.t : 1
}
/** 장면 3 안에서의 위치(0…1). 그 전이면 0, 그 뒤면 1. */
const t3 = (p: number) => {
  const s = sceneAt(p)
  return s.scene < 3 ? 0 : s.scene === 3 ? s.t : 1
}
/** 장면 4 안에서의 위치(0…1). 그 전이면 0, 그 뒤면 1. */
const t4 = (p: number) => {
  const s = sceneAt(p)
  return s.scene < 4 ? 0 : s.scene === 4 ? s.t : 1
}
/** 도구 회사 안 장면에서의 위치(0…1). 그 전이면 0, 그 뒤면 1. */
const tSkills = (p: number) => {
  const s = sceneAt(p)
  return s.scene < 4.5 ? 0 : s.scene === 4.5 ? s.t : 1
}
/** 장면 5 안에서의 위치(0…1). 그 전이면 0. */
const t5 = (p: number) => {
  const s = sceneAt(p)
  return s.scene === 5 ? s.t : 0
}

/** 움직임 줄이기: 스크롤과 함께 미끄러지지 않고, 장면에 들어서면 그 장면의 끝 모습으로. */
export function snapAt(p: number): number {
  const at = clamp01(p) * STORY.total
  const IN = 0.15
  if (at <= STORY.scene1 + IN) return 0
  if (at <= STORY.scene1 + STORY.scene2 + IN) return (STORY.scene1 + STORY.scene2) / STORY.total
  if (at <= STORY.scene1 + STORY.scene2 + STORY.scene3 + IN) return (STORY.scene1 + STORY.scene2 + STORY.scene3) / STORY.total
  const toSkills = STORY.scene1 + STORY.scene2 + STORY.scene3 + STORY.scene4
  if (at <= toSkills + IN) return toSkills / STORY.total
  const to5 = toSkills + STORY.skills
  if (at <= to5 + IN) {
    // 도구 회사 안: 지금 보이는 회사가 한가운데 오는 곳으로.
    const i = companyIndex((at - toSkills) / STORY.skills)
    return (toSkills + STORY.skills * (SKILLS_OPEN + (i + 0.5) * COMPANY_SPAN)) / STORY.total
  }
  return 1
}

/** 도구 회사 안 장면에서 카메라가 다가가 속이 열리기까지(장면 안 비율). 그 뒤를 회사 셋이 똑같이 나눠 쓴다. */
const SKILLS_OPEN = 0.2
const COMPANY_COUNT = 3
const COMPANY_SPAN = (1 - SKILLS_OPEN) / COMPANY_COUNT
/** 회사가 바뀔 때 층이 내려앉았다 올라오는 반쪽 길이(장면 안 비율). */
const SWAP_HALF = 0.05
const companyIndex = (t: number) => Math.min(COMPANY_COUNT - 1, Math.max(0, Math.floor((t - SKILLS_OPEN) / COMPANY_SPAN)))

/**
 * 지금 보이는 도구 회사(0 superpowers, 1 Anthropic skills, 2 ui-ux-pro-max)와 그 층이 솟은 정도(0…1).
 * 회사가 바뀌는 곳에서 층이 바닥까지 내려앉았다가 다음 회사 층으로 다시 올라온다.
 */
export function skillCompanyAt(p: number): { index: number; rise: number } {
  const t = tSkills(p)
  let near = Infinity
  for (let i = 1; i < COMPANY_COUNT; i++) near = Math.min(near, Math.abs(t - (SKILLS_OPEN + i * COMPANY_SPAN)))
  return { index: companyIndex(t), rise: smooth(0, SWAP_HALF, near) }
}

/** 첫 화면 글: 장면 2가 시작되면 서서히 사라진다. */
export const heroTextOpacity = (p: number) => 1 - smooth(0, 0.12, t2(p))

/** 장면 2 글: 캐릭터가 걷기 시작한 뒤 나타나고, 장면 3이 시작되면 사라진다. */
export const scene2TextOpacity = (p: number) => smooth(0.3, 0.45, t2(p)) - smooth(0, 0.12, t3(p))

/** 장면 3 글: 카메라가 건물 전체로 물러난 뒤 나타나고, 장면 4가 시작되면 사라진다. */
export const scene3TextOpacity = (p: number) => smooth(0.25, 0.4, t3(p)) - smooth(0, 0.12, t4(p))

/** 층 이름표(2F 직원층…): 건물이 다 보일 무렵 나타나고, 겉벽이 올라오기 시작하면 사라진다. */
export const floorLabelOpacity = (p: number) => smooth(0.3, 0.45, t3(p)) - smooth(0, 0.1, t4(p))

/** 장면 4 글: 도시가 보이기 시작할 때 나타나고, 장면 5가 시작되면 사라진다. */
export const scene4TextOpacity = (p: number) => smooth(0.25, 0.4, t4(p)) - smooth(0, 0.12, tSkills(p))

/** 도구 회사 안 장면 글: 카메라가 회사에 다가가 속이 열린 뒤 나타나고, 장면 5가 시작되면 사라진다. */
export const skillsTextOpacity = (p: number) => smooth(0.14, 0.2, tSkills(p)) - smooth(0, 0.12, t5(p))

/** 도구 회사가 열린 정도(0 겉모습 … 1 속): 다가가며 겉모습이 내려앉고 속 층이 올라온다. 장면 5에서 다시 닫힌다. */
export const companyOpenAt = (p: number) => smooth(0.06, 0.17, tSkills(p)) - smooth(0, 0.15, t5(p))

/** 스킬 방 이름표: 속이 다 열린 뒤 나타나고, 회사가 바뀌는 동안 잠깐 숨고, 장면 5가 시작되면 사라진다. */
export const roomLabelOpacity = (p: number) =>
  smooth(0.17, 0.22, tSkills(p)) * smooth(0.6, 1, skillCompanyAt(p).rise) * (1 - smooth(0, 0.1, t5(p)))

/** 장면 5 글(마지막 부름): 둘레 건물이 거의 다 솟아난 뒤. */
export const scene5TextOpacity = (p: number) => smooth(0.38, 0.52, t5(p))

/** 둘레 건물 i번째가 솟아난 정도(0 없음 … 1 다 섬, 잠깐 1을 넘었다 돌아온다). 가까운 것부터. */
export const townPopAt = (i: number, p: number) => {
  const from = 0.08 + i * 0.03
  const k = smooth(from, from + 0.12, t5(p))
  // 살짝 튀어 오르듯(마지막에 1.08까지 갔다가 1로).
  return k >= 1 ? 1 : k + Math.sin(k * Math.PI) * 0.08 * k
}

/** 길과 넓은 땅이 깔린 정도(장면 5 처음에). */
export const roadsAt = (p: number) => smooth(0.02, 0.15, t5(p))

/** Claude 건물 겉벽이 바닥에서부터 올라온 정도(0 없음 … 1 다 덮음). */
export const shellRiseAt = (p: number) => smooth(0.03, 0.3, t4(p))

/** 건물 이름표: Claude 건물 → 도구 회사 → 공사장 → 발전소 차례로. */
const LABEL_ORDER: Record<BuildingName, number> = { claude: 0, company: 1, site: 2, plant: 3 }
export const buildingLabelOpacity = (name: BuildingName, p: number) => {
  const from = 0.42 + LABEL_ORDER[name] * 0.08
  return smooth(from, from + 0.08, t4(p)) - smooth(0, 0.12, tSkills(p))
}

/** 공사장 층수: 일할수록(스크롤할수록) 1층 → 3층. */
export const siteFloorsAt = (p: number) => 1 + (t4(p) >= 0.7 ? 1 : 0) + (t4(p) >= 0.85 ? 1 : 0)

/** 발전소 연기 짙기(0 없음 … 1 짙음): 많이 쓸수록 짙어진다. */
export const smokeAt = (p: number) => smooth(0.6, 0.95, t4(p))

/** 일어서는 때와 리프트 앞에 닿는 때(장면 2 안에서). */
const RISE_AT = 0.1
const ARRIVE_AT = 0.85

/**
 * 주인공이 가야 할 곳: 앉아 있기, 또는 길의 몇 % 지점.
 * 장면 2에서는 직원층 리프트 안까지, 장면 3에서는 리프트로 내려가 1층 앞까지.
 */
export function walkGoalAt(p: number): 'seated' | number {
  const s = sceneAt(p)
  if (s.scene === 1 || (s.scene === 2 && s.t < RISE_AT)) return 'seated'
  if (s.scene === 2) return smooth(RISE_AT, ARRIVE_AT, s.t) * HERO_STOPS.staffLift
  if (s.scene === 3) return lerp(HERO_STOPS.staffLift, HERO_STOPS.chiefFront, smooth(0.1, 0.75, s.t))
  if (s.scene === 4) return lerp(HERO_STOPS.chiefFront, 1, smooth(0.08, 0.4, s.t))
  return 1
}

export interface CameraSpot {
  position: Vec3
  target: Vec3
  fov: number
}

/**
 * 카메라 자리. 넓은 화면은 주인공을 오른쪽에(왼쪽은 글 자리), 세로 화면은 아래 가운데에(위는 글 자리).
 * `floor`는 장면 2 끝: 층 전체가 보이도록 앞 오른쪽 위에서 멀리(앱의 층 보기와 같은 방향).
 * `building`은 장면 3 끝: 직원층(2F)·대표실(1F)·기억 창고(B1)가 쌓인 건물 전체를 거의 수평으로
 * (앱의 건물 보기와 같은 방향). 직원층 바닥이 높이 0이고, 아래층은 한 층(3.3m)씩 내려간다.
 */
export const CAMERAS: Record<'wide' | 'tall', { desk: CameraSpot; floor: CameraSpot; building: CameraSpot; city: CameraSpot; company: CameraSpot; town: CameraSpot }> = {
  wide: {
    desk: { position: [-1.7, 2.3, 5.0], target: [-6.9, 0.9, 0.2], fov: 32 },
    floor: { position: [14.0, 15.6, 27.2], target: [-1.1, 1.4, 0.3], fov: 28 },
    building: { position: [20.8, 3.0, 37.8], target: [-5.1, -2.3, 0], fov: 31 },
    // 장면 4 끝: 건물 네 채(2×2)가 다 보이게 앞 오른쪽 위에서. 왼쪽은 글 자리.
    city: { position: [54, 44, 84], target: [-9, -6, -8], fov: 38 },
    // 도구 회사 안 장면 끝: 지붕을 연 회사 층을 앞 오른쪽 위에서(Claude 건물 지붕에 가리지 않게). 왼쪽은 글 자리.
    company: { position: [13.1, 9.6, 0.5], target: [-2.8, -3.4, -23.7], fov: 28 },
    // 장면 5 끝: 열여섯 채가 모인 도시 전체. 왼쪽은 마지막 글 자리.
    town: { position: [96, 78, 132], target: [-20, -8, -16], fov: 38 },
  },
  tall: {
    desk: { position: [-2.9, 3.1, 6.6], target: [-5.3, 1.75, 0.6], fov: 42 },
    // 세로 화면은 옆 폭이 좁아서, 층 폭(약 17m)이 다 들어오게 훨씬 멀리서 거의 정면으로 본다.
    floor: { position: [9.5, 32, 48], target: [1.5, 5.4, 0], fov: 40 },
    building: { position: [22, 6, 62], target: [1.5, 1.0, 0], fov: 40 },
    city: { position: [44, 100, 140], target: [12, 20, -11], fov: 35 },
    // 세로 화면은 거의 위에서 내려다본다: 비스듬하면 Claude 건물 돔이 앞을 가린다.
    company: { position: [3.5, 36, 10], target: [2.0, 6.5, -23.7], fov: 42 },
    town: { position: [70, 200, 270], target: [14, 32, -12], fov: 42 },
  },
}

const between = (a: CameraSpot, b: CameraSpot, k: number): CameraSpot => ({
  position: [0, 1, 2].map((i) => lerp(a.position[i], b.position[i], k)) as unknown as Vec3,
  target: [0, 1, 2].map((i) => lerp(a.target[i], b.target[i], k)) as unknown as Vec3,
  fov: lerp(a.fov, b.fov, k),
})

export function cameraAt(p: number, aspect: number): CameraSpot {
  const set = aspect >= 1 ? CAMERAS.wide : CAMERAS.tall
  const s = sceneAt(p)
  if (s.scene === 5) {
    const k = smooth(0.02, 0.6, s.t)
    return k === 0 ? set.company : between(set.company, set.town, k)
  }
  if (s.scene === 4.5) {
    const k = smooth(0.02, 0.18, s.t)
    return k === 0 ? set.city : k === 1 ? set.company : between(set.city, set.company, k)
  }
  if (s.scene === 4) {
    const k = smooth(0.1, 0.7, s.t)
    return k === 0 ? set.building : k === 1 ? set.city : between(set.building, set.city, k)
  }
  if (s.scene === 3) {
    const k = smooth(0.05, 0.6, s.t)
    return k === 0 ? set.floor : k === 1 ? set.building : between(set.floor, set.building, k)
  }
  const k = smooth(0.05, 0.95, t2(p))
  if (k === 0) return set.desk
  if (k === 1) return set.floor
  return between(set.desk, set.floor, k)
}
