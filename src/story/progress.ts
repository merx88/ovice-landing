// 스크롤 진행률 하나를 모두가 같이 읽는다: 글(투명도)과 3D(카메라·캐릭터).
// 화면을 다시 그리게(React 렌더) 하지 않고, 읽는 쪽이 매 프레임 꺼내 본다.
import { createStore } from 'zustand/vanilla'

export interface Progress {
  /** 0 맨 위 … 1 이야기 끝. */
  p: number
  /** 움직임 줄이기: 걷기·카메라 이동 없이 장면 끝 모습으로. */
  still: boolean
}

export const progress = createStore<Progress>(() => ({ p: 0, still: false }))
