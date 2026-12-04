// 스크롤 이야기: 3D 화면 하나가 화면에 붙어 있고(고정), 스크롤을 내리는 만큼
// 카메라가 물러나고 캐릭터가 움직인다. 장면마다 글이 3D 위에 나타났다 사라진다.
// 움직임 줄이기면 스크롤과 함께 미끄러지지 않고, 장면에 들어서면 그 장면의 끝 모습으로 바로 넘어간다.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { lazy, Suspense, useEffect, useRef, type CSSProperties } from 'react'
import type { Content, StoryText } from '../content'
import { progress } from '../story/progress'
import { heroTextOpacity, scene2TextOpacity, scene3TextOpacity, scene4TextOpacity, scene5TextOpacity, snapAt, STORY } from '../story/timeline'
import { useReducedMotion } from '../useReducedMotion'

gsap.registerPlugin(ScrollTrigger)

const OfficeScene = lazy(() => import('../scene/OfficeScene').then((m) => ({ default: m.OfficeScene })))

function Lines({ text, className }: { text: string; className?: string }) {
  return <span className={`whitespace-pre-line ${className ?? ''}`}>{text}</span>
}

/** 내려받기 자리: 앱이 아직 안 나와서 누를 수 없는 "곧 나와요"와 지원 운영체제. */
function ComingSoon({ cta, platform }: { cta: string; platform: string }) {
  return (
    <div className="mt-7 flex items-center gap-3">
      <button
        type="button"
        aria-disabled="true"
        className="inline-flex min-h-12 cursor-default items-center rounded-full bg-accent px-6 text-[16px] font-semibold text-accent-ink"
      >
        {cta}
      </button>
      <span className="text-sm text-ink-soft">{platform}</span>
    </div>
  )
}

function SceneText({ text, layerRef, id, children }: { text: StoryText; layerRef: React.Ref<HTMLDivElement>; id: string; children?: React.ReactNode }) {
  return (
    <div ref={layerRef} className="pointer-events-none absolute inset-0 opacity-0" style={{ willChange: 'opacity' } as CSSProperties}>
      <div className="mx-auto flex h-full max-w-6xl flex-col px-5 pt-[max(env(safe-area-inset-top),2.5rem)] md:justify-center md:px-10 md:pt-0">
        <div className="max-w-md">
          <p className="text-[15px] font-medium text-ink-soft">{text.eyebrow}</p>
          <h2 id={id} className="mt-2 font-display text-[44px] leading-[1.05] font-semibold tracking-[-0.01em] md:text-[64px]">
            <Lines text={text.title} />
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-soft md:text-xl">
            <Lines text={text.description} />
          </p>
          {children}
        </div>
      </div>
    </div>
  )
}

export function Story({ content }: { content: Content }) {
  const still = useReducedMotion()
  const root = useRef<HTMLElement>(null)
  const heroLayer = useRef<HTMLDivElement>(null)
  const scene2Layer = useRef<HTMLDivElement>(null)
  const scene3Layer = useRef<HTMLDivElement>(null)
  const scene4Layer = useRef<HTMLDivElement>(null)
  const scene5Layer = useRef<HTMLDivElement>(null)
  const { hero } = content

  // 진행률 → 글 투명도. React를 다시 그리지 않고 바로 고친다.
  useEffect(() => {
    const paint = ({ p }: { p: number }) => {
      const a = heroTextOpacity(p)
      const b = scene2TextOpacity(p)
      if (heroLayer.current) {
        heroLayer.current.style.opacity = String(a)
        heroLayer.current.style.pointerEvents = a > 0.5 ? 'auto' : 'none'
      }
      if (scene2Layer.current) scene2Layer.current.style.opacity = String(b)
      if (scene3Layer.current) scene3Layer.current.style.opacity = String(scene3TextOpacity(p))
      if (scene4Layer.current) scene4Layer.current.style.opacity = String(scene4TextOpacity(p))
      const e = scene5TextOpacity(p)
      if (scene5Layer.current) {
        scene5Layer.current.style.opacity = String(e)
        scene5Layer.current.style.pointerEvents = e > 0.5 ? 'auto' : 'none'
        // 안 보일 때는 화면 읽기 프로그램·키보드도 건너뛰게.
        scene5Layer.current.inert = e < 0.5
      }
    }
    paint(progress.getState())
    return progress.subscribe(paint)
  }, [])

  // 스크롤 → 진행률.
  useEffect(() => {
    progress.setState({ still })
    const el = root.current
    if (!el) return
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: still ? false : 0.6,
      onUpdate: (self) => progress.setState({ p: still ? snapAt(self.progress) : self.progress }),
    })
    return () => trigger.kill()
  }, [still])

  return (
    <section ref={root} className="relative" style={{ height: `${(1 + STORY.total) * 100}svh` }} aria-labelledby="hero-title">
      <div className="sticky top-0 h-svh min-h-[560px] overflow-hidden">
        <div className="absolute inset-0">
          <Suspense fallback={null}>
            <OfficeScene bubbles={content.bubbles} walkBubble={content.walkBubble} floorNames={content.floorNames} buildingNames={content.buildingNames} label={content.sceneLabel} />
          </Suspense>
        </div>

        {/* 글이 3D 위에서도 읽히게: 넓은 화면은 왼쪽, 좁은 화면은 위쪽만 살짝 밝게. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-page via-page/80 to-transparent md:inset-y-0 md:right-auto md:h-auto md:w-[55%] md:bg-gradient-to-r" />

        {/* 장면 1 */}
        <div ref={heroLayer} className="absolute inset-0" style={{ willChange: 'opacity' } as CSSProperties}>
          <div className="mx-auto flex h-full max-w-6xl flex-col px-5 pt-[max(env(safe-area-inset-top),1.5rem)] md:justify-center md:px-10 md:pt-0">
            <div className="max-w-md pt-10 md:pt-0">
              <p className="text-[15px] font-medium text-ink-soft">{hero.eyebrow}</p>
              <h1 id="hero-title" className="mt-2 font-display text-[76px] leading-[0.95] font-semibold tracking-[-0.02em] md:text-[120px]">
                {hero.title}
              </h1>
              <p className="mt-4 text-lg leading-relaxed whitespace-pre-line text-ink-soft md:text-xl">{hero.description}</p>
              <ComingSoon cta={hero.cta} platform={hero.platform} />
            </div>
          </div>
          <p className="absolute inset-x-0 bottom-5 text-center text-sm text-ink-soft">{hero.scrollHint} ↓</p>
        </div>

        {/* 장면 2 */}
        <SceneText text={content.scene2} layerRef={scene2Layer} id="scene2-title" />

        {/* 장면 3 */}
        <SceneText text={content.scene3} layerRef={scene3Layer} id="scene3-title" />

        {/* 장면 4 */}
        <SceneText text={content.scene4} layerRef={scene4Layer} id="scene4-title" />

        {/* 장면 5: 마지막 부름 */}
        <SceneText text={content.scene5} layerRef={scene5Layer} id="scene5-title">
          <ComingSoon cta={hero.cta} platform={hero.platform} />
        </SceneText>
      </div>
    </section>
  )
}
