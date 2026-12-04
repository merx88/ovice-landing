// 장면 1: 큰 ovice 제목과 일하는 캐릭터.
// 3D 화면은 뒤에 꽉 차게 깔리고, 글은 왼쪽(좁은 화면에서는 위)에 얹힌다.
import { lazy, Suspense } from 'react'
import type { Content } from '../content'
import { useReducedMotion } from '../useReducedMotion'

const OfficeScene = lazy(() => import('../scene/OfficeScene').then((m) => ({ default: m.OfficeScene })))

export function Hero({ content }: { content: Content }) {
  const still = useReducedMotion()
  const { hero } = content
  return (
    <section className="relative h-svh min-h-[560px] overflow-hidden" aria-labelledby="hero-title">
      <div className="absolute inset-0">
        <Suspense fallback={null}>
          <OfficeScene bubbles={content.bubbles} label={content.sceneLabel} still={still} />
        </Suspense>
      </div>

      {/* 좁은 화면에서 글이 3D 위에서도 읽히게 위쪽만 살짝 밝게 깐다. 넓은 화면에서는 왼쪽. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-page via-page/80 to-transparent md:inset-y-0 md:right-auto md:h-auto md:w-[55%] md:bg-gradient-to-r" />

      <div className="pointer-events-none relative mx-auto flex h-full max-w-6xl flex-col px-5 pt-[max(env(safe-area-inset-top),1.5rem)] md:justify-center md:px-10 md:pt-0">
        <div className="pointer-events-auto max-w-md pt-10 md:pt-0">
          <p className="text-[15px] font-medium text-ink-soft">{hero.eyebrow}</p>
          <h1 id="hero-title" className="mt-2 font-display text-[76px] leading-[0.95] font-semibold tracking-[-0.02em] md:text-[120px]">
            {hero.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed whitespace-pre-line text-ink-soft md:text-xl">{hero.description}</p>
          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              aria-disabled="true"
              className="inline-flex min-h-12 cursor-default items-center rounded-full bg-accent px-6 text-[16px] font-semibold text-accent-ink"
            >
              {hero.cta}
            </button>
            <span className="text-sm text-ink-soft">{hero.platform}</span>
          </div>
        </div>
      </div>

      <p className="pointer-events-none absolute inset-x-0 bottom-5 text-center text-sm text-ink-soft">{hero.scrollHint} ↓</p>
    </section>
  )
}
