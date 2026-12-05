// "오는 중" 표시: 주인공이 한참 뒤처지면 동그란 얼굴이 주인공 쪽을 가리킨다(게임의 화면 밖 표시처럼).
// 꾸밈이라 화면 읽기에서는 빠진다. 자리는 3D가 매 프레임 정하고(`heroMarker`), 여기서는 React를
// 다시 그리지 않고 바로 옮긴다.
import { useEffect, useRef } from 'react'
import { heroMarker, type HeroMarkerState } from '../story/marker'

export function HeroMarker() {
  const box = useRef<HTMLDivElement>(null)
  const arrow = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const paint = (s: HeroMarkerState) => {
      if (!box.current || !arrow.current) return
      box.current.style.opacity = s.shown ? '1' : '0'
      box.current.style.transform = `translate(${s.x}px, ${s.y}px) translate(-50%, -50%)`
      arrow.current.style.transform = `rotate(${s.angle}rad)`
    }
    paint(heroMarker.getState())
    return heroMarker.subscribe(paint)
  }, [])

  return (
    <div
      ref={box}
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-[16] opacity-0 motion-safe:transition-opacity motion-safe:duration-200"
      style={{ willChange: 'transform' }}
    >
      {/* 화살표: 동그라미 둘레를 돌며 주인공 쪽을 가리킨다. */}
      <div ref={arrow} className="absolute inset-0">
        <div className="absolute top-1/2 -right-[11px] h-0 w-0 -translate-y-1/2 border-y-[8px] border-l-[11px] border-y-transparent border-l-accent" />
      </div>
      <div className="relative h-12 w-12 overflow-hidden rounded-full border-[3px] border-accent bg-white shadow-[0_4px_14px_rgba(0,0,0,0.18)]">
        <img src={`${import.meta.env.BASE_URL}hero-face.webp`} alt="" width={160} height={160} className="h-full w-full object-cover" draggable={false} />
      </div>
    </div>
  )
}
