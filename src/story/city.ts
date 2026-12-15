// 장면 4의 도시: 건물 네 채가 어디에 얼마나 크게 서는지. 순수 값만 둔다.
// 앱 도시 모델은 작은 모형(1층 ≈ 0.37)이라, 장면 3의 층(1층 = 3.3m)에 맞춰 크게 키운다.
import type { Vec3 } from '../ovice/scene/layout'

/** Claude 건물 겉모습을 키우는 배율: 모형 한 층 높이(≈0.37)가 직원층 한 층(3.3m)이 되게. */
export const CLAUDE_SCALE = 8.9
/** 땅 높이: 겉모습의 1층 바닥(모형 0.13)이 대표실 바닥(-3.3)에 오도록. */
export const GROUND_Y = -3.3 - 0.13 * CLAUDE_SCALE

export type BuildingName = 'claude' | 'company' | 'site' | 'plant'

export interface CityBuilding {
  name: BuildingName
  /** 모형 가운데 바닥 자리. */
  at: Vec3
  scale: number
  /** 이름표 높이(땅에서, m). */
  labelHeight: number
}

/** 2×2로: 앞줄 Claude 건물·공사장, 뒷줄 도구 회사·발전소. 앞이 +z. */
export const CITY: readonly CityBuilding[] = [
  { name: 'claude', at: [1.3, GROUND_Y, 0.85], scale: CLAUDE_SCALE, labelHeight: 1.37 * CLAUDE_SCALE + 3 },
  { name: 'company', at: [1.3, GROUND_Y, -24], scale: 5.6, labelHeight: 1.43 * 5.6 + 3 },
  { name: 'site', at: [27, GROUND_Y, 0.85], scale: 5.2, labelHeight: 1.9 * 5.2 + 3 },
  // 발전소 모형은 앱에서 새로 만든 것(폭 약 10.7, 높이 약 6.7)이라 작게 줄여 다른 건물과 맞춘다.
  { name: 'plant', at: [27, GROUND_Y, -24], scale: 1.6, labelHeight: 6.7 * 1.6 + 2 },
]

/** 둘레 건물 모형 이름(앱 `buildings/`): 도구 회사들과 프로젝트 사무실들. */
export type TownModel = 'company1' | 'company3' | 'company4' | 'office1' | 'office2' | 'office3' | 'office4' | 'office5' | 'office6' | 'office8'

export interface TownBuilding {
  model: TownModel
  at: Vec3
  scale: number
  /** 앞에서 볼 때 돌린 정도(라디안). */
  turn: number
}

/** 터 사이 간격(m). 가운데 네 채(x 1.3·27, z 0.85·-24)와 같은 격자. */
const STEP_X = 25.7
const STEP_Z = 24.85
const COLS = [-24.4, 1.3, 27, 52.7]
const ROWS = [25.7, 0.85, -24, -48.85]
/** 격자 가운데(가운데 네 채의 한가운데). */
export const TOWN_MIDDLE: Vec3 = [14.15, GROUND_Y, -11.6]

const MODELS: readonly { model: TownModel; scale: number }[] = [
  { model: 'office4', scale: 4.6 },
  { model: 'company3', scale: 5.2 },
  { model: 'office2', scale: 5 },
  { model: 'company1', scale: 5.6 },
  { model: 'office6', scale: 4.4 },
  { model: 'office1', scale: 5.2 },
  { model: 'company4', scale: 5 },
  { model: 'office5', scale: 4.4 },
  { model: 'office3', scale: 5 },
  { model: 'office8', scale: 4.2 },
  { model: 'company3', scale: 5.2 },
  { model: 'office2', scale: 5 },
]

/**
 * 장면 5에 솟아나는 둘레 건물: 4×4 격자에서 가운데 네 채를 뺀 열두 터. 가까운 터부터 차례로.
 * 모형은 터마다 섞어 두고, 몇 채는 옆으로 돌려 거리가 단조롭지 않게.
 */
export const TOWN: readonly TownBuilding[] = COLS.flatMap((x) => ROWS.map((z) => [x, z] as const))
  .filter(([x, z]) => !CITY.some((b) => Math.abs(b.at[0] - x) < STEP_X / 2 && Math.abs(b.at[2] - z) < STEP_Z / 2))
  .sort((a, b) => Math.hypot(a[0] - TOWN_MIDDLE[0], a[1] - TOWN_MIDDLE[2]) - Math.hypot(b[0] - TOWN_MIDDLE[0], b[1] - TOWN_MIDDLE[2]) || a[0] - b[0] || a[1] - b[1])
  .map(([x, z], i) => ({ ...MODELS[i % MODELS.length], at: [x, GROUND_Y, z] as Vec3, turn: i % 3 === 2 ? Math.PI / 2 : 0 }))

/** 길: 터 사이 세로·가로 줄의 가운데(x 또는 z). */
export const ROADS = {
  x: [(COLS[0] + COLS[1]) / 2, (COLS[1] + COLS[2]) / 2, (COLS[2] + COLS[3]) / 2],
  z: [(ROWS[0] + ROWS[1]) / 2, (ROWS[1] + ROWS[2]) / 2, (ROWS[2] + ROWS[3]) / 2],
} as const
/** 도시 땅 전체 크기(장면 5). */
export const TOWN_SIZE = { width: COLS[3] - COLS[0] + STEP_X, depth: ROWS[0] - ROWS[3] + STEP_Z } as const
