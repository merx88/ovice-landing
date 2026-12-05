// 이야기의 3D: Claude 건물. 스크롤 진행률을 매 프레임 읽어 카메라를 옮기고
// (장면 1 책상 앞 → 장면 2 직원층 전체 → 장면 3 건물 전체), 주인공을 움직인다
// (일하기 → 일어나 리프트로 → 1층으로 내려가 앞으로 걸어 나오기).
// 3D 재료는 ovice 앱에서 그대로 가져온 것(`src/ovice/`)을 쓰고, 여기서는 놓고 움직이기만 한다.
import { Html } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef, useState } from 'react'
import { NeutralToneMapping, Vector3, type Group } from 'three'
import { useStore } from 'zustand'
import { createStore } from 'zustand/vanilla'
import { Character, type CharacterPlacement } from '../ovice/character/Character'
import type { ClipName } from '../ovice/character/clips'
import type { OutfitName } from '../ovice/character/outfits'
import { Lighting } from '../ovice/scene/Lighting'
import { FloorBody } from '../ovice/scene/building/Floor'
import { FloorContent } from '../ovice/scene/building/FloorScene'
import type { FloorPlan } from '../ovice/scene/building/plan'
import { ROOM, STOREY } from '../ovice/scene/building/shellSpec'
import { CHIEF_FLOOR } from '../ovice/scene/floors/chief'
import { MEMORY_FLOOR } from '../ovice/scene/floors/memory'
import { STAFF_FLOOR } from '../ovice/scene/floors/staff'
import type { Vec3 } from '../ovice/scene/layout'
import type { BuildingNames, FloorNames } from '../content'
import { City } from './City'
import { HeroMarker } from './HeroMarker'
import { createHero, HERO_PATH, HERO_STOPS, heroHidden, liftDoorsWanted, stepHero } from '../story/hero'
import { heroMarker, lagShown, markerSpot } from '../story/marker'
import { progress } from '../story/progress'
import { cameraAt, floorLabelOpacity, sceneAt, shellRiseAt, walkGoalAt, type CameraSpot } from '../story/timeline'

/** 리프트 문 열린 정도(0…1). 주인공이 움직이며 정하고, 층이 읽어 그린다. */
const liftDoors = createStore<{ staff: number; chief: number }>(() => ({ staff: 0, chief: 0 }))
/** 문이 열리고 닫히는 빠르기(1초에 몇 배). */
const DOOR_RATE = 2.5
const toward = (from: number, to: number, step: number) => (Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step)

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

  const get = useThree((state) => state.get)
  useEffect(() => {
    // 개발 중에만: 콘솔에서 그리기 상태(그린 횟수·삼각형 수)를 본다.
    if (import.meta.env.DEV) (window as unknown as { __three: typeof get }).__three = get
  }, [get])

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

/** "오는 중" 표시를 띄울 높이(발에서 m, 머리 위)와 화면 끝에서 띄울 거리(px). */
const MARKER_HEIGHT = 1.9
const MARKER_EDGE = 44
const overHead = new Vector3()

/** 주인공: 스크롤이 정한 목표를 따라 일어나 걷고, 되돌리면 돌아와 앉는다. */
function Hero({ bubbles, walkBubble }: { bubbles: readonly string[]; walkBubble: string }) {
  const invalidate = useThree((state) => state.invalidate)
  const still = useStore(progress, (s) => s.still)
  /** 장면 3부터는 카메라가 멀어 말풍선을 내린다. */
  const far = useStore(progress, (s) => sceneAt(s.p).scene >= 3)
  const hero = useRef(createHero()).current
  const placement = useRef<CharacterPlacement>({ position: [...hero.position], facing: hero.facing }).current
  const bubbleAt = useRef<Group>(null)
  const [clip, setClip] = useState<ClipName>('typing')
  const [clipSpeed, setClipSpeed] = useState(1)
  const [mode, setMode] = useState(hero.mode)
  /** 리프트 가까이 가면 말풍선을 내린다(리프트에 타는 중, 그리고 화면 끝에서 잘리지 않게). */
  const [nearLift, setNearLift] = useState(false)
  /** 리프트 안에서 내려가는 동안은 숨는다. */
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    // 개발 중에만: 콘솔에서 주인공 상태를 본다.
    if (import.meta.env.DEV) (window as unknown as { __hero: typeof hero }).__hero = hero
  }, [hero])

  useFrame(({ camera, size }, dt) => {
    const goal = walkGoalAt(progress.getState().p)
    const frame = stepHero(hero, goal, Math.min(dt, 0.1), still)
    placement.position[0] = frame.position[0]
    placement.position[1] = frame.position[1]
    placement.position[2] = frame.position[2]
    placement.facing = frame.facing
    bubbleAt.current?.position.set(frame.position[0], 0, frame.position[2])
    if (frame.clip !== clip) setClip(frame.clip)
    const speed = Math.round(frame.clipSpeed * 10) / 10
    if (speed !== clipSpeed) setClipSpeed(speed)
    if (hero.mode !== mode) setMode(hero.mode)
    const near = hero.mode === 'moving' && hero.distance > HERO_STOPS.staffLift * HERO_PATH.length - 1.5
    if (near !== nearLift) setNearLift(near)
    const hide = heroHidden(hero.distance)
    if (hide !== hidden) setHidden(hide)
    // 리프트 문: 주인공이 있는 곳에 맞춰 천천히 열고 닫는다.
    const want = liftDoorsWanted(hero.mode === 'moving' ? hero.distance : 0)
    const doors = liftDoors.getState()
    const step = still ? 1 : Math.min(dt, 0.1) * DOOR_RATE
    const staff = toward(doors.staff, want.staff, step)
    const chief = toward(doors.chief, want.chief, step)
    if (staff !== doors.staff || chief !== doors.chief) {
      liftDoors.setState({ staff, chief })
      invalidate()
    }
    // 한참 뒤처지면 "오는 중" 표시: 머리 위 점을 화면에 비춰 자리를 정한다.
    const lag = hero.mode === 'moving' && goal !== 'seated' ? Math.abs(goal * HERO_PATH.length - hero.distance) : 0
    const shown = !still && lagShown(lag, heroMarker.getState().shown)
    if (shown) {
      overHead.set(frame.position[0], frame.position[1] + MARKER_HEIGHT, frame.position[2])
      const behind = overHead.clone().applyMatrix4(camera.matrixWorldInverse).z > 0
      overHead.project(camera)
      heroMarker.setState({ shown, ...markerSpot(overHead.x, overHead.y, behind, size.width, size.height, MARKER_EDGE) })
    } else if (heroMarker.getState().shown) heroMarker.setState({ shown })
    // 가만히 앉아 타자 치는 중이 아니면 계속 그린다(걷기·일어서기·앉기).
    if (frame.clip !== 'typing' && frame.clip !== 'standIdle') invalidate()
  }, -1)

  return (
    <>
      <group visible={!hidden}>
        <Character clip={clip} clipSpeed={clipSpeed} placement={placement} lookTarget={null} ownsCup badge="hidden" holdingFile={false} onClipFinished={() => {}} />
      </group>
      <group ref={bubbleAt}>{nearLift || far ? null : <Bubble lines={bubbles} walking={mode === 'seated' ? null : walkBubble} still={still} />}</group>
    </>
  )
}

/** 한 층: 바닥·벽·가구와 리프트. 리프트 문은 주인공을 따라 열린다. */
function Floor({ plan, storey, door }: { plan: FloorPlan; storey: number; door?: 'staff' | 'chief' }) {
  const open = useStore(liftDoors, (s) => (door ? Math.round(s[door] * 20) / 20 : 0))
  return (
    <group position={[0, storey * STOREY, 0]}>
      <FloorBody tint={plan.tint} glass={plan.glass} liftOpen={open}>
        <FloorContent plan={plan} />
      </FloorBody>
    </group>
  )
}

/** 층 이름표: 각 층 바닥 왼쪽 앞 모서리 위에(바깥에 두면 넓은 화면은 글과, 좁은 화면은 화면 끝과 부딪힌다). 장면 3에서 건물이 다 보일 무렵 나타난다. */
function FloorLabel({ text, storey }: { text: string; storey: number }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const paint = ({ p }: { p: number }) => {
      if (box.current) box.current.style.opacity = String(floorLabelOpacity(p))
    }
    paint(progress.getState())
    return progress.subscribe(paint)
  }, [])
  return (
    <Html position={[-ROOM.width / 2 + 0.25, storey * STOREY + 0.1, ROOM.depth / 2 - 0.1]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none', transform: 'translateY(-130%)' }}>
      <div ref={box} className="rounded-full bg-bubble px-3 py-1 text-[13px] font-semibold whitespace-nowrap text-ink opacity-0 shadow-[0_4px_14px_rgba(0,0,0,0.10)] md:text-[15px]">
        {text}
      </div>
    </Html>
  )
}

/**
 * Claude 건물 속: 직원층(2F, 높이 0) 아래로 대표실(1F)·기억 창고(B1), 그리고 일하는 직원들.
 * 아래층은 장면 2 끝 무렵부터 그린다. 장면 4에서 겉벽이 다 올라오면 속은 그리지 않는다(B1은 땅 밑이라 먼저 숨긴다).
 */
function Building({ floorNames }: { floorNames: FloorNames }) {
  const below = useStore(progress, (s) => {
    const at = sceneAt(s.p)
    return at.scene >= 3 || (at.scene === 2 && at.t > 0.5)
  })
  const underground = useStore(progress, (s) => sceneAt(s.p).scene < 4)
  // 겉벽 지붕이 거의 다 올라오면(90%) 속은 그리지 않는다: 리프트 기둥이 겉벽 밖으로 삐져나와 보이지 않게.
  const inside = useStore(progress, (s) => shellRiseAt(s.p) < 0.9)
  return (
    <>
      <group visible={inside}>
        <Floor plan={STAFF_FLOOR} storey={0} door="staff" />
        {OTHERS.map((o) => (
          <Desk key={o.desk} {...o} />
        ))}
        <group visible={below}>
          <Floor plan={CHIEF_FLOOR} storey={-1} door="chief" />
          <group visible={underground}>
            <Floor plan={MEMORY_FLOOR} storey={-2} />
          </group>
        </group>
      </group>
      <FloorLabel text={floorNames.staff} storey={0} />
      <FloorLabel text={floorNames.chief} storey={-1} />
      <FloorLabel text={floorNames.memory} storey={-2} />
    </>
  )
}

export interface OfficeSceneProps {
  bubbles: readonly string[]
  walkBubble: string
  floorNames: FloorNames
  buildingNames: BuildingNames
  label: string
}

export function OfficeScene({ bubbles, walkBubble, floorNames, buildingNames, label }: OfficeSceneProps) {
  return (
    <>
    <Canvas
      shadows
      dpr={[1, 2]}
      frameloop="demand"
      camera={{ position: [-1.7, 2.3, 5.0], fov: 32, near: 0.3, far: 400 }}
      gl={{ toneMapping: NeutralToneMapping, antialias: true }}
      aria-label={label}
      role="img"
    >
      <StoryCamera />
      <Suspense fallback={null}>
        <Lighting />
        <Building floorNames={floorNames} />
        <City names={buildingNames} />
        <Hero bubbles={bubbles} walkBubble={walkBubble} />
      </Suspense>
    </Canvas>
    <HeroMarker />
    </>
  )
}
