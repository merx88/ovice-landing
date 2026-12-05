import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// 테스트마다 그린 화면을 치운다(전역 모드가 아니라 저절로 치워지지 않는다).
afterEach(() => cleanup())

// jsdom에는 matchMedia가 없다: 스크롤 움직임(GSAP)과 움직임 줄이기 확인이 부를 수 있게 늘 "아니요"로 답하는 것을 둔다.
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList
}
