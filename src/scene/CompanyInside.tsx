// 도구 회사 안 장면(장면 4와 5 사이): 카메라가 도구 회사에 다가가면 겉모습이 내려앉고
// 그 자리에 지붕을 연 속(맨 위층)이 올라온다. 방마다 맡은 스킬이 있고, 그 방 직원이 책상에서 일한다.
// 층은 앱의 도구 회사 층 만들기(`kitFloorPlan`)로 짓고, 여기서는 놓고 이름표만 붙인다.
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { useStore } from 'zustand'
import { Character, type CharacterPlacement } from '../ovice/character/Character'
import type { OutfitName } from '../ovice/character/outfits'
import { FloorBody } from '../ovice/scene/building/Floor'
import { FloorContent } from '../ovice/scene/building/FloorScene'
import type { Place } from '../ovice/scene/building/plan'
import { ROOM, STOREY } from '../ovice/scene/building/shellSpec'
import { kitFloorPlan, roomPlaceNames, roomSpan } from '../ovice/scene/floors/kit'
import type { Vec3 } from '../ovice/scene/layout'
import { progress } from '../story/progress'
import { INSIDE_SCALE, shownSkills, SKILL_FLOORS, type SkillRoomKey } from '../story/skills'
import { companyOpenAt, roomLabelOpacity } from '../story/timeline'

/** 방마다 직원 옷: 앱에서 그 방 종류가 입는 옷(`ROOM_OUTFITS`)과 같게. */
const OUTFITS: Record<SkillRoomKey, OutfitName> = { ask: 'amber', run: 'navy', check: 'mint' }

function Worker({ place, outfit }: { place: Place; outfit: OutfitName }) {
  const placement = useRef<CharacterPlacement>({ position: [...place.at], facing: place.facing }).current
  return (
    <Character clip="typing" placement={placement} lookTarget={null} outfit={outfit} ownsCup={false} badge="hidden" holdingFile={false} onClipFinished={() => {}} />
  )
}

/** 방 이름표: 방 이름과 맡은 스킬들(좁은 화면은 세 방 이름표가 부딪혀서 이름만). 방 뒷벽 위에 뜬다. */
function RoomLabel({ position, name, skills }: { position: Vec3; name: string; skills: readonly string[] }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const paint = ({ p }: { p: number }) => {
      const a = roomLabelOpacity(p)
      if (!box.current) return
      box.current.style.opacity = String(a)
      box.current.style.transform = `translateY(${(1 - a) * 8}px)`
    }
    paint(progress.getState())
    return progress.subscribe(paint)
  }, [])
  const { names, more } = shownSkills(skills)
  return (
    <Html position={position} center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
      <div ref={box} className="rounded-2xl bg-bubble px-3 py-1.5 whitespace-nowrap opacity-0 shadow-[0_6px_20px_rgba(0,0,0,0.10)] md:px-3.5 md:py-2">
        <p className="text-[12px] font-semibold text-ink md:text-[14px]">{name}</p>
        <ul className="mt-0.5 hidden font-mono text-[11px] leading-snug text-ink-soft md:block">
          {names.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
          {more > 0 ? <li>+{more}</li> : null}
        </ul>
      </div>
    </Html>
  )
}

/** 도구 회사 속: 회사 자리(`at`)에 층을 놓는다. 열린 정도만큼 아래에서 위로 자라 올라온다. */
export function CompanyInside({ at, roomNames }: { at: Vec3; roomNames: Record<SkillRoomKey, string> }) {
  const floors = useMemo(
    () =>
      SKILL_FLOORS.map((floor, level) => ({
        floor,
        plan: kitFloorPlan({
          department: floor.department,
          level: level + 1,
          rooms: floor.rooms.map((room) => ({ kind: room.key, slot: room.slot, wide: false, people: 1 })),
        }),
      })),
    [],
  )
  const shown = useStore(progress, (s) => companyOpenAt(s.p) > 0)
  const grow = useRef<Group>(null)
  useFrame(() => {
    const k = companyOpenAt(progress.getState().p)
    grow.current?.scale.set(INSIDE_SCALE, INSIDE_SCALE * Math.max(k, 0.001), INSIDE_SCALE)
  })

  return (
    <group position={at} visible={shown}>
      <group ref={grow} scale={INSIDE_SCALE}>
        {floors.map(({ floor, plan }, level) => (
          <group key={level} position={[0, level * STOREY, 0]}>
            <FloorBody tint={plan.tint} glass={plan.glass}>
              <FloorContent plan={plan} />
            </FloorBody>
            {floor.rooms.map((room) => {
              const place = plan.places[roomPlaceNames(room.key, 1).work[0]]
              return place ? <Worker key={room.key} place={place} outfit={OUTFITS[room.key]} /> : null
            })}
          </group>
        ))}
      </group>
      {/* 이름표는 자라는 묶음 밖에: 납작해지지 않게. 자리는 같은 배율로 맞춘다. */}
      {SKILL_FLOORS.flatMap((floor, level) =>
        floor.rooms.map((room) => {
          const span = roomSpan(room.slot, false)
          const x = ((span.minX + span.maxX) / 2) * INSIDE_SCALE
          const y = (level * STOREY + ROOM.wallHeight + 0.2) * INSIDE_SCALE
          const z = (-ROOM.depth / 2 + 0.6) * INSIDE_SCALE
          return <RoomLabel key={room.key} position={[x, y, z]} name={roomNames[room.key]} skills={room.skills} />
        }),
      )}
    </group>
  )
}
