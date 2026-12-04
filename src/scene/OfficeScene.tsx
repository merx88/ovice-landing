// 장면 1의 3D: Claude 건물 직원층에서 캐릭터가 책상에 앉아 일한다.
// 3D 재료는 ovice 앱에서 그대로 가져온 것(`src/ovice/`)을 쓰고, 여기서는 놓기만 한다.
import { Html } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { NeutralToneMapping } from 'three'
import { Character, type CharacterPlacement } from '../ovice/character/Character'
import type { ClipName } from '../ovice/character/clips'
import { Lighting } from '../ovice/scene/Lighting'
import { FloorBody } from '../ovice/scene/building/Floor'
import { FloorContent } from '../ovice/scene/building/FloorScene'
import type { Place } from '../ovice/scene/building/plan'
import { STAFF_FLOOR } from '../ovice/scene/floors/staff'
import type { Vec3 } from '../ovice/scene/layout'

/** 주인공이 앉는 자리: 앞줄 왼쪽 책상. 뒷줄에 다른 직원 둘이 보인다. */
const HERO_DESK = 'desk3'
/** 같은 층에서 같이 일하는 직원들: 대화 하나에 직원 한 명. */
const OTHERS: readonly { desk: string; clip: ClipName; outfit: 'amber' | 'sage' }[] = [
  { desk: 'desk1', clip: 'think', outfit: 'amber' },
  { desk: 'desk2', clip: 'typing', outfit: 'sage' },
]

interface CameraSpot {
  position: Vec3
  target: Vec3
  fov: number
}
/**
 * 장면 1 카메라: 주인공 책상 앞 오른쪽에서, 조금 위에서 내려다본다.
 * 넓은 화면은 주인공을 오른쪽에(왼쪽은 글 자리), 세로 화면은 아래 가운데에(위는 글 자리) 둔다.
 */
const SCENE1_CAMERA: { wide: CameraSpot; tall: CameraSpot } = {
  wide: { position: [-1.7, 2.3, 5.0], target: [-6.9, 0.9, 0.2], fov: 32 },
  tall: { position: [-2.9, 3.1, 6.6], target: [-5.3, 1.75, 0.6], fov: 42 },
}
const spotFor = (aspect: number): CameraSpot => (aspect >= 1 ? SCENE1_CAMERA.wide : SCENE1_CAMERA.tall)

function placeOf(name: string): Place {
  const place = STAFF_FLOOR.places[name]
  if (!place) throw new Error(`직원층에 ${name} 자리가 없어요`)
  return place
}

function Camera() {
  const camera = useThree((state) => state.camera)
  const invalidate = useThree((state) => state.invalidate)
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height))
  useEffect(() => {
    const spot = spotFor(aspect)
    camera.position.set(...spot.position)
    camera.lookAt(...spot.target)
    if ('fov' in camera) {
      camera.fov = spot.fov
      camera.updateProjectionMatrix()
    }
    invalidate()
    if (import.meta.env.DEV) {
      // 개발 중에만: 콘솔에서 카메라 자리를 바꿔 보며 맞춘다.
      ;(window as unknown as { __cam: (p: Vec3, t: Vec3, fov?: number) => void }).__cam = (p, t, fov) => {
        camera.position.set(...p)
        camera.lookAt(...t)
        if (fov && 'fov' in camera) {
          camera.fov = fov
          camera.updateProjectionMatrix()
        }
        invalidate()
      }
    }
  }, [camera, invalidate, aspect])
  return null
}

function Worker({ desk, clip, outfit, ownsCup, children }: { desk: string; clip: ClipName; outfit?: 'amber' | 'sage'; ownsCup: boolean; children?: React.ReactNode }) {
  const place = placeOf(desk)
  const placement = useRef<CharacterPlacement>({ position: [...place.at], facing: place.facing }).current
  return (
    <>
      <Character
        clip={clip}
        placement={placement}
        lookTarget={null}
        outfit={outfit}
        ownsCup={ownsCup}
        badge="hidden"
        holdingFile={false}
        onClipFinished={() => {}}
      />
      {children}
    </>
  )
}

/** 머리 위 말풍선: 하는 일이 몇 초마다 바뀐다. 움직임 줄이기면 첫 말만 둔다. */
function Bubble({ lines, still }: { lines: readonly string[]; still: boolean }) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (still) return
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % lines.length), 2800)
    return () => window.clearInterval(timer)
  }, [lines, still])
  const at = placeOf(HERO_DESK).at
  return (
    <Html position={[at[0] + 0.05, 1.62, at[2]]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
      <div className="relative whitespace-nowrap rounded-2xl bg-bubble px-3.5 py-2 text-[15px] font-medium text-ink shadow-[0_6px_20px_rgba(0,0,0,0.10)]">
        <span key={index} className="inline-flex items-center gap-2">
          {lines[index]}
          <span aria-hidden className="inline-flex gap-0.5">
            <i className="size-1 rounded-full bg-ink-soft motion-safe:animate-pulse" />
            <i className="size-1 rounded-full bg-ink-soft motion-safe:animate-pulse [animation-delay:150ms]" />
            <i className="size-1 rounded-full bg-ink-soft motion-safe:animate-pulse [animation-delay:300ms]" />
          </span>
        </span>
        <span aria-hidden className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-bubble" />
      </div>
    </Html>
  )
}

export interface OfficeSceneProps {
  bubbles: readonly string[]
  label: string
  still: boolean
}

export function OfficeScene({ bubbles, label, still }: OfficeSceneProps) {
  const others = useMemo(() => OTHERS, [])
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      frameloop="demand"
      camera={{ position: SCENE1_CAMERA.wide.position, fov: SCENE1_CAMERA.wide.fov, near: 0.3, far: 120 }}
      gl={{ toneMapping: NeutralToneMapping, antialias: true }}
      aria-label={label}
      role="img"
    >
      <Camera />
      <Suspense fallback={null}>
        <Lighting />
        <FloorBody tint={STAFF_FLOOR.tint} glass={STAFF_FLOOR.glass}>
          <FloorContent plan={STAFF_FLOOR} />
        </FloorBody>
        <Worker desk={HERO_DESK} clip="typing" ownsCup>
          <Bubble lines={bubbles} still={still} />
        </Worker>
        {others.map((o) => (
          <Worker key={o.desk} desk={o.desk} clip={o.clip} outfit={o.outfit} ownsCup={false} />
        ))}
      </Suspense>
    </Canvas>
  )
}
