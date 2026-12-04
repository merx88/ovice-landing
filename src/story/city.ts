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
  { name: 'claude', at: [1.3, GROUND_Y, 0.85], scale: CLAUDE_SCALE, labelHeight: 1.1 * CLAUDE_SCALE + 1.5 },
  { name: 'company', at: [1.3, GROUND_Y, -24], scale: 5.6, labelHeight: 1.43 * 5.6 + 1.5 },
  { name: 'site', at: [27, GROUND_Y, 0.85], scale: 5.2, labelHeight: 1.9 * 5.2 + 1.5 },
  { name: 'plant', at: [27, GROUND_Y, -24], scale: 6.4, labelHeight: 1.4 * 6.4 + 3.5 },
]
