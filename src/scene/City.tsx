// 장면 4·5의 도시: Claude 건물 겉모습이 층들 위로 올라와 덮이고, 카메라가 물러나면
// 옆에 도구 회사 · 공사장 · 발전소가 보인다(장면 4). 더 물러나면 땅이 넓어지고 길이 깔리고
// 둘레에 건물들이 솟아나 도시가 된다(장면 5). 건물 모형은 앱 것(`src/ovice/scene/city/buildings`)을 키워 쓴다.
import { Html } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, MeshStandardMaterial, SphereGeometry, type Group, type Mesh } from 'three'
import { useStore } from 'zustand'
import type { BuildingNames } from '../content'
import type { GroupProps } from '@react-three/fiber'
import type { ComponentType } from 'react'
import { ClaudeBuilding } from '../ovice/scene/city/buildings/ClaudeBuilding'
import { CompanyFour } from '../ovice/scene/city/buildings/CompanyFour'
import { CompanyOne } from '../ovice/scene/city/buildings/CompanyOne'
import { CompanyThree } from '../ovice/scene/city/buildings/CompanyThree'
import { CompanyTwo } from '../ovice/scene/city/buildings/CompanyTwo'
import { Office1F } from '../ovice/scene/city/buildings/Office1F'
import { Office2F } from '../ovice/scene/city/buildings/Office2F'
import { Office3F } from '../ovice/scene/city/buildings/Office3F'
import { Office4FA } from '../ovice/scene/city/buildings/Office4FA'
import { Office5F } from '../ovice/scene/city/buildings/Office5F'
import { Office6F } from '../ovice/scene/city/buildings/Office6F'
import { Office8F } from '../ovice/scene/city/buildings/Office8F'
import { PowerPlant, STACK_TOP, STACKS } from '../ovice/scene/city/buildings/PowerPlant'
import { TREE_GEOMETRY, TREE_KINDS } from '../ovice/scene/city/treeModels'
import { CITY, GROUND_Y, ROADS, TOWN, TOWN_MIDDLE, TOWN_SIZE, type BuildingName, type CityBuilding, type TownModel } from '../story/city'
import { progress } from '../story/progress'
import { buildingLabelOpacity, companyOpenAt, roadsAt, sceneAt, shellRiseAt, siteFloorsAt, smokeAt, townPopAt } from '../story/timeline'
import type { SkillRoomKey } from '../story/skills'
import { CompanyInside } from './CompanyInside'

const spot = (name: BuildingName) => CITY.find((b) => b.name === name) as CityBuilding

/** 장면 4나 그 뒤인지. */
const inScene4 = (p: number) => sceneAt(p).scene >= 4

/** 장면 4의 땅 크기. 장면 5에서 도시 크기(`TOWN_SIZE`)까지 넓어진다. */
const SMALL = { width: 60, depth: 56 } as const
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** 땅: 건물들이 올라서는 판, 건물마다 조금 밝은 터, 장면 5에서 넓어지며 길이 깔린다. */
function Ground() {
  const land = useRef<Group>(null)
  const roads = useRef<Group>(null)
  useFrame(() => {
    const k = roadsAt(progress.getState().p)
    land.current?.scale.set(lerp(1, TOWN_SIZE.width / SMALL.width, k), 1, lerp(1, TOWN_SIZE.depth / SMALL.depth, k))
    if (roads.current) {
      roads.current.visible = k > 0
      roads.current.children.forEach((road, i) => road.scale.set(i < ROADS.x.length ? 1 : Math.max(k, 0.001), 1, i < ROADS.x.length ? Math.max(k, 0.001) : 1))
    }
  })
  return (
    <group position={[0, GROUND_Y, 0]}>
      <group ref={land} position={[TOWN_MIDDLE[0], -0.25, TOWN_MIDDLE[2]]}>
        <mesh receiveShadow>
          <boxGeometry args={[SMALL.width, 0.5, SMALL.depth]} />
          <meshStandardMaterial color="#e6e2d8" roughness={1} />
        </mesh>
      </group>
      <group ref={roads}>
        {ROADS.x.map((x) => (
          <mesh key={`x${x}`} position={[x, 0.03, TOWN_MIDDLE[2]]} receiveShadow>
            <boxGeometry args={[3.4, 0.04, TOWN_SIZE.depth]} />
            <meshStandardMaterial color="#d3cec3" roughness={1} />
          </mesh>
        ))}
        {ROADS.z.map((z) => (
          <mesh key={`z${z}`} position={[TOWN_MIDDLE[0], 0.035, z]} receiveShadow>
            <boxGeometry args={[TOWN_SIZE.width, 0.04, 3.4]} />
            <meshStandardMaterial color="#d3cec3" roughness={1} />
          </mesh>
        ))}
      </group>
      {CITY.map((b) => (
        <mesh key={b.name} position={[b.at[0], 0.02, b.at[2]]} receiveShadow>
          <boxGeometry args={[22, 0.04, 20]} />
          <meshStandardMaterial color="#f1eee7" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

const TOWN_MODELS: Record<TownModel, ComponentType<GroupProps>> = {
  company1: CompanyOne,
  company3: CompanyThree,
  company4: CompanyFour,
  office1: Office1F,
  office2: Office2F,
  office3: Office3F,
  office4: Office4FA,
  office5: Office5F,
  office6: Office6F,
  office8: Office8F,
}

const leaves = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })
/** 터 하나에 심는 나무: 터 앞 두 모서리와 뒤 한 모서리(터 가운데에서, m). */
const TREE_SPOTS = [
  [-9, 8],
  [9, 8],
  [-9, -7.5],
] as const

/** 둘레 건물 하나: 장면 5에서 터와 나무와 함께 땅에서 솟아난다. */
function TownLot({ index }: { index: number }) {
  const b = TOWN[index]
  const Model = TOWN_MODELS[b.model]
  const lot = useRef<Group>(null)
  const building = useRef<Group>(null)
  useFrame(() => {
    const k = townPopAt(index, progress.getState().p)
    if (lot.current) lot.current.visible = k > 0
    building.current?.scale.set(b.scale, b.scale * Math.max(k, 0.001), b.scale)
    lot.current?.children.forEach((child) => {
      if (child !== building.current) child.scale.setScalar(Math.max(Math.min(k, 1), 0.001) * (child.userData.size ?? 1))
    })
  })
  return (
    <group ref={lot} position={b.at} visible={false}>
      <mesh position={[0, 0.02, 0]} receiveShadow userData={{ size: 1 }}>
        <boxGeometry args={[22, 0.04, 20]} />
        <meshStandardMaterial color="#f1eee7" roughness={1} />
      </mesh>
      <group ref={building} rotation={[0, b.turn, 0]}>
        <Model />
      </group>
      {TREE_SPOTS.map(([x, z], i) => (
        <mesh key={i} position={[x, 0, z]} geometry={TREE_GEOMETRY[TREE_KINDS[(index + i) % TREE_KINDS.length]]} material={leaves} castShadow userData={{ size: 3.4 }} />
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

/** 도구 회사 겉모습: 회사 안 장면에서 카메라가 다가가면 땅으로 내려앉고(그 자리에 속이 올라온다), 장면 5에서 다시 선다. */
function Company() {
  const open = useStore(progress, (s) => Math.round(companyOpenAt(s.p) * 40) / 40)
  const b = spot('company')
  if (open >= 1) return null
  return <CompanyTwo position={b.at} scale={[b.scale, b.scale * (1 - open), b.scale]} />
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

/** 장면 4부터 보이는 것들: 땅, 다른 세 건물, 연기, 이름표, (장면 5) 둘레 건물. Claude 겉모습은 따로(장면 4 시작부터 자람). */
export function City({ names, roomNames }: { names: BuildingNames; roomNames: Record<SkillRoomKey, string> }) {
  const shown = useStore(progress, (s) => inScene4(s.p))
  const town = useRef<Group>(null)
  return (
    <>
      <ClaudeShell />
      <group ref={town} visible={shown}>
        <Ground />
        <Company />
        <CompanyInside at={spot('company').at} roomNames={roomNames} />
        <Site />
        <PowerPlant position={spot('plant').at} scale={spot('plant').scale} />
        <Smoke />
        {TOWN.map((_, i) => (
          <TownLot key={i} index={i} />
        ))}
      </group>
      {(['claude', 'company', 'site', 'plant'] as const).map((n) => (
        <Label key={n} name={n} text={names[n]} />
      ))}
    </>
  )
}
