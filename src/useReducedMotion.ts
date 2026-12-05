import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'
/** 개발 중에만: 주소 끝에 `?still`을 붙이면 움직임 줄이기를 켠 것처럼 본다(눈으로 확인용). */
const FORCED = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('still')

/** 움직임 줄이기 설정을 계속 따라간다: 보는 도중 바꿔도 바로 반영된다. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => FORCED || (typeof window !== 'undefined' && window.matchMedia?.(QUERY).matches === true))
  useEffect(() => {
    if (FORCED) return
    const mq = window.matchMedia?.(QUERY)
    if (!mq) return
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}
