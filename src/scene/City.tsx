// 장면 4의 도시: Claude 건물 겉모습이 층들 위로 올라와 덮이고, 카메라가 물러나면
// 옆에 도구 회사 · 공사장 · 발전소가 보인다. 건물 모형은 앱 것(`src/ovice/scene/city/buildings`)을 키워 쓴다.
import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, MeshStandardMaterial, SphereGeometry, type Group, type Mesh } from 'three'
import { useStore } from 'zustand'
import type { BuildingNames } from '../content'
import { ClaudeBuilding } from '../ovice/scene/city/buildings/ClaudeBuilding'
import { CompanyTwo } from '../ovice/scene/city/buildings/CompanyTwo'
import { Office1F } from '../ovice/scene/city/buildings/Office1F'
import { Office2F } from '../ovice/scene/city/buildings/Office2F'
import { Office3F } from '../ovice/scene/city/buildings/Office3F'
import { PowerPlant, STACK_TOP, STACKS } from '../ovice/scene/city/buildings/PowerPlant'
import { CITY, GROUND_Y, type BuildingName, type CityBuilding } from '../story/city'
import { progress } from '../story/progress'
import { buildingLabelOpacity, sceneAt, shellRiseAt, siteFloorsAt, smokeAt } from '../story/timeline'

const spot = (name: BuildingName) => CITY.find((b) => b.name === name) as CityBuilding

/** 장면 4에 들어섰는지. */
const inScene4 = (p: number) => sceneAt(p).scene === 4

/** 땅: 건물 네 채가 다 올라서는 둥근 판, 건물마다 조금 밝은 터. */
function Ground() {
  return (
    <group position={[0, GROUND_Y, 0]}>
      <mesh position={[14, -0.25, -11.5]} receiveShadow>
        <boxGeometry args={[60, 0.5, 56]} />
        <meshStandardMaterial color="#e6e2d8" roughness={1} />
      </mesh>
      {CITY.map((b) => (
        <mesh key={b.name} position={[b.at[0], 0.02, b.at[2]]} receiveShadow>
          <boxGeometry args={[22, 0.04, 20]} />
          <meshStandardMaterial color="#f1eee7" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

/** Claude 건물 겉모습: 바닥부터 위로 자라 올라와 층들을 덮는다. */
function ClaudeShell() {
  const rise = useStore(progress, (s) => Math.round(shellRiseAt(s.p) * 40) / 40)
  const b = spot('claude')
  if (rise <= 0) return null
  return <ClaudeBuilding position={b.at} scale={[b.scale, b.scale * rise, b.scale]} />
}

/** 공사장: 스크롤할수록(일할수록) 층이 올라간다. */
function Site() {
  const floors = useStore(progress, (s) => siteFloorsAt(s.p))
  const b = spot('site')
  const Model = floors === 1 ? Office1F : floors === 2 ? Office2F : Office3F
  return <Model position={b.at} scale={b.scale} />
}

const PUFFS = 7
const puffShape = new SphereGeometry(1, 10, 8)
const LIGHT_SMOKE = new Color('#e9e7e3')
const DARK_SMOKE = new Color('#8d8982')

/** 발전소 굴뚝 연기: 많이 쓸수록(스크롤할수록) 짙고 크다. */
function Smoke() {
  const b = spot('plant')
  const still = useStore(progress, (s) => s.still)
  const invalidate = useThree((state) => state.invalidate)
  const puffs = useRef<(Mesh | null)[]>([])
  const material = useMemo(() => new MeshStandardMaterial({ color: LIGHT_SMOKE.clone(), roughness: 1, transparent: true, opacity: 0, depthWrite: false }), [])
  useEffect(() => () => material.dispose(), [material])

  useFrame(({ clock }) => {
    const { p } = progress.getState()
    if (!inScene4(p)) return
    const thick = smokeAt(p)
    material.color.copy(LIGHT_SMOKE).lerp(DARK_SMOKE, thick)
    material.opacity = 0.2 + 0.55 * thick
    const time = still ? 0 : clock.elapsedTime
    puffs.current.forEach((puff, i) => {
      if (!puff) return
      const stack = STACKS[i % STACKS.length]
      // 한 덩이는 3.6초 동안 올라가며 커진다. 덩이마다 시작이 어긋난다.
      const age = ((time / 3.6 + i / PUFFS) % 1 + 1) % 1
      const size = (0.5 + 1.3 * age) * (0.5 + 0.7 * thick)
      puff.position.set(stack.x * b.scale + age * 2, STACK_TOP * b.scale + 0.4 + age * 6 * (0.5 + thick), stack.z * b.scale)
      puff.scale.setScalar(size)
      puff.visible = thick > 0 || i < 3
    })
    if (!still) invalidate()
  })

  return (
    <group position={b.at}>
      {Array.from({ length: PUFFS }, (_, i) => (
        <mesh key={i} ref={(m) => void (puffs.current[i] = m)} geometry={puffShape} material={material} />
      ))}
    </group>
  )
}

/** 건물 이름표: 이름과 하는 일 한 줄. 차례로 나타난다. */
function Label({ name, text }: { name: BuildingName; text: { name: string; role: string } }) {
  const box = useRef<HTMLDivElement>(null)
  const b = spot(name)
  useEffect(() => {
    const paint = ({ p }: { p: number }) => {
      const a = buildingLabelOpacity(name, p)
      if (!box.current) return
      box.current.style.opacity = String(a)
      box.current.style.transform = `translateY(${(1 - a) * 8}px)`
    }
    paint(progress.getState())
    return progress.subscribe(paint)
  }, [name])
  return (
    <Html position={[b.at[0], b.at[1] + b.labelHeight, b.at[2]]} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div ref={box} className="rounded-2xl bg-bubble px-3 py-1.5 text-center whitespace-nowrap opacity-0 shadow-[0_6px_20px_rgba(0,0,0,0.10)] md:max-w-[210px] md:px-4">
        <p className="text-[13px] font-semibold text-ink md:text-[15px]">{text.name}</p>
        <p className="mt-0.5 text-[11.5px] leading-snug text-ink-soft md:text-[13px]">{text.role}</p>
      </div>
    </Html>
  )
}

/** 장면 4에서만 보이는 것들: 땅, 다른 세 건물, 연기, 이름표. Claude 겉모습은 따로(장면 4 시작부터 자람). */
export function City({ names }: { names: BuildingNames }) {
  const shown = useStore(progress, (s) => inScene4(s.p))
  const town = useRef<Group>(null)
  return (
    <>
      <ClaudeShell />
      <group ref={town} visible={shown}>
        <Ground />
        <CompanyTwo position={spot('company').at} scale={spot('company').scale} />
        <Site />
        <PowerPlant position={spot('plant').at} scale={spot('plant').scale} />
        <Smoke />
      </group>
      {(['claude', 'company', 'site', 'plant'] as const).map((n) => (
        <Label key={n} name={n} text={names[n]} />
      ))}
    </>
  )
}
