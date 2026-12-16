// 스크롤 이야기: 3D 화면 하나가 화면에 붙어 있고(고정), 스크롤을 내리는 만큼
// 카메라가 물러나고 캐릭터가 움직인다. 장면마다 글이 3D 위에 나타났다 사라진다.
// 움직임 줄이기면 스크롤과 함께 미끄러지지 않고, 장면에 들어서면 그 장면의 끝 모습으로 바로 넘어간다.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { lazy, Suspense, useEffect, useRef, type CSSProperties } from 'react'
import type { Content, StoryText } from '../content'
import { ComingSoon } from './ComingSoon'
import { progress } from '../story/progress'
import { heroTextOpacity, scene2TextOpacity, scene3TextOpacity, scene4TextOpacity, scene5TextOpacity, skillCompanyAt, skillsTextOpacity, snapAt, STORY } from '../story/timeline'
import { SKILL_COMPANIES, starsLabel } from '../story/skills'
import { useStore } from 'zustand'
import { NUDGE_AFTER, nudgeWanted } from '../story/nudge'
import { useReducedMotion } from '../useReducedMotion'

gsap.registerPlugin(ScrollTrigger)

const OfficeScene = lazy(() => import('../scene/OfficeScene').then((m) => ({ default: m.OfficeScene })))

function Lines({ text, className }: { text: string; className?: string }) {
  return <span className={`whitespace-pre-line ${className ?? ''}`}>{text}</span>
}

function SceneText({ text, layerRef, id, children }: { text: StoryText; layerRef: React.Ref<HTMLDivElement>; id: string; children?: React.ReactNode }) {
  return (
    <div ref={layerRef} className="pointer-events-none absolute inset-0 z-20 opacity-0" style={{ willChange: 'opacity' } as CSSProperties}>
      <div className="mx-auto flex h-full max-w-6xl flex-col px-5 pt-[max(env(safe-area-inset-top),4.75rem)] md:justify-center md:px-10 md:pt-0">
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

/** 도구 회사 세 곳 칩: 지금 들여다보는 회사가 주황으로 켜진다(몇 번째인지 알려 주는 단계 표시). */
function CompanyChips({ content }: { content: Content }) {
  const index = useStore(progress, (s) => skillCompanyAt(s.p).index)
  const lang = content.langSwitch.hreflang === 'en' ? 'ko' : 'en'
  return (
    <ol className="mt-5 flex flex-wrap gap-2">
      {SKILL_COMPANIES.map((company, i) => {
        const on = i === index
        return (
          <li
            key={company.id}
            aria-current={on ? 'step' : undefined}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold motion-safe:transition-colors motion-safe:duration-300 md:text-sm ${on ? 'bg-accent text-white' : 'bg-bubble text-ink-soft'}`}
          >
            <span>{company.name}</span>
            <span className={`font-normal ${on ? 'text-white/85' : 'text-ink-soft/80'}`}>
              <span className="sr-only">{content.githubStars} </span>
              <span aria-hidden>★</span> {starsLabel(company.stars, lang)}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export function Story({ content }: { content: Content }) {
  const still = useReducedMotion()
  const root = useRef<HTMLElement>(null)
  const heroLayer = useRef<HTMLDivElement>(null)
  const scene2Layer = useRef<HTMLDivElement>(null)
  const scene3Layer = useRef<HTMLDivElement>(null)
  const scene4Layer = useRef<HTMLDivElement>(null)
  const skillsLayer = useRef<HTMLDivElement>(null)
  const scene5Layer = useRef<HTMLDivElement>(null)
  const nudge = useRef<HTMLDivElement>(null)
  const { hero } = content

  // 진행률 → 글 투명도. React를 다시 그리지 않고 바로 고친다.
  useEffect(() => {
    /** 글 한 겹을 칠한다. 반 넘게 흐려지면 누르기·키보드·화면 읽기에서 빠진다(inert). */
    const show = (layer: HTMLDivElement | null, a: number, clickable = false) => {
      if (!layer) return
      layer.style.opacity = String(a)
      if (clickable) layer.style.pointerEvents = a > 0.5 ? 'auto' : 'none'
      layer.inert = a < 0.5
    }
    const paint = ({ p }: { p: number }) => {
      show(heroLayer.current, heroTextOpacity(p), true)
      show(scene2Layer.current, scene2TextOpacity(p))
      show(scene3Layer.current, scene3TextOpacity(p))
      show(scene4Layer.current, scene4TextOpacity(p))
      show(skillsLayer.current, skillsTextOpacity(p))
      show(scene5Layer.current, scene5TextOpacity(p), true)
    }
    paint(progress.getState())
    return progress.subscribe(paint)
  }, [])

  // 스크롤이 멈추면 아래에 "계속 내려 보세요". 다시 스크롤하면 바로 숨는다.
  useEffect(() => {
    let timer = 0
    const set = (on: boolean) => {
      if (nudge.current) nudge.current.style.opacity = on ? '1' : '0'
    }
    const wait = () => {
      set(false)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => set(nudgeWanted(progress.getState().p)), NUDGE_AFTER)
    }
    wait()
    window.addEventListener('scroll', wait, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', wait)
    }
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
            <OfficeScene bubbles={content.bubbles} walkBubble={content.walkBubble} floorNames={content.floorNames} buildingNames={content.buildingNames} roomNames={content.skillRooms} label={content.sceneLabel} />
          </Suspense>
        </div>

        {/* 글이 3D 위에서도 읽히게: 넓은 화면은 왼쪽, 좁은 화면은 위쪽만 살짝 밝게. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[15] h-[55%] bg-gradient-to-b from-page via-page/80 to-transparent md:inset-y-0 md:right-auto md:h-auto md:w-[55%] md:bg-gradient-to-r" />

        {/* 장면 1 */}
        <div ref={heroLayer} className="absolute inset-0 z-20" style={{ willChange: 'opacity' } as CSSProperties}>
          <div className="mx-auto flex h-full max-w-6xl flex-col px-5 pt-[max(env(safe-area-inset-top),1.5rem)] md:justify-center md:px-10 md:pt-0">
            <div className="max-w-md pt-14 md:pt-0">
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

        {/* 도구 회사 안 */}
        <SceneText text={content.skills} layerRef={skillsLayer} id="skills-title">
          <CompanyChips content={content} />
        </SceneText>

        {/* 스크롤이 멈추면 뜨는 안내(꾸밈이라 화면 읽기에서는 빠진다). */}
        <div
          ref={nudge}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-[max(env(safe-area-inset-bottom),1.25rem)] z-20 flex justify-center opacity-0 motion-safe:transition-opacity motion-safe:duration-300"
        >
          <p className="flex items-center gap-1.5 rounded-full bg-page/85 px-4 py-2 text-sm font-medium text-ink shadow-[0_2px_10px_rgba(0,0,0,0.08)] backdrop-blur">
            {content.keepScrolling}
            <span className="motion-safe:animate-bounce">↓</span>
          </p>
        </div>

        {/* 장면 5: 마지막 부름 */}
        <SceneText text={content.scene5} layerRef={scene5Layer} id="scene5-title">
          <ComingSoon cta={hero.cta} platform={hero.platform} />
        </SceneText>
      </div>
    </section>
  )
}
