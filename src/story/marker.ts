// 주인공 "오는 중" 표시: 스크롤을 빨리 내려 주인공이 한참 뒤처지면, 게임처럼
// 동그란 얼굴 표시가 주인공 쪽을 가리킨다. 화면 안이면 머리 위에, 화면 밖이면 화면 끝에 붙어 화살표로.
// 순수 계산만 둔다. 3D가 매 프레임 값을 넣고, 화면 쪽(HeroMarker)이 읽어 그린다.
import { createStore } from 'zustand/vanilla'

/** 목표보다 이만큼(m) 넘게 뒤처지면 보인다. */
export const LAG_FROM = 4
/** 따라잡아 이만큼(m) 안으로 들어오면 사라진다(깜빡임 막기). */
export const LAG_UNTIL = 1.5

/** 지금 보여야 하는지: 보이던 중이면 더 가까워질 때까지 계속 보인다. */
export function lagShown(lag: number, shownBefore: boolean): boolean {
  return shownBefore ? lag > LAG_UNTIL : lag > LAG_FROM
}

export interface MarkerSpot {
  /** 표시 가운데(화면 px). */
  x: number
  y: number
  /** 화살표 방향(라디안, 0 = 오른쪽, π/2 = 아래). */
  angle: number
  /** 주인공이 화면 안에 있는지(머리 위에 뜸). */
  onScreen: boolean
}

/**
 * 주인공 머리 위 점의 화면 위치로 표시 자리를 정한다.
 * `ndcX`, `ndcY`는 -1…1(three의 project 결과), `behind`는 카메라 뒤쪽인지.
 * `edge`는 화면 끝에서 띄울 거리(px).
 */
export function markerSpot(ndcX: number, ndcY: number, behind: boolean, width: number, height: number, edge: number): MarkerSpot {
  const x = ((ndcX + 1) / 2) * width
  const y = ((1 - ndcY) / 2) * height
  const inside = !behind && x >= edge && x <= width - edge && y >= edge && y <= height - edge
  if (inside) return { x, y, angle: Math.PI / 2, onScreen: true }

  // 화면 가운데에서 주인공 쪽으로 선을 긋고, 화면 끝(띄운 만큼 안쪽)에서 멈춘다.
  const cx = width / 2
  const cy = height / 2
  let dx = x - cx
  let dy = y - cy
  // 카메라 뒤에 있으면 project 결과가 뒤집혀 나온다.
  if (behind) {
    dx = -dx
    dy = -dy
  }
  if (dx === 0 && dy === 0) dy = 1
  const halfW = Math.max(1, cx - edge)
  const halfH = Math.max(1, cy - edge)
  const k = Math.min(halfW / Math.abs(dx || 1e-9), halfH / Math.abs(dy || 1e-9))
  return { x: cx + dx * k, y: cy + dy * k, angle: Math.atan2(dy, dx), onScreen: false }
}

export interface HeroMarkerState extends MarkerSpot {
  shown: boolean
}

export const heroMarker = createStore<HeroMarkerState>(() => ({ shown: false, x: 0, y: 0, angle: Math.PI / 2, onScreen: true }))
