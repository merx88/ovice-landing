// 이야기의 3D: Claude 건물 직원층. 스크롤 진행률을 매 프레임 읽어
// 카메라를 옮기고(장면 1 책상 앞 → 장면 2 층 전체), 주인공을 움직인다(일하기 → 일어나 리프트로).
// 3D 재료는 ovice 앱에서 그대로 가져온 것(`src/ovice/`)을 쓰고, 여기서는 놓고 움직이기만 한다.
import { Html } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef, useState } from 'react'
import { NeutralToneMapping, type Group } from 'three'
import { useStore } from 'zustand'
import { Character, type CharacterPlacement } from '../ovice/character/Character'
import type { ClipName } from '../ovice/character/clips'
import type { OutfitName } from '../ovice/character/outfits'
import { Lighting } from '../ovice/scene/Lighting'
import { FloorBody } from '../ovice/scene/building/Floor'
import { FloorContent } from '../ovice/scene/building/FloorScene'
import { STAFF_FLOOR } from '../ovice/scene/floors/staff'
import type { Vec3 } from '../ovice/scene/layout'
import { createHero, HERO_PATH, stepHero } from '../story/hero'
import { progress } from '../story/progress'
import { cameraAt, liftOpenAt, walkGoalAt, type CameraSpot } from '../story/timeline'

/** 같은 층에서 같이 일하는 직원들: 대화 하나에 직원 한 명. */
const OTHERS: readonly { desk: string; clip: ClipName; outfit: OutfitName }[] = [
  { desk: 'desk1', clip: 'think', outfit: 'amber' },
  { desk: 'desk2', clip: 'typing', outfit: 'sage' },
  { desk: 'desk4', clip: 'typing', outfit: 'lavender' },
]

function placeOf(name: string) {
  const place = STAFF_FLOOR.places[name]
  if (!place) throw new Error(`직원층에 ${name} 자리가 없어요`)
  return place
}

/** 카메라: 진행률과 화면 비율로 자리를 정한다. 바뀔 때만 다시 그린다. */
function StoryCamera() {
  const camera = useThree((state) => state.camera)
  const invalidate = useThree((state) => state.invalidate)
  const size = useThree((state) => state.size)
  const last = useRef<CameraSpot | null>(null)
  const override = useRef<CameraSpot | null>(null)

  useEffect(() => {
    if (!import.meta.env.DEV) return
    // 개발 중에만: 콘솔에서 카메라 자리를 바꿔 보며 맞춘다. 인자 없이 부르면 원래대로.
    ;(window as unknown as { __cam: (p?: Vec3, t?: Vec3, fov?: number) => void }).__cam = (p, t, fov = 30) => {
      override.current = p && t ? { position: p, target: t, fov } : null
      invalidate()
    }
  }, [invalidate])

  useEffect(() => progress.subscribe(() => invalidate()), [invalidate])

  useFrame(() => {
    const spot = override.current ?? cameraAt(progress.getState().p, size.width / Math.max(1, size.height))
    if (spot === last.current) return
    last.current = spot
    camera.position.set(...spot.position)
    camera.lookAt(...spot.target)
    if ('fov' in camera && camera.fov !== spot.fov) {
      camera.fov = spot.fov
      camera.updateProjectionMatrix()
    }
  }, -2)
  return null
}

function Desk({ desk, clip, outfit }: { desk: string; clip: ClipName; outfit: OutfitName }) {
  const place = placeOf(desk)
  const placement = useRef<CharacterPlacement>({ position: [...place.at], facing: place.facing }).current
  return (
    <Character clip={clip} placement={placement} lookTarget={null} outfit={outfit} ownsCup={false} badge="hidden" holdingFile={false} onClipFinished={() => {}} />
  )
}

/** 머리 위 말풍선. 앉아 있으면 하는 일이 몇 초마다 바뀌고, 걸을 때는 한마디만. */
function Bubble({ lines, walking, still }: { lines: readonly string[]; walking: string | null; still: boolean }) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (still || walking) return
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % lines.length), 2800)
    return () => window.clearInterval(timer)
  }, [lines, still, walking])
  const text = walking ?? lines[index]
  return (
    <Html position={[0.05, 1.62, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <div className="relative whitespace-nowrap rounded-2xl bg-bubble px-3.5 py-2 text-[15px] font-medium text-ink shadow-[0_6px_20px_rgba(0,0,0,0.10)]">
        <span className="inline-flex items-center gap-2">
          {text}
          {walking ? null : (
            <span aria-hidden className="inline-flex gap-0.5">
              <i className="size-1 rounded-full bg-ink-soft motion-safe:animate-pulse" />
              <i className="size-1 rounded-full bg-ink-soft motion-safe:animate-pulse [animation-delay:150ms]" />
              <i className="size-1 rounded-full bg-ink-soft motion-safe:animate-pulse [animation-delay:300ms]" />
            </span>
          )}
        </span>
        <span aria-hidden className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-bubble" />
      </div>
    </Html>
  )
}

/** 주인공: 스크롤이 정한 목표를 따라 일어나 걷고, 되돌리면 돌아와 앉는다. */
function Hero({ bubbles, walkBubble }: { bubbles: readonly string[]; walkBubble: string }) {
  const invalidate = useThree((state) => state.invalidate)
  const still = useStore(progress, (s) => s.still)
  const hero = useRef(createHero()).current
  const placement = useRef<CharacterPlacement>({ position: [...hero.position], facing: hero.facing }).current
  const bubbleAt = useRef<Group>(null)
  const [clip, setClip] = useState<ClipName>('typing')
  const [clipSpeed, setClipSpeed] = useState(1)
  const [mode, setMode] = useState(hero.mode)
  /** 리프트 가까이 가면 말풍선을 내린다(리프트에 타는 중, 그리고 화면 끝에서 잘리지 않게). */
  const [nearLift, setNearLift] = useState(false)

  useFrame((_, dt) => {
    const frame = stepHero(hero, walkGoalAt(progress.getState().p), Math.min(dt, 0.1), still)
    placement.position[0] = frame.position[0]
    placement.position[1] = frame.position[1]
    placement.position[2] = frame.position[2]
    placement.facing = frame.facing
    bubbleAt.current?.position.set(frame.position[0], 0, frame.position[2])
    if (frame.clip !== clip) setClip(frame.clip)
    const speed = Math.round(frame.clipSpeed * 10) / 10
    if (speed !== clipSpeed) setClipSpeed(speed)
    if (hero.mode !== mode) setMode(hero.mode)
    const near = hero.distance > HERO_PATH.length * 0.8
    if (near !== nearLift) setNearLift(near)
    // 가만히 앉아 타자 치는 중이 아니면 계속 그린다(걷기·일어서기·앉기).
    if (frame.clip !== 'typing' && frame.clip !== 'standIdle') invalidate()
  }, -1)

  return (
    <>
      <Character clip={clip} clipSpeed={clipSpeed} placement={placement} lookTarget={null} ownsCup badge="hidden" holdingFile={false} onClipFinished={() => {}} />
      <group ref={bubbleAt}>{nearLift ? null : <Bubble lines={bubbles} walking={mode === 'seated' ? null : walkBubble} still={still} />}</group>
    </>
  )
}

/** 직원층 바닥·벽·가구와 리프트. 리프트 문은 진행률을 따라 열린다. */
function Floor() {
  const open = useStore(progress, (s) => Math.round(liftOpenAt(s.p) * 20) / 20)
  return (
    <FloorBody tint={STAFF_FLOOR.tint} glass={STAFF_FLOOR.glass} liftOpen={open}>
      <FloorContent plan={STAFF_FLOOR} />
    </FloorBody>
  )
}

export interface OfficeSceneProps {
  bubbles: readonly string[]
  walkBubble: string
  label: string
}

export function OfficeScene({ bubbles, walkBubble, label }: OfficeSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      frameloop="demand"
      camera={{ position: [-1.7, 2.3, 5.0], fov: 32, near: 0.3, far: 200 }}
      gl={{ toneMapping: NeutralToneMapping, antialias: true }}
      aria-label={label}
      role="img"
    >
      <StoryCamera />
      <Suspense fallback={null}>
        <Lighting />
        <Floor />
        <Hero bubbles={bubbles} walkBubble={walkBubble} />
        {OTHERS.map((o) => (
          <Desk key={o.desk} {...o} />
        ))}
      </Suspense>
    </Canvas>
  )
}
